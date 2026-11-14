import { Router } from 'express';
import { z } from 'zod';
import { generateJson } from '../services/gemini.js';
import { asyncHandler } from '../utils/async-handler.js';
import { HttpError } from '../utils/http-error.js';
import { parseInput, unwrapDatabaseResult } from '../utils/validation.js';
import { lessonContentSchema, lessonGenerateSchema } from '../validators/schemas.js';
export const learningRouter = Router();
function mapLesson(row) {
    const progress = row.lesson_progress?.[0];
    return {
        id: row.id,
        title: row.title,
        topic: row.topic,
        content: row.content,
        difficulty: row.difficulty,
        estimatedMinutes: row.estimated_minutes,
        roadmapDayId: row.roadmap_day_id,
        createdAt: row.created_at,
        progress: progress ? { completedAt: progress.completed_at, minutesSpent: progress.minutes_spent } : null,
    };
}
learningRouter.post('/generate', asyncHandler(async (request, response) => {
    const input = parseInput(lessonGenerateSchema, request.body);
    const userId = response.locals.userId;
    const client = response.locals.supabase;
    let lessonTopic = input.topic ?? '';
    let lessonMinutes = input.estimatedMinutes ?? 30;
    let difficulty = input.difficulty;
    let title = lessonTopic;
    if (input.roadmapDayId) {
        const dayResult = await client.from('roadmap_days')
            .select('*, roadmaps!inner(user_id, current_level)')
            .eq('id', input.roadmapDayId)
            .single();
        const roadmapDay = unwrapDatabaseResult(dayResult);
        lessonTopic = String(roadmapDay.topic);
        lessonMinutes = Number(roadmapDay.estimated_minutes);
        difficulty = String(roadmapDay.roadmaps.current_level);
        title = lessonTopic;
        const existingResult = await client.from('daily_lessons')
            .select('*, lesson_progress(completed_at, minutes_spent)')
            .eq('user_id', userId)
            .eq('roadmap_day_id', input.roadmapDayId)
            .maybeSingle();
        if (existingResult.error) {
            console.error('Existing lesson lookup failed:', existingResult.error.message);
            throw new HttpError(500, 'The saved lesson could not be loaded.');
        }
        if (existingResult.data) {
            response.json({ success: true, data: mapLesson(existingResult.data) });
            return;
        }
    }
    const content = await generateJson(`Create one clear, student-friendly ${difficulty}-level lesson about "${lessonTopic}".
The student has about ${lessonMinutes} minutes. Return JSON with these fields: explanation (a useful lesson in approachable language), concepts (2-6 short key ideas), example (one practical example), exercises (1-4 concrete practice tasks), resources (up to 3 reputable real URLs with title and url; use an empty array if unsure).
Avoid claiming the student has completed anything. Do not include markdown fences.`, (value) => lessonContentSchema.parse(value));
    const insertResult = await client.from('daily_lessons').insert({
        user_id: userId,
        roadmap_day_id: input.roadmapDayId ?? null,
        title,
        topic: lessonTopic,
        content,
        difficulty,
        estimated_minutes: lessonMinutes,
    }).select('*, lesson_progress(completed_at, minutes_spent)').single();
    if (insertResult.error) {
        if (insertResult.error.code === '23505' && input.roadmapDayId) {
            const saved = await client.from('daily_lessons')
                .select('*, lesson_progress(completed_at, minutes_spent)')
                .eq('user_id', userId)
                .eq('roadmap_day_id', input.roadmapDayId)
                .single();
            response.json({ success: true, data: mapLesson(unwrapDatabaseResult(saved)) });
            return;
        }
        console.error('Lesson persistence failed:', insertResult.error.message);
        throw new HttpError(500, 'The generated lesson could not be saved.');
    }
    response.status(201).json({ success: true, data: mapLesson(insertResult.data) });
}));
learningRouter.get('/', asyncHandler(async (_request, response) => {
    const result = await response.locals.supabase.from('daily_lessons')
        .select('*, lesson_progress(completed_at, minutes_spent)')
        .order('created_at', { ascending: false });
    const rows = unwrapDatabaseResult(result);
    response.json({ success: true, data: rows.map(mapLesson) });
}));
learningRouter.post('/:lessonId/complete', asyncHandler(async (request, response) => {
    const { minutesSpent } = parseInput(z.object({
        minutesSpent: z.number().int().min(0).max(600).default(0),
    }), request.body ?? {});
    const client = response.locals.supabase;
    const lessonResult = await client.from('daily_lessons')
        .select('id')
        .eq('id', request.params.lessonId)
        .single();
    unwrapDatabaseResult(lessonResult);
    const progressResult = await client.from('lesson_progress')
        .upsert({
        user_id: response.locals.userId,
        daily_lesson_id: request.params.lessonId,
        completed_at: new Date().toISOString(),
        minutes_spent: minutesSpent,
        updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id,daily_lesson_id' })
        .select('completed_at, minutes_spent')
        .single();
    const progress = unwrapDatabaseResult(progressResult);
    response.json({ success: true, data: { progress: { completedAt: progress.completed_at, minutesSpent: progress.minutes_spent } } });
}));
