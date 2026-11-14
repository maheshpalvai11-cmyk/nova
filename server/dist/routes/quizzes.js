import { Router } from 'express';
import { z } from 'zod';
import { generateJson } from '../services/gemini.js';
import { asyncHandler } from '../utils/async-handler.js';
import { HttpError } from '../utils/http-error.js';
import { parseInput, unwrapDatabaseResult } from '../utils/validation.js';
import { quizQuestionSchema, quizRequestSchema, submitQuizSchema } from '../validators/schemas.js';
export const quizzesRouter = Router();
quizzesRouter.post('/generate', asyncHandler(async (request, response) => {
    const input = parseInput(quizRequestSchema, request.body);
    let topic = input.topic ?? '';
    let roadmapDayId = input.roadmapDayId;
    if (roadmapDayId) {
        const result = await response.locals.supabase.from('roadmap_days')
            .select('id, topic, roadmaps!inner(user_id)')
            .eq('id', roadmapDayId)
            .single();
        const day = unwrapDatabaseResult(result);
        topic = String(day.topic);
    }
    const outputSchema = z.object({
        title: z.string().trim().min(1).max(160),
        questions: z.array(quizQuestionSchema).length(input.questionCount),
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
    const generated = await generateJson(`Create exactly ${input.questionCount} multiple-choice questions about "${topic}" for a ${input.difficulty}-level student.
Return JSON with "title" and a "questions" array. Each question must contain question, exactly four distinct options, correctAnswer (exactly one option string), and a clear student-friendly explanation. Focus on understanding, not trick questions. Do not include markdown fences.`, (value) => outputSchema.parse(value));
    let quizId;
    const createResult = await response.locals.supabase.rpc('create_quiz_with_questions', {
        p_title: generated.title,
        p_topic: topic,
        p_difficulty: input.difficulty,
        p_roadmap_day_id: roadmapDayId ?? null,
        p_questions: generated.questions,
    });
    if (!createResult.error && createResult.data) {
        quizId = createResult.data;
    }
    else {
        // Robust fallback: direct table insert
        const quizInsert = await response.locals.supabase.from('quizzes').insert({
            user_id: response.locals.userId,
            roadmap_day_id: roadmapDayId ?? null,
            title: generated.title,
            topic,
            difficulty: input.difficulty,
        }).select('id').single();
        if (quizInsert.error || !quizInsert.data) {
            console.error('Quiz creation failed:', createResult.error?.message ?? quizInsert.error?.message);
            throw new HttpError(500, 'The database request could not be completed.');
        }
        quizId = quizInsert.data.id;
        for (let index = 0; index < generated.questions.length; index++) {
            const q = generated.questions[index];
            const qInsert = await response.locals.supabase.from('quiz_questions').insert({
                quiz_id: quizId,
                question_number: index + 1,
                question: q.question,
                options: q.options,
            }).select('id').single();
            if (qInsert.data) {
                await response.locals.supabase.from('quiz_question_answers').insert({
                    question_id: qInsert.data.id,
                    correct_answer: q.correctAnswer,
                    explanation: q.explanation ?? '',
                });
            }
        }
    }
    const quizResult = await response.locals.supabase.from('quizzes')
        .select('id, title, topic, difficulty, created_at, quiz_questions(id, question_number, question, options)')
        .eq('id', quizId)
        .single();
    const quiz = unwrapDatabaseResult(quizResult);
    response.status(201).json({ success: true, data: mapQuiz(quiz) });
}));
function mapQuiz(row) {
    const questions = row.quiz_questions ?? [];
    return {
        id: row.id,
        title: row.title,
        topic: row.topic,
        difficulty: row.difficulty,
        createdAt: row.created_at,
        questions: questions
            .sort((a, b) => Number(a.question_number) - Number(b.question_number))
            .map((question) => ({
            id: question.id,
            questionNumber: question.question_number,
            question: question.question,
            options: question.options,
        })),
    };
}
quizzesRouter.get('/history', asyncHandler(async (_request, response) => {
    const result = await response.locals.supabase.from('quiz_attempts')
        .select('id, score, total_questions, completed_at, quizzes(id, title, topic, difficulty)')
        .order('completed_at', { ascending: false });
    const attempts = unwrapDatabaseResult(result);
    response.json({ success: true, data: attempts.map((attempt) => ({
            id: attempt.id,
            score: attempt.score,
            totalQuestions: attempt.total_questions,
            completedAt: attempt.completed_at,
            quiz: attempt.quizzes,
        })) });
}));
quizzesRouter.get('/', asyncHandler(async (_request, response) => {
    const result = await response.locals.supabase.from('quizzes')
        .select('id, title, topic, difficulty, created_at, quiz_questions(id, question_number, question, options)')
        .order('created_at', { ascending: false });
    const quizzes = unwrapDatabaseResult(result);
    response.json({ success: true, data: quizzes.map(mapQuiz) });
}));
quizzesRouter.get('/:quizId', asyncHandler(async (request, response) => {
    const result = await response.locals.supabase.from('quizzes')
        .select('id, title, topic, difficulty, created_at, quiz_questions(id, question_number, question, options)')
        .eq('id', request.params.quizId)
        .single();
    response.json({ success: true, data: mapQuiz(unwrapDatabaseResult(result)) });
}));
quizzesRouter.post('/:quizId/submit', asyncHandler(async (request, response) => {
    const { answers } = parseInput(submitQuizSchema, request.body);
    const quizResult = await response.locals.supabase.from('quizzes')
        .select('id, quiz_questions(id)')
        .eq('id', request.params.quizId)
        .single();
    const quiz = unwrapDatabaseResult(quizResult);
    const questionIds = new Set(quiz.quiz_questions.map((question) => question.id));
    if (Object.keys(answers).some((questionId) => !questionIds.has(questionId))) {
        throw new HttpError(400, 'One or more answers do not belong to this quiz.');
    }
    const result = await response.locals.supabase.rpc('grade_quiz', {
        p_quiz_id: quiz.id,
        p_answers: answers,
    });
    response.json({ success: true, data: unwrapDatabaseResult(result) });
}));
