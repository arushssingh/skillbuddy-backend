import express from 'express';
import { db } from '../config/firebase.js';
import ContentProcessor from '../services/contentProcessor.js';
import { ForumPost, ForumAnswer } from '../models/advancedModels.js';

const router = express.Router();

const processor = new ContentProcessor(process.env.GEMINI_API_KEY);

// Get all forum posts
router.get('/posts', async (req, res) => {
  try {
    const { topic, limit = 20 } = req.query;

    let query = db().collection('forumPosts')
      .orderBy('timestamp', 'desc')
      .limit(parseInt(limit));

    if (topic) {
      query = query.where('topic', '==', topic);
    }

    const snapshot = await query.get();
    const posts = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    res.json(posts);
  } catch (error) {
    console.error('Fetch posts error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create forum post
router.post('/posts', async (req, res) => {
  try {
    const { userId, userName, title, content, topic, tags } = req.body;

    let moderation = { isSpam: false, qualityScore: 50, reason: 'Auto-approved' };
    
    // Try AI moderation, but don't fail if it errors
    try {
      moderation = await processor.moderateForumPost(title, content);
    } catch (moderationError) {
      console.warn('AI moderation failed, auto-approving:', moderationError.message);
    }

    const post = {
      userId,
      userName,
      title,
      content,
      topic: topic || 'general',
      tags: tags || [],
      flaggedAsSpam: moderation.isSpam,
      qualityScore: moderation.qualityScore,
      votes: 0,
      upvotes: 0,
      downvotes: 0,
      views: 0,
      aiHighlighted: false,
      answers: [],
      timestamp: new Date(),
      createdAt: new Date(),
    };

    if (moderation.isSpam) {
      return res.status(400).json({ 
        error: 'Post flagged as spam', 
        reason: moderation.reason 
      });
    }

    const docRef = await db().collection('forumPosts').add(post);

    res.json({ 
      success: true, 
      postId: docRef.id,
      qualityScore: moderation.qualityScore
    });
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get post with answers
router.get('/posts/:postId', async (req, res) => {
  try {
    const { postId } = req.params;

    const postDoc = await db().collection('forumPosts').doc(postId).get();
    if (!postDoc.exists) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const post = { id: postDoc.id, ...postDoc.data() };

    // Get answers
    const answersSnapshot = await db().collection('forumAnswers')
      .where('postId', '==', postId)
      .orderBy('aiScore', 'desc')
      .get();

    const answers = answersSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    // Generate AI summary if not exists
    if (!post.aiSummary && answers.length > 0) {
      const summary = await processor.summarizeForum(post, answers);
      post.aiSummary = summary;
      await db().collection('forumPosts').doc(postId).update({ aiSummary: summary });
    }

    // Increment view count
    await db().collection('forumPosts').doc(postId).update({
      views: (post.views || 0) + 1
    });

    res.json({ post, answers });
  } catch (error) {
    console.error('Fetch post error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Post answer
router.post('/posts/:postId/answers', async (req, res) => {
  try {
    const { postId } = req.params;
    const { userId, userName, content } = req.body;

    const postDoc = await db().collection('forumPosts').doc(postId).get();
    if (!postDoc.exists) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const post = postDoc.data();

    // AI scoring
    const scoring = await processor.scoreForumAnswer(post.title + ' ' + post.content, content);

    const answer = new ForumAnswer({
      postId,
      userId,
      userName,
      content,
      aiScore: scoring.score,
      aiVerified: scoring.verified,
      timestamp: new Date()
    });

    const docRef = await db().collection('forumAnswers').add(JSON.parse(JSON.stringify(answer)));

    // Highlight if high quality
    if (scoring.score > 85) {
      await db().collection('forumPosts').doc(postId).update({
        aiHighlighted: true
      });
    }

    res.json({ 
      success: true, 
      answerId: docRef.id,
      aiScore: scoring.score,
      highlights: scoring.highlights
    });
  } catch (error) {
    console.error('Post answer error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Vote on post/answer
router.post('/vote', async (req, res) => {
  try {
    const { type, id, vote } = req.body; // type: 'post' | 'answer', vote: 'up' | 'down'

    const collection = type === 'post' ? 'forumPosts' : 'forumAnswers';
    const docRef = db().collection(collection).doc(id);
    const doc = await docRef.get();

    if (!doc.exists) {
      return res.status(404).json({ error: 'Not found' });
    }

    const data = doc.data();
    if (vote === 'up') {
      await docRef.update({ upvotes: (data.upvotes || 0) + 1 });
    } else {
      await docRef.update({ downvotes: (data.downvotes || 0) + 1 });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Vote error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
