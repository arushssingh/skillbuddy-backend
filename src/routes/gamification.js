import express from 'express';
import { db } from '../config/firebase.js';
import { Challenge, Badge } from '../models/advancedModels.js';

const router = express.Router();

// Get active challenges
router.get('/', async (req, res) => {
  try {
    const snapshot = await db().collection('challenges')
      .where('active', '==', true)
      .where('endDate', '>', new Date())
      .get();

    const challenges = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    res.json(challenges);
  } catch (error) {
    console.error('Fetch challenges error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Join challenge
router.post('/:challengeId/join', async (req, res) => {
  try {
    const { challengeId } = req.params;
    const { userId } = req.body;

    const challengeRef = db().collection('challenges').doc(challengeId);
    const doc = await challengeRef.get();

    if (!doc.exists) {
      return res.status(404).json({ error: 'Challenge not found' });
    }

    const challenge = doc.data();
    if (!challenge.participants.includes(userId)) {
      challenge.participants.push(userId);
      await challengeRef.update({ participants: challenge.participants });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Join challenge error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get leaderboard
router.get('/leaderboard', async (req, res) => {
  try {
    const snapshot = await db().collection('userStats')
      .orderBy('totalPoints', 'desc')
      .limit(100)
      .get();

    const leaderboard = snapshot.docs.map((doc, index) => ({
      rank: index + 1,
      userId: doc.id,
      ...doc.data()
    }));

    res.json(leaderboard);
  } catch (error) {
    console.error('Leaderboard error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get user badges
router.get('/badges/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const userStatsDoc = await db().collection('userStats').doc(userId).get();
    if (!userStatsDoc.exists) {
      return res.json({ badges: [] });
    }

    const userBadgeIds = userStatsDoc.data().badges || [];
    
    // Fetch badge details
    const badges = [];
    for (const badgeId of userBadgeIds) {
      const badgeDoc = await db().collection('badges').doc(badgeId).get();
      if (badgeDoc.exists) {
        badges.push({ id: badgeDoc.id, ...badgeDoc.data() });
      }
    }

    res.json({ badges });
  } catch (error) {
    console.error('Badges error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Award badge
router.post('/badges/award', async (req, res) => {
  try {
    const { userId, badgeId } = req.body;

    const userStatsRef = db().collection('userStats').doc(userId);
    const doc = await userStatsRef.get();

    if (!doc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userStats = doc.data();
    if (!userStats.badges.includes(badgeId)) {
      userStats.badges.push(badgeId);
      await userStatsRef.update({ badges: userStats.badges });

      // Add points for earning badge
      await userStatsRef.update({
        totalPoints: (userStats.totalPoints || 0) + 100
      });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Award badge error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
