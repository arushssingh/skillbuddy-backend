import express from 'express';
import { db } from '../config/firebase.js';
import AnalyticsEngine from '../services/analyticsEngine.js';
import { QuizAttempt, UserStats } from '../models/advancedModels.js';

const router = express.Router();

const analyticsEngine = new AnalyticsEngine(process.env.GEMINI_API_KEY);

// Submit quiz attempt with analytics
router.post('/submit', async (req, res) => {
  try {
    const { userId, lessonId, answers, score, totalQuestions, avgTimePerQuestion, topic } = req.body;

    const attempt = new QuizAttempt({
      userId,
      lessonId,
      answers,
      score,
      totalQuestions,
      avgTimePerQuestion,
      accuracy: (score / totalQuestions) * 100,
      topic,
      timestamp: new Date()
    });

    // Save attempt
    await db().collection('quizAttempts').add(JSON.parse(JSON.stringify(attempt)));

    // Update user stats
    const userStatsRef = db().collection('userStats').doc(userId);
    const userStatsDoc = await userStatsRef.get();
    
    let userStats;
    if (userStatsDoc.exists) {
      userStats = new UserStats(userStatsDoc.data());
    } else {
      userStats = new UserStats({ userId });
    }

    userStats.totalQuizzesTaken += 1;
    userStats.averageScore = ((userStats.averageScore * (userStats.totalQuizzesTaken - 1)) + attempt.accuracy) / userStats.totalQuizzesTaken;

    // Get recent attempts for adaptive difficulty
    const recentAttemptsSnapshot = await db().collection('quizAttempts')
      .where('userId', '==', userId)
      .orderBy('timestamp', 'desc')
      .limit(10)
      .get();

    const recentAttempts = recentAttemptsSnapshot.docs.map(doc => doc.data());
    
    // Calculate new difficulty
    userStats.difficultyMultiplier = analytics.calculateAdaptiveDifficulty(userStats, recentAttempts);

    // Calculate topic mastery
    const allAttemptsSnapshot = await db().collection('quizAttempts')
      .where('userId', '==', userId)
      .get();
    const allAttempts = allAttemptsSnapshot.docs.map(doc => doc.data());
    
    const topicMastery = analytics.calculateTopicMastery(allAttempts, topic);
    if (topicMastery) {
      userStats.topicMastery[topic] = topicMastery;
    }

    // Save updated stats
    await userStatsRef.set(JSON.parse(JSON.stringify(userStats)));

    // Analyze overall performance
    const performance = analytics.analyzeQuizPerformance(recentAttempts);

    res.json({
      success: true,
      performance,
      newDifficulty: userStats.difficultyMultiplier,
      topicMastery
    });
  } catch (error) {
    console.error('Quiz submit error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get user analytics
router.get('/analytics/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    // Get user stats
    const userStatsDoc = await db().collection('userStats').doc(userId).get();
    if (!userStatsDoc.exists) {
      return res.json({ stats: null, performance: null });
    }

    const userStats = userStatsDoc.data();

    // Get recent attempts
    const attemptsSnapshot = await db().collection('quizAttempts')
      .where('userId', '==', userId)
      .orderBy('timestamp', 'desc')
      .limit(20)
      .get();

    const attempts = attemptsSnapshot.docs.map(doc => doc.data());
    const performance = analytics.analyzeQuizPerformance(attempts);

    // Calculate weak topics
    const weakTopics = Object.entries(userStats.topicMastery || {})
      .filter(([_, mastery]) => mastery.precision < 70 || mastery.recall < 70)
      .map(([topic, mastery]) => ({ topic, ...mastery }))
      .sort((a, b) => a.precision - b.precision);

    // Memory retention predictions
    const retentionPredictions = {};
    const lessonsSnapshot = await db().collection('progress')
      .where('userId', '==', userId)
      .where('completed', '==', true)
      .get();

    lessonsSnapshot.docs.forEach(doc => {
      const data = doc.data();
      const lessonAttempts = attempts.filter(a => a.lessonId === data.lessonId);
      if (lessonAttempts.length > 0) {
        const scores = lessonAttempts.map(a => a.accuracy);
        retentionPredictions[data.lessonId] = analytics.predictRetention(
          data.lessonId,
          data.timestamp,
          scores
        );
      }
    });

    res.json({
      stats: userStats,
      performance,
      weakTopics,
      retentionPredictions,
      recentAttempts: attempts.slice(0, 10)
    });
  } catch (error) {
    console.error('Analytics fetch error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Generate daily schedule
router.post('/schedule/generate', async (req, res) => {
  try {
    const { userId, availableTime } = req.body;

    const userStatsDoc = await db().collection('userStats').doc(userId).get();
    if (!userStatsDoc.exists) {
      return res.status(404).json({ error: 'User stats not found' });
    }

    const userStats = userStatsDoc.data();
    const weakTopics = Object.entries(userStats.topicMastery || {})
      .filter(([_, mastery]) => mastery.precision < 75)
      .map(([topic, mastery]) => ({ topic, ...mastery }))
      .slice(0, 5);

    const schedule = await analytics.generateDailySchedule(
      userId,
      userStats,
      weakTopics,
      availableTime || 60
    );

    res.json({ schedule });
  } catch (error) {
    console.error('Schedule generation error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Generate micro-lesson
router.post('/micro-lesson/generate', async (req, res) => {
  try {
    const { topic, userId } = req.body;

    const userStatsDoc = await db().collection('userStats').doc(userId).get();
    const difficultyLevel = userStatsDoc.exists 
      ? Math.round(userStatsDoc.data().difficultyMultiplier * 5)
      : 5;

    const microLesson = await analytics.generateMicroLesson(topic, difficultyLevel);

    res.json({ microLesson });
  } catch (error) {
    console.error('Micro-lesson error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get motivation message
router.get('/motivation/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const userStatsDoc = await db().collection('userStats').doc(userId).get();
    if (!userStatsDoc.exists) {
      return res.json({ message: 'Welcome! Start your learning journey today!' });
    }

    const userStats = userStatsDoc.data();
    const attemptsSnapshot = await db().collection('quizAttempts')
      .where('userId', '==', userId)
      .orderBy('timestamp', 'desc')
      .limit(5)
      .get();

    const recentAttempts = attemptsSnapshot.docs.map(doc => doc.data());
    let performance = 'stable';
    
    if (recentAttempts.length >= 3) {
      const recentAvg = recentAttempts.slice(0, 3).reduce((sum, a) => sum + a.accuracy, 0) / 3;
      const olderAvg = recentAttempts.slice(3).reduce((sum, a) => sum + a.accuracy, 0) / Math.max(recentAttempts.length - 3, 1);
      performance = recentAvg > olderAvg + 5 ? 'improving' : recentAvg < olderAvg - 5 ? 'struggling' : 'stable';
    }

    const message = await analytics.generateMotivation(userStats, performance);

    res.json({ message, performance });
  } catch (error) {
    console.error('Motivation error:', error);
    res.json({ message: 'Keep learning, you\'re doing great!' });
  }
});

export default router;
