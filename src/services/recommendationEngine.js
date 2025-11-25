// Simple heuristic recommendation engine.
// Future: incorporate embeddings + vector similarity.
import { db } from '../config/firebase.js';

export async function getRecommendationsForUser(userId, limit = 5) {
  // Fetch user progress & quiz performance
  const progressSnap = await db().collection('userLessonProgress').where('userId', '==', userId).get();
  const completedLessonIds = new Set();
  progressSnap.forEach(doc => { if (doc.data().completed) completedLessonIds.add(doc.data().lessonId); });

  // Fetch lessons
  const lessonsSnap = await db().collection('lessons').get();
  const scored = [];
  lessonsSnap.forEach(doc => {
    const data = doc.data();
    const baseScore = 1;
    // Penalize already completed
    const completionPenalty = completedLessonIds.has(doc.id) ? -100 : 0;
    // Duration preference (prefer <= 20 mins)
    const durationBoost = data.durationMinutes <= 20 ? 5 : 0;
    // Tag synergy (placeholder: boost if tag 'core')
    const tagBoost = (data.tags || []).includes('core') ? 3 : 0;
    const score = baseScore + completionPenalty + durationBoost + tagBoost;
    scored.push({ id: doc.id, score, lesson: { id: doc.id, ...data } });
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map(s => s.lesson);
}