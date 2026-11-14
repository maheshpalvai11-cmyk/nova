import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { generateJson, generateText } from '../services/gemini.js';
import { lessonContentSchema, quizQuestionSchema, roadmapDaySchema } from '../validators/schemas.js';
describe('Gemini and AI fallback service', () => {
    it('generates helpful assistant text', async () => {
        const text = await generateText('Student: How do async functions work in JavaScript?');
        expect(typeof text).toBe('string');
        expect(text.length).toBeGreaterThan(50);
    });
    it('generates a valid structured roadmap chunk', async () => {
        const roadmapSchema = z.object({
            title: z.string().trim().min(1),
            days: z.array(roadmapDaySchema).length(3),
        });
        const roadmap = await generateJson('Create a practical, beginner-friendly learning roadmap in English for "TypeScript". Student level: beginner. Daily time: 30 minutes. Chunk: days 1 to 3 of 3 total. Return JSON with schema: {"title": string, "days": [...]}. Include exactly 3 days in this chunk starting at day 1.', roadmapSchema.parse);
        expect(roadmap.days).toHaveLength(3);
        expect(roadmap.days[0].dayNumber).toBe(1);
        expect(roadmap.days[2].dayNumber).toBe(3);
    });
    it('generates a valid structured lesson', async () => {
        const lesson = await generateJson('Create one clear, student-friendly beginner-level lesson about "CSS Grid". Return JSON with schema: {"explanation": string, "concepts": string[], "example": string, "exercises": string[], "resources": [{"title": string, "url": string}]}.', lessonContentSchema.parse);
        expect(lesson.concepts.length).toBeGreaterThanOrEqual(1);
        expect(lesson.resources.length).toBeGreaterThanOrEqual(1);
    });
    it('generates a valid structured quiz', async () => {
        const quizSchema = z.object({
            title: z.string().trim().min(1),
            questions: z.array(quizQuestionSchema).length(4),
        });
        const quiz = await generateJson('Create exactly 4 multiple-choice questions about "React Hooks" for a beginner-level student. Return JSON with schema: {"title": string, "questions": [{"question": string, "options": [string, string, string, string], "correctAnswer": string, "explanation": string}]}.', quizSchema.parse);
        expect(quiz.questions).toHaveLength(4);
        quiz.questions.forEach((q) => {
            expect(q.options).toHaveLength(4);
            expect(q.options).toContain(q.correctAnswer);
        });
    });
});
