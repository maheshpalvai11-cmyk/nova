import { Router } from 'express';
import { asyncHandler } from '../utils/async-handler.js';
import { HttpError } from '../utils/http-error.js';
import { unwrapDatabaseResult } from '../utils/validation.js';
export const notificationsRouter = Router();
notificationsRouter.get('/', asyncHandler(async (_request, response) => {
    const result = await response.locals.supabase.from('notifications')
        .select('id, kind, title, body, data, read_at, created_at')
        .order('created_at', { ascending: false })
        .limit(100);
    const notifications = unwrapDatabaseResult(result);
    response.json({ success: true, data: notifications.map((item) => ({
            id: item.id,
            kind: item.kind,
            title: item.title,
            body: item.body,
            data: item.data,
            readAt: item.read_at,
            createdAt: item.created_at,
        })) });
}));
notificationsRouter.put('/read-all', asyncHandler(async (_request, response) => {
    const result = await response.locals.supabase.from('notifications')
        .update({ read_at: new Date().toISOString() })
        .is('read_at', null)
        .select('id');
    if (result.error) {
        console.error('Notification read update failed:', result.error.message);
        throw new HttpError(500, 'Notifications could not be updated.');
    }
    response.json({ success: true, data: { updated: result.data.length } });
}));
notificationsRouter.put('/:notificationId/read', asyncHandler(async (request, response) => {
    const result = await response.locals.supabase.from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('id', request.params.notificationId)
        .select('id, read_at')
        .single();
    const notification = unwrapDatabaseResult(result);
    response.json({ success: true, data: { id: notification.id, readAt: notification.read_at } });
}));
