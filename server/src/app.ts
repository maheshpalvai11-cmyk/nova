import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { env } from './config/env.js';
import { requireAuth } from './middleware/auth.js';
import { errorHandler } from './middleware/error-handler.js';
import { assistantRouter } from './routes/assistant.js';
import { authRouter } from './routes/auth.js';
import { learningRouter } from './routes/learning.js';
import { notificationsRouter } from './routes/notifications.js';
import { profileRouter } from './routes/profile.js';
import { progressRouter } from './routes/progress.js';
import { quizzesRouter } from './routes/quizzes.js';
import { resourcesRouter } from './routes/resources.js';
import { roadmapsRouter } from './routes/roadmaps.js';
import { skillxRouter } from './routes/skillx.js';

export const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({
  origin: env.CLIENT_ORIGIN,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Authorization', 'Content-Type'],
}));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_request, response) => {
  response.json({ success: true, data: { status: 'ok' } });
});

const sensitiveLimiter = rateLimit({
  windowMs: 60_000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, error: { message: 'Too many requests. Please try again shortly.' } },
});
app.use('/api/ai', sensitiveLimiter);
app.use('/api/roadmaps', sensitiveLimiter);
app.use('/api/lessons/generate', sensitiveLimiter);
app.use('/api/quizzes/generate', sensitiveLimiter);

app.use('/api/auth', authRouter);

const authenticatedApi = express.Router();
authenticatedApi.use(requireAuth);
authenticatedApi.use(profileRouter);
authenticatedApi.use('/roadmaps', roadmapsRouter);
authenticatedApi.use('/lessons', learningRouter);
authenticatedApi.use('/ai', assistantRouter);
authenticatedApi.use('/quizzes', quizzesRouter);
authenticatedApi.use('/skillx', skillxRouter);
authenticatedApi.use('/progress', progressRouter);
authenticatedApi.use('/notifications', notificationsRouter);
authenticatedApi.use('/resources', resourcesRouter);
app.use('/api', authenticatedApi);

app.use((_request, response) => {
  response.status(404).json({ success: false, error: { message: 'Route not found.' } });
});
app.use(errorHandler);
