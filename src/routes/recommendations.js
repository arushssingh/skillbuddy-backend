import express from 'express';
import { verifyAuth } from '../middleware/verifyAuth.js';
import { getRecommendationsForUser } from '../services/recommendationEngine.js';

const router = express.Router();

router.get('/', verifyAuth, async (req, res) => {
  try {
    const recs = await getRecommendationsForUser(req.user.uid, Number(req.query.limit) || 5);
    res.json(recs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;