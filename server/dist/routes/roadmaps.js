import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../utils/async-handler.js';
import { HttpError } from '../utils/http-error.js';
import { parseInput, unwrapDatabaseResult } from '../utils/validation.js';
import { generateJson } from '../services/gemini.js';
import { roadmapDaySchema, roadmapRequestSchema } from '../validators/schemas.js';
export const roadmapsRouter = Router();
const roadmapOutput = z.object({
    title: z.string().trim().min(1).max(160),
    days: z.array(roadmapDaySchema),
});
function mapDay(day) {
    return {
        id: day.id,
        dayNumber: day.day_number,
        topic: day.topic,
        objectives: day.objectives,
        concepts: day.concepts,
        explanation: day.explanation,
        practicalExample: day.practical_example,
        practiceTask: day.practice_task,
        estimatedMinutes: day.estimated_minutes,
        completedAt: day.completed_at,
    };
}
function mapRoadmap(row) {
    const days = (row.roadmap_days ?? [])
        .map(mapDay)
        .sort((left, right) => Number(left.dayNumber) - Number(right.dayNumber));
    return {
        id: row.id,
        title: row.title,
        goal: row.goal,
        currentLevel: row.current_level,
        dailyStudyMinutes: row.daily_study_minutes,
        durationDays: row.duration_days,
        preferredLanguage: row.preferred_language,
        status: row.status,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        days,
        daysCount: days.length,
        completedDays: days.filter((day) => Boolean(day.completedAt)).length,
    };
}
roadmapsRouter.get('/', asyncHandler(async (_request, response) => {
    const result = await response.locals.supabase.from('roadmaps')
        .select('id, title, goal, current_level, daily_study_minutes, duration_days, preferred_language, status, created_at, updated_at, roadmap_days(id, day_number, topic, objectives, concepts, explanation, practical_example, practice_task, estimated_minutes, completed_at)')
        .order('created_at', { ascending: false });
    const rows = unwrapDatabaseResult(result);
    response.json({ success: true, data: rows.map(mapRoadmap) });
}));
roadmapsRouter.post('/', asyncHandler(async (request, response) => {
    const input = parseInput(roadmapRequestSchema, request.body);
    const userId = response.locals.userId;
    const chunks = [];
    let roadmapTitle = input.goal;
    for (let offset = 0; offset < input.durationDays; offset += 15) {
        const count = Math.min(15, input.durationDays - offset);
        const outputSchema = roadmapOutput.extend({ days: z.array(roadmapDaySchema).length(count) });
        const generated = await generateJson(`Create a practical, beginner-friendly learning roadmap in ${input.preferredLanguage} for "${input.goal}".
Student level: ${input.currentLevel}. Daily time: ${input.dailyStudyMinutes} minutes.
Generate exactly ${count} days, covering only roadmap days ${offset + 1} through ${offset + count}.
Return JSON with "title" and a "days" array. Each day needs dayNumber (the actual day number in this overall plan), topic, objectives (2-4), concepts (2-5), a concise detailed explanation, a practicalExample, a practiceTask, and estimatedMinutes.
Keep each day achievable within the daily time. Progress concepts in a sensible order. Do not include markdown fences.`, (value) => outputSchema.parse(value));
        chunks.push(...generated.days.map((day, index) => ({ ...day, dayNumber: offset + index + 1 })));
        if (offset === 0)
            roadmapTitle = generated.title;
    }
    const roadmapResult = await response.locals.supabase.from('roadmaps').insert({
        user_id: userId,
        title: roadmapTitle,
        goal: input.goal,
        current_level: input.currentLevel,
        daily_study_minutes: input.dailyStudyMinutes,
        duration_days: input.durationDays,
        preferred_language: input.preferredLanguage,
    }).select('*').single();
    const roadmap = unwrapDatabaseResult(roadmapResult);
    const daysResult = await response.locals.supabase.from('roadmap_days').insert(chunks.map((day) => ({
        roadmap_id: roadmap.id,
        day_number: day.dayNumber,
        topic: day.topic,
        objectives: day.objectives,
        concepts: day.concepts,
        explanation: day.explanation,
        practical_example: day.practicalExample,
        practice_task: day.practiceTask,
        estimated_minutes: day.estimatedMinutes,
    }))).select('*');
    const savedDays = daysResult.error ? null : unwrapDatabaseResult(daysResult);
    if (daysResult.error) {
        console.error('Roadmap day persistence failed:', daysResult.error.message);
        await response.locals.supabase.from('roadmaps').delete().eq('id', roadmap.id);
        throw new HttpError(500, 'The generated roadmap could not be saved.');
    }
    response.status(201).json({ success: true, data: mapRoadmap({ ...roadmap, roadmap_days: savedDays }) });
}));
roadmapsRouter.get('/:roadmapId', asyncHandler(async (request, response) => {
    const result = await response.locals.supabase.from('roadmaps')
        .select('*, roadmap_days(*)')
        .eq('id', request.params.roadmapId)
        .single();
    response.json({ success: true, data: mapRoadmap(unwrapDatabaseResult(result)) });
}));
roadmapsRouter.put('/:roadmapId', asyncHandler(async (request, response) => {
    const input = parseInput(z.object({
        title: z.string().trim().min(1).max(160).optional(),
        status: z.enum(['active', 'completed', 'archived']).optional(),
    }).refine((value) => value.title !== undefined || value.status !== undefined), request.body);
    const result = await response.locals.supabase.from('roadmaps')
        .update({
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
    })
        .eq('id', request.params.roadmapId)
        .select('*')
        .single();
    response.json({ success: true, data: unwrapDatabaseResult(result) });
}));
roadmapsRouter.delete('/:roadmapId', asyncHandler(async (request, response) => {
    const result = await response.locals.supabase.from('roadmaps')
        .delete()
        .eq('id', request.params.roadmapId)
        .select('id');
    if (result.error) {
        console.error('Roadmap deletion failed:', result.error.message);
        throw new HttpError(500, 'The roadmap could not be deleted.');
    }
    if (!result.data.length)
        throw new HttpError(404, 'The requested roadmap was not found.');
    response.json({ success: true, data: { id: request.params.roadmapId } });
}));
roadmapsRouter.put('/:roadmapId/days/:dayId/complete', asyncHandler(async (request, response) => {
    const { completed } = parseInput(z.object({ completed: z.boolean() }), request.body);
    const result = await response.locals.supabase.from('roadmap_days')
        .update({ completed_at: completed ? new Date().toISOString() : null })
        .eq('id', request.params.dayId)
        .eq('roadmap_id', request.params.roadmapId)
        .select('id, completed_at')
        .single();
    const day = unwrapDatabaseResult(result);
    const daysResult = await response.locals.supabase.from('roadmap_days')
        .select('completed_at')
        .eq('roadmap_id', request.params.roadmapId);
    const days = unwrapDatabaseResult(daysResult);
    const allComplete = days.length > 0 && days.every((item) => Boolean(item.completed_at));
    await response.locals.supabase.from('roadmaps')
        .update({ status: allComplete ? 'completed' : 'active' })
        .eq('id', request.params.roadmapId);
    response.json({ success: true, data: { id: day.id, completedAt: day.completed_at } });
}));
