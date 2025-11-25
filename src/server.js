import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import recommendationsRouter from './routes/recommendations.js';
import lessonsRouter from './routes/lessons.js';
import chatbotRouter from './routes/chatbot.js';
import analyticsRouter from './routes/analytics.js';
import gamificationRouter from './routes/gamification.js';
import forumRouter from './routes/forum.js';
import uploadRouter from './routes/upload.js';
import { initFirebase } from './config/firebase.js';

dotenv.config();
initFirebase();

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});

app.get('/health', (req, res) => res.json({ ok: true }));
app.use('/api/lessons', lessonsRouter);
app.use('/api/recommendations', recommendationsRouter);
app.use('/api/chat', chatbotRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/gamification', gamificationRouter);
app.use('/api/forum', forumRouter);
app.use('/api/upload', uploadRouter);

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`SkillBuddy backend running on port ${PORT}`);
});

server.on('error', (err) => {
  console.error('Server error:', err);
  process.exit(1);
});
