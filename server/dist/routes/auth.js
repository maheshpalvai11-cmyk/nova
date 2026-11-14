import { Router } from 'express';
import { asyncHandler } from '../utils/async-handler.js';
import { requireAuth } from '../middleware/auth.js';
export const authRouter = Router();
authRouter.post('/verify', requireAuth, (_request, response) => {
    response.json({ success: true, data: { userId: response.locals.userId } });
});
authRouter.get('/me', requireAuth, asyncHandler(async (_request, response) => {
    const { data, error } = await response.locals.supabase.auth.getUser(response.locals.accessToken);
    if (error || !data.user) {
        response.status(401).json({ success: false, error: { message: 'Session is no longer valid.' } });
        return;
    }
    response.json({ success: true, data: { id: data.user.id, email: data.user.email } });
}));
