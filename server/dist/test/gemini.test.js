import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { generateJson, generateText } from '../services/gemini.js';
import { lessonContentSchema, quizQuestionSchema, roadmapDaySchema } from '../validators/schemas.js';
describe('Gemini and AI fallback service', () => {
    it('generates helpful and relevant assistant text for JavaScript closures', { timeout: 45_000 }, async () => {
        const text = await generateText('Student: What is a closure in JavaScript?');
        expect(typeof text).toBe('string');
        expect(text.toLowerCase()).toContain('closure');
        expect(text.toLowerCase()).toMatch(/function|scope|variable/);
    });
    it('generates helpful and relevant assistant text for CSS centering', { timeout: 45_000 }, async () => {
        const cssText = await generateText('Student: How do I center a div in CSS?');
        expect(cssText.toLowerCase()).toContain('center');
        expect(cssText.toLowerCase()).toMatch(/flex|grid|margin/);
    });
    it('generates helpful and relevant assistant text for React useState', { timeout: 45_000 }, async () => {
        const reactText = await generateText('Student: How does useState work in React?');
        expect(reactText.toLowerCase()).toContain('usestate');
        expect(reactText.toLowerCase()).toMatch(/state|render|component/);
    });
    it('supports the complete two-way voice dialogue acceptance scenario: loops -> real-life example -> short quiz -> answer evaluation', { timeout: 45_000 }, async () => {
        // Turn 1: Teach me Python loops
        const loopsResponse = await generateText('Student: Teach me Python loops.');
        expect(loopsResponse.toLowerCase()).toContain('loop');
        expect(loopsResponse.toLowerCase()).toMatch(/for|while/);
        // Turn 2: Conversational interruption: Explain using a real-life example
        const exampleResponse = await generateText('Student: Explain using a real-life example.');
        expect(exampleResponse.toLowerCase()).toMatch(/example|playlist|alarm|loop/);
        // Turn 3: Student types: Give me a short quiz
        const quizResponse = await generateText('Student: Give me a short quiz.');
        expect(quizResponse.toLowerCase()).toMatch(/quiz|question|option/);
        // Turn 4: Student verbally answers: Option A
        const evalResponse = await generateText('Student: Option A: for loop');
        expect(evalResponse.toLowerCase()).toMatch(/correct|spot on|option a|for[`\s]+loop|loop/);
    });
    it('generates a valid structured roadmap chunk matching roadmaps.ts prompt format', { timeout: 45_000 }, async () => {
        const count = 3;
        const roadmapSchema = z.object({
            title: z.string().trim().min(1),
            days: z.array(roadmapDaySchema).length(count),
        });
        const roadmapPrompt = `Create a practical, beginner-friendly learning roadmap in English for "Learn Python".
Student level: beginner. Daily time: 30 minutes.
Generate exactly 3 days, covering only roadmap days 1 through 3.
Return JSON with "title" and a "days" array. Each day needs dayNumber (the actual day number in this overall plan), topic, objectives (2-4), concepts (2-5), a concise detailed explanation, a practicalExample, a practiceTask, and estimatedMinutes.
Keep each day achievable within the daily time. Progress concepts in a sensible order. Do not include markdown fences.`;
        const roadmap = await generateJson(roadmapPrompt, roadmapSchema.parse);
        expect(roadmap.days).toHaveLength(3);
        expect(roadmap.days[0].dayNumber).toBe(1);
        expect(roadmap.days[2].dayNumber).toBe(3);
    });
    it('generates a valid structured lesson', { timeout: 45_000 }, async () => {
        const lesson = await generateJson('Create one clear, student-friendly beginner-level lesson about "CSS Grid". Return JSON with schema: {"explanation": string, "concepts": string[], "example": string, "exercises": string[], "resources": [{"title": string, "url": string}]}.', lessonContentSchema.parse);
        expect(lesson.concepts.length).toBeGreaterThanOrEqual(1);
        expect(lesson.resources.length).toBeGreaterThanOrEqual(1);
    });
    it('generates a valid structured quiz', { timeout: 45_000 }, async () => {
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
