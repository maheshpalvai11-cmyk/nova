import { Router } from 'express';
import { asyncHandler } from '../utils/async-handler.js';
import { HttpError } from '../utils/http-error.js';
import { parseInput, unwrapDatabaseResult } from '../utils/validation.js';
import { resourceSchema } from '../validators/schemas.js';
export const resourcesRouter = Router();
resourcesRouter.get('/', asyncHandler(async (_request, response) => {
    const result = await response.locals.supabase.from('saved_resources')
        .select('id, title, url, resource_type, notes, created_at')
        .order('created_at', { ascending: false });
    const resources = unwrapDatabaseResult(result);
    response.json({ success: true, data: resources.map((item) => ({
            id: item.id,
            title: item.title,
            url: item.url,
            resourceType: item.resource_type,
            notes: item.notes,
            createdAt: item.created_at,
        })) });
}));
resourcesRouter.post('/', asyncHandler(async (request, response) => {
    const input = parseInput(resourceSchema, request.body);
    const result = await response.locals.supabase.from('saved_resources')
        .insert({
        user_id: response.locals.userId,
        title: input.title,
        url: input.url ?? null,
        resource_type: input.resourceType,
        notes: input.notes,
    })
        .select('id, title, url, resource_type, notes, created_at')
        .single();
    const resource = unwrapDatabaseResult(result);
    response.status(201).json({ success: true, data: {
            id: resource.id,
            title: resource.title,
            url: resource.url,
            resourceType: resource.resource_type,
            notes: resource.notes,
            createdAt: resource.created_at,
        } });
}));
resourcesRouter.delete('/:resourceId', asyncHandler(async (request, response) => {
    const result = await response.locals.supabase.from('saved_resources')
        .delete()
        .eq('id', request.params.resourceId)
        .select('id');
    if (result.error) {
        console.error('Saved resource deletion failed:', result.error.message);
        throw new HttpError(500, 'The saved resource could not be deleted.');
    }
    if (!result.data.length)
        throw new HttpError(404, 'The saved resource was not found.');
    response.json({ success: true, data: { id: request.params.resourceId } });
}));
