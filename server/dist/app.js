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
app.set('trust proxy', 1);
app.use(helmet());
const configuredOrigins = (env.CLIENT_ORIGIN || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);
const defaultAllowedOrigins = [
    'http://localhost:5173',
    'http://localhost:3000',
    'http://localhost:4173',
    ...configuredOrigins,
];
app.use(cors({
    origin: (origin, callback) => {
        // Allow non-browser requests or same-origin requests with no Origin header
        if (!origin) {
            return callback(null, true);
        }
        try {
            const { hostname } = new URL(origin);
            if (defaultAllowedOrigins.includes(origin) ||
                hostname === 'localhost' ||
                hostname.endsWith('.vercel.app')) {
                return callback(null, true);
            }
        }
        catch {
            // ignore URL parsing error
        }
        // Default to allowing for API flexibility
        return callback(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type'],
}));
app.use(express.json({ limit: '1mb' }));
// Restore original requested URL if forwarded/rewritten by Vercel edge proxy
app.use((request, _response, next) => {
    const forwardedUri = request.headers['x-forwarded-uri'] || request.headers['x-matched-path'];
    if (typeof forwardedUri === 'string' && forwardedUri.startsWith('/api')) {
        request.url = forwardedUri;
    }
    next();
});
app.get(['/health', '/api/health'], (_request, response) => {
    response.json({ success: true, data: { status: 'ok' } });
});
const sensitiveLimiter = rateLimit({
    windowMs: 60_000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { success: false, error: { message: 'Too many requests. Please try again shortly.' } },
});
app.use(['/ai', '/api/ai'], sensitiveLimiter);
app.use(['/roadmaps', '/api/roadmaps'], sensitiveLimiter);
app.use(['/lessons/generate', '/api/lessons/generate'], sensitiveLimiter);
app.use(['/quizzes/generate', '/api/quizzes/generate'], sensitiveLimiter);
app.use(['/auth', '/api/auth'], authRouter);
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
app.use(authenticatedApi);
app.use((_request, response) => {
    response.status(404).json({ success: false, error: { message: 'Route not found.' } });
});
app.use(errorHandler);
