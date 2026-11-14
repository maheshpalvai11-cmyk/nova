import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { quizQuestionSchema, quizRequestSchema } from '../validators/schemas.js';
describe('Quiz generation schema validation', () => {
    it('validates request schema correctly', () => {
        const input = quizRequestSchema.parse({
            topic: 'React Hooks and State Management',
            difficulty: 'intermediate',
            questionCount: 5,
        });
        expect(input.topic).toBe('React Hooks and State Management');
        expect(input.questionCount).toBe(5);
    });
    it('builds dynamic question count schema without throwing Zod overwrite error', () => {
        const questionCount = 3;
        const outputSchema = z.object({
            title: z.string().trim().min(1).max(160),
            questions: z.array(quizQuestionSchema).length(questionCount),
        }).superRefine((quiz, context) => {
            quiz.questions.forEach((question, index) => {
                if (new Set(question.options).size !== question.options.length) {
                    context.addIssue({
                        code: 'custom',
                        path: ['questions', index, 'options'],
                        message: 'Quiz options must be distinct.',
                    });
                }
                if (!question.options.includes(question.correctAnswer)) {
                    context.addIssue({
                        code: 'custom',
                        path: ['questions', index, 'correctAnswer'],
                        message: 'A correct answer must match one of the question options.',
                    });
                }
            });
        });
        const validData = {
            title: 'React State Mastery',
            questions: [
                {
                    question: 'What does useState return?',
                    options: ['A tuple of value and setter', 'A single value', 'A promise', 'An object with state'],
                    correctAnswer: 'A tuple of value and setter',
                    explanation: 'useState returns an array containing the current state and an updater function.',
                },
                {
                    question: 'When does useEffect run by default?',
                    options: ['After every render', 'Only on mount', 'Only on unmount', 'Before render'],
                    correctAnswer: 'After every render',
                    explanation: 'Without dependency array, it executes after every render cycle.',
                },
                {
                    question: 'What is the purpose of useCallback?',
                    options: ['Memoize function instances', 'Memoize computed values', 'Handle HTTP calls', 'Create refs'],
                    correctAnswer: 'Memoize function instances',
                    explanation: 'useCallback preserves function reference across re-renders.',
                },
            ],
        };
        const parsed = outputSchema.parse(validData);
        expect(parsed.title).toBe('React State Mastery');
        expect(parsed.questions).toHaveLength(3);
    });
});
