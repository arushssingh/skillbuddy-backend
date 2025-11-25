import axios from 'axios';

const GEMINI_MODEL = 'gemini-2.0-flash-lite';

class AnalyticsEngine {
  constructor(geminiApiKey) {
    this.apiKey = geminiApiKey;
  }

  /**
   * Analyze quiz performance metrics
   */
  analyzeQuizPerformance(attempts) {
    if (!attempts || attempts.length === 0) return null;

    const totalQuestions = attempts.reduce((sum, a) => sum + a.totalQuestions, 0);
    const correctAnswers = attempts.reduce((sum, a) => sum + (a.score || 0), 0);
    const totalTime = attempts.reduce((sum, a) => sum + a.avgTimePerQuestion * a.totalQuestions, 0);

    const avgSpeed = totalTime > 0 ? totalQuestions / (totalTime / 60) : 0; // Questions per minute
    const avgAccuracy = (correctAnswers / totalQuestions) * 100;

    // Calculate confidence score based on consistency
    const accuracyVariance = this.calculateVariance(attempts.map(a => a.accuracy));
    const confidence = Math.max(0, 100 - accuracyVariance * 10); // Lower variance = higher confidence

    // Speed trend
    const speedTrend = this.calculateTrend(attempts.map(a => a.avgTimePerQuestion));

    return {
      avgSpeed: parseFloat(avgSpeed.toFixed(2)),
      avgAccuracy: parseFloat(avgAccuracy.toFixed(2)),
      confidence: parseFloat(confidence.toFixed(2)),
      speedTrend, // 'improving', 'declining', 'stable'
      totalAttempts: attempts.length
    };
  }

  /**
   * Calculate adaptive difficulty level
   */
  calculateAdaptiveDifficulty(userStats, recentAttempts) {
    let currentMultiplier = userStats.difficultyMultiplier || 1.0;

    if (recentAttempts.length < 3) return currentMultiplier;

    const lastThree = recentAttempts.slice(-3);
    const avgAccuracy = lastThree.reduce((sum, a) => sum + a.accuracy, 0) / 3;
    const avgSpeed = lastThree.reduce((sum, a) => sum + (1 / a.avgTimePerQuestion), 0) / 3;

    // Increase difficulty if consistently scoring >85% with good speed
    if (avgAccuracy > 85 && avgSpeed > 0.5) {
      currentMultiplier = Math.min(currentMultiplier + 0.1, 2.0);
    }
    // Decrease difficulty if struggling (<60%)
    else if (avgAccuracy < 60) {
      currentMultiplier = Math.max(currentMultiplier - 0.15, 0.5);
    }
    // Slight decrease if slow and struggling
    else if (avgAccuracy < 70 && avgSpeed < 0.3) {
      currentMultiplier = Math.max(currentMultiplier - 0.1, 0.5);
    }

    return parseFloat(currentMultiplier.toFixed(2));
  }

  /**
   * Calculate topic mastery (precision & recall)
   */
  calculateTopicMastery(attempts, topic) {
    const topicAttempts = attempts.filter(a => a.topic === topic);
    if (topicAttempts.length === 0) return null;

    const correct = topicAttempts.reduce((sum, a) => sum + a.score, 0);
    const total = topicAttempts.reduce((sum, a) => sum + a.totalQuestions, 0);

    // Precision: accuracy when attempting this topic
    const precision = (correct / total) * 100;

    // Recall: consistency over time (recent attempts weighted more)
    const recentAccuracy = topicAttempts.slice(-5).reduce((sum, a) => sum + a.accuracy, 0) / Math.min(topicAttempts.length, 5);
    const recall = recentAccuracy;

    return {
      precision: parseFloat(precision.toFixed(2)),
      recall: parseFloat(recall.toFixed(2)),
      attempts: topicAttempts.length,
      lastAttempt: topicAttempts[topicAttempts.length - 1].timestamp
    };
  }

  /**
   * Predict memory retention using spaced repetition algorithm
   */
  predictRetention(lessonId, completionDate, quizScores) {
    const daysSince = (Date.now() - new Date(completionDate).getTime()) / (1000 * 60 * 60 * 24);
    const avgScore = quizScores.reduce((sum, s) => sum + s, 0) / quizScores.length;

    // Ebbinghaus forgetting curve with score adjustment
    const retention = avgScore * Math.exp(-daysSince / (7 + avgScore / 10));

    return parseFloat(retention.toFixed(2));
  }

