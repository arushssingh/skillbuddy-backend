import express from 'express';
import { verifyAuth } from '../middleware/verifyAuth.js';
import { generateChatResponse } from '../services/geminiClient.js';
import { db } from '../config/firebase.js';

const router = express.Router();

router.post('/', verifyAuth, async (req, res) => {
  try {
    const { prompt, lessonId } = req.body;
    let context = '';
    if (lessonId) {
      const doc = await db().collection('lessons').doc(lessonId).get();
      if (doc.exists) context = doc.data().content?.slice(0, 4000) || '';
    }
    const reply = await generateChatResponse(prompt, context);
    res.json({ reply });
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;