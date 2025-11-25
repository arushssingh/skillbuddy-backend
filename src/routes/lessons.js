import express from 'express';
import { db } from '../config/firebase.js';
import { verifyAuth } from '../middleware/verifyAuth.js';

const router = express.Router();

// Admin create lesson
router.post('/', verifyAuth, async (req, res) => {
  // Simple admin check (extend with custom claims later)
  if (!req.user.email?.endsWith('@admin.com')) return res.status(403).json({ error: 'Forbidden' });
  try {
    const { title, durationMinutes, tags = [], content = '', quiz = [] } = req.body;
    const doc = await db().collection('lessons').add({ title, durationMinutes, tags, content, quiz, createdAt: Date.now() });
    res.json({ id: doc.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// List lessons (public)
router.get('/', async (req, res) => {
  const snap = await db().collection('lessons').get();
  const lessons = [];
  snap.forEach(d => lessons.push({ id: d.id, ...d.data() }));
  res.json(lessons);
});

// Get single lesson
router.get('/:id', async (req, res) => {
  const doc = await db().collection('lessons').doc(req.params.id).get();
  if (!doc.exists) return res.status(404).json({ error: 'Not found' });
  res.json({ id: doc.id, ...doc.data() });
});

// Update lesson (admin)
router.put('/:id', verifyAuth, async (req, res) => {
  if (!req.user.email?.endsWith('@admin.com')) return res.status(403).json({ error: 'Forbidden' });
  try {
    await db().collection('lessons').doc(req.params.id).update(req.body);
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Delete lesson (admin)
router.delete('/:id', verifyAuth, async (req, res) => {
  if (!req.user.email?.endsWith('@admin.com')) return res.status(403).json({ error: 'Forbidden' });
  try {
    await db().collection('lessons').doc(req.params.id).delete();
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Mark progress
router.post('/:id/progress', verifyAuth, async (req, res) => {
  try {
    const lessonId = req.params.id;
    const { completed = false } = req.body;
    const key = `${req.user.uid}_${lessonId}`;
    await db().collection('userLessonProgress').doc(key).set({ userId: req.user.uid, lessonId, completed, updatedAt: Date.now() });
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Submit quiz score
router.post('/:id/quiz', verifyAuth, async (req, res) => {
  try {
    const lessonId = req.params.id;
    const { score, total } = req.body;
    await db().collection('quizScores').add({ userId: req.user.uid, lessonId, score, total, createdAt: Date.now() });
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;