  /**
   * Generate AI-powered daily schedule
   */
  async generateDailySchedule(userId, userStats, weakTopics, availableTime) {
    const prompt = `
You are an AI tutor creating a personalized daily study schedule.

User Stats:
- Level: ${userStats.level}
- Average Score: ${userStats.averageScore}%
- Current Streak: ${userStats.currentStreak} days
- Difficulty Multiplier: ${userStats.difficultyMultiplier}

Weak Topics (need improvement):
${weakTopics.map(t => `- ${t.topic}: Precision ${t.precision}%, Recall ${t.recall}%`).join('\n')}

Available Study Time: ${availableTime} minutes

Create a JSON array of study tasks for today. Focus on weak topics and spaced repetition.
Format: [{"topic": "topic name", "activity": "lesson/quiz/review", "duration": minutes, "priority": "high/medium/low", "reasoning": "why this task"}]

Return ONLY valid JSON, no markdown.
    `;

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${this.apiKey}`;
      const response = await axios.post(url, {
        contents: [{ parts: [{ text: prompt }] }]
      });
      const text = response.data.candidates[0]?.content?.parts[0]?.text || '';
      const jsonMatch = text.trim().match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return [];
    } catch (error) {
      console.error('Schedule generation error:', error);
      return [];
    }
  }

  /**
   * Generate micro-lesson for targeted topic
   */
  async generateMicroLesson(topic, difficultyLevel, duration = 5) {
    const prompt = `
Create a ${duration}-minute micro-lesson on "${topic}" at difficulty level ${difficultyLevel}/10.

Include:
1. Core Concept (2-3 sentences)
2. Key Points (3-5 bullet points)
3. Quick Example
4. Practice Question

Format as JSON: {"title": "", "content": "", "keyPoints": [], "example": "", "practiceQuestion": {"question": "", "options": [], "correctAnswer": 0}}

Return ONLY valid JSON, no markdown.
    `;

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${this.apiKey}`;
      const response = await axios.post(url, {
        contents: [{ parts: [{ text: prompt }] }]
      });
      const text = response.data.candidates[0]?.content?.parts[0]?.text || '';
      const jsonMatch = text.trim().match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return null;
    } catch (error) {
      console.error('Micro-lesson generation error:', error);
      return null;
    }
  }

  /**
   * Generate AI motivation message
   */
  async generateMotivation(userStats, recentPerformance) {
    const context = recentPerformance === 'improving' ? 'improving' : 
                   recentPerformance === 'struggling' ? 'facing challenges' : 'maintaining steady progress';

    const prompt = `
Generate a short, encouraging message (1-2 sentences) for a student who is ${context}.
Their current streak is ${userStats.currentStreak} days and level is ${userStats.level}.
Be specific, positive, and actionable. No generic platitudes.
    `;

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${this.apiKey}`;
      const response = await axios.post(url, {
        contents: [{ parts: [{ text: prompt }] }]
      });
      return response.data.candidates[0]?.content?.parts[0]?.text?.trim() || "Keep pushing forward! Every step counts toward mastery.";
    } catch (error) {
      return "Keep pushing forward! Every step counts toward mastery.";
    }
  }

  // Helper methods
  calculateVariance(numbers) {
    if (numbers.length === 0) return 0;
    const mean = numbers.reduce((sum, n) => sum + n, 0) / numbers.length;
    const variance = numbers.reduce((sum, n) => sum + Math.pow(n - mean, 2), 0) / numbers.length;
    return Math.sqrt(variance);
  }

  calculateTrend(values) {
    if (values.length < 2) return 'stable';
    const recent = values.slice(-3);
    const older = values.slice(-6, -3);
    if (older.length === 0) return 'stable';

    const recentAvg = recent.reduce((sum, v) => sum + v, 0) / recent.length;
    const olderAvg = older.reduce((sum, v) => sum + v, 0) / older.length;

    if (recentAvg < olderAvg * 0.9) return 'improving'; // Less time = faster
    if (recentAvg > olderAvg * 1.1) return 'declining';
    return 'stable';
  }
}

export default AnalyticsEngine;
