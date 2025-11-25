// Quiz Analytics Model - tracks performance metrics
class QuizAttempt {
  constructor(data) {
    this.userId = data.userId;
    this.lessonId = data.lessonId;
    this.timestamp = data.timestamp || new Date();
    this.answers = data.answers || []; // Array of {questionId, answer, correct, timeSpent}
    this.score = data.score;
    this.totalQuestions = data.totalQuestions;
    this.avgTimePerQuestion = data.avgTimePerQuestion;
    this.accuracy = data.accuracy; // Percentage
    this.confidence = data.confidence; // Self-reported or calculated
    this.difficultyLevel = data.difficultyLevel; // Current difficulty
  }
}

// User Statistics Model
class UserStats {
  constructor(data) {
    this.userId = data.userId;
    this.totalLessonsCompleted = data.totalLessonsCompleted || 0;
    this.totalQuizzesTaken = data.totalQuizzesTaken || 0;
    this.averageScore = data.averageScore || 0;
    this.averageSpeed = data.averageSpeed || 0; // Questions per minute
    this.currentStreak = data.currentStreak || 0;
    this.longestStreak = data.longestStreak || 0;
    this.totalPoints = data.totalPoints || 0;
    this.level = data.level || 1;
    this.badges = data.badges || [];
    this.topicMastery = data.topicMastery || {}; // {topic: {precision, recall, attempts}}
    this.difficultyMultiplier = data.difficultyMultiplier || 1.0;
    this.lastActivityDate = data.lastActivityDate;
    this.weeklyGoal = data.weeklyGoal || 5; // Lessons per week
    this.retentionScores = data.retentionScores || {}; // {lessonId: predicted retention %} 
  }
}

// Challenge Model
class Challenge {
  constructor(data) {
    this.id = data.id;
    this.title = data.title;
    this.description = data.description;
    this.type = data.type; // 'weekly', 'daily', 'special'
    this.startDate = data.startDate;
    this.endDate = data.endDate;
    this.requirements = data.requirements; // {lessonsToComplete: 5, minScore: 80}
    this.reward = data.reward; // {points, badge}
    this.participants = data.participants || [];
    this.active = data.active !== false;
  }
}

// Badge Model
class Badge {
  constructor(data) {
    this.id = data.id;
    this.name = data.name;
    this.description = data.description;
    this.icon = data.icon;
    this.rarity = data.rarity; // 'common', 'rare', 'epic', 'legendary'
    this.criteria = data.criteria; // Achievement criteria
    this.earnedBy = data.earnedBy || []; // User IDs
  }
}

// Forum Post Model
class ForumPost {
  constructor(data) {
    this.id = data.id;
    this.userId = data.userId;
    this.userName = data.userName;
    this.title = data.title;
    this.content = data.content;
    this.topic = data.topic;
    this.tags = data.tags || [];
    this.timestamp = data.timestamp || new Date();
    this.upvotes = data.upvotes || 0;
    this.downvotes = data.downvotes || 0;
    this.answers = data.answers || [];
    this.aiHighlighted = data.aiHighlighted || false;
    this.aiSummary = data.aiSummary || null;
    this.flaggedAsSpam = data.flaggedAsSpam || false;
    this.views = data.views || 0;
  }
}

// Forum Answer Model
class ForumAnswer {
  constructor(data) {
    this.id = data.id;
    this.postId = data.postId;
    this.userId = data.userId;
    this.userName = data.userName;
    this.content = data.content;
    this.timestamp = data.timestamp || new Date();
    this.upvotes = data.upvotes || 0;
    this.downvotes = data.downvotes || 0;
    this.aiVerified = data.aiVerified || false;
    this.aiScore = data.aiScore || 0; // Quality score 0-100
  }
}

// Uploaded Content Model
class UploadedContent {
  constructor(data) {
    this.id = data.id;
    this.userId = data.userId;
    this.type = data.type; // 'pdf', 'image', 'url', 'book'
    this.originalName = data.originalName;
    this.storageUrl = data.storageUrl;
    this.uploadDate = data.uploadDate || new Date();
    this.processed = data.processed || false;
    this.generatedContent = data.generatedContent || {
      notes: null,
      flashcards: [],
      mcqs: [],
      mindmap: null,
      fillInBlanks: [],
      summary: null
    };
    this.tags = data.tags || [];
    this.extractedText = data.extractedText || null;
  }
}

// Daily Schedule Item
class ScheduleItem {
  constructor(data) {
    this.id = data.id;
    this.userId = data.userId;
    this.date = data.date;
    this.lessonId = data.lessonId;
    this.lessonTitle = data.lessonTitle;
    this.priority = data.priority; // 'high', 'medium', 'low'
    this.estimatedTime = data.estimatedTime; // Minutes
    this.completed = data.completed || false;
    this.aiReasoning = data.aiReasoning; // Why AI scheduled this
    this.topic = data.topic;
  }
}

export {
  QuizAttempt,
  UserStats,
  Challenge,
  Badge,
  ForumPost,
  ForumAnswer,
  UploadedContent,
  ScheduleItem
};
