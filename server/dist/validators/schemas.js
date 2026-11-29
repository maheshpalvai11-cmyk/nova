import { z } from 'zod';
export const profileSchema = z.object({
    fullName: z.string().trim().min(1).max(100),
    educationLevel: z.string().trim().max(80).optional().default(''),
    schoolOrCollege: z.string().trim().max(160).optional().default(''),
    academicYear: z.string().trim().max(60).optional().default(''),
});
export const preferencesSchema = z.object({
    interests: z.array(z.string().trim().min(1).max(80)).max(30).optional().default([]),
    skillsToLearn: z.array(z.string().trim().min(1).max(80)).max(30).optional().default([]),
    currentSkillLevel: z.enum(['beginner', 'intermediate', 'advanced']).optional().default('beginner'),
    dailyStudyMinutes: z.number().int().min(5).max(600).optional().default(30),
    learningStyle: z.enum(['mixed', 'reading', 'practical', 'visual']).optional().default('mixed'),
    preferredLanguage: z.string().trim().min(1).max(40).optional().default('English'),
    studyReminderEnabled: z.boolean().optional().default(false),
    studyReminderTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).optional().default('18:00'),
});
export const roadmapRequestSchema = z.object({
    goal: z.string().trim().min(3).max(160),
    currentLevel: z.enum(['beginner', 'intermediate', 'advanced']),
    dailyStudyMinutes: z.number().int().min(5).max(600),
    durationDays: z.number().int().min(1).max(90),
    preferredLanguage: z.string().trim().min(1).max(40).default('English'),
});
export const roadmapDaySchema = z.object({
    dayNumber: z.number().int().positive(),
    topic: z.string().trim().min(1).max(160),
    objectives: z.array(z.string().trim().min(1).max(400)).max(8),
    concepts: z.array(z.string().trim().min(1).max(300)).max(12),
    explanation: z.string().trim().min(1).max(5000),
    practicalExample: z.string().trim().max(3000),
    practiceTask: z.string().trim().max(2000),
    estimatedMinutes: z.number().int().min(5).max(600),
});
export const lessonGenerateSchema = z.object({
    roadmapDayId: z.string().uuid().optional(),
    topic: z.string().trim().min(3).max(160).optional(),
    estimatedMinutes: z.number().int().min(5).max(180).optional(),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional().default('beginner'),
}).refine((value) => Boolean(value.roadmapDayId) !== Boolean(value.topic), {
    message: 'Choose either a roadmap day or a custom topic.',
});
export const lessonContentSchema = z.object({
    explanation: z.string().trim().min(1).max(6000),
    concepts: z.array(z.string().trim().min(1).max(500)).max(12),
    example: z.string().trim().max(4000),
    exercises: z.array(z.string().trim().min(1).max(800)).max(8),
    resources: z.array(z.object({
        title: z.string().trim().min(1).max(160),
        url: z.string().url().max(2000),
    })).max(5),
});
export const chatSchema = z.object({
    conversationId: z.string().uuid().nullish(),
    message: z.string().trim().min(1).max(4000),
    voiceMode: z.boolean().optional().default(false),
    language: z.string().trim().max(40).optional(),
});
export const quizRequestSchema = z.object({
    topic: z.string().trim().min(3).max(160).optional(),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
    questionCount: z.number().int().min(3).max(10),
    roadmapDayId: z.string().uuid().optional(),
}).refine((value) => Boolean(value.topic) || Boolean(value.roadmapDayId), {
    message: 'Provide a topic or choose a roadmap lesson.',
});
export const quizQuestionSchema = z.object({
    question: z.string().trim().min(1).max(1200),
    options: z.array(z.string().trim().min(1).max(500)).length(4),
    correctAnswer: z.string().trim().min(1).max(500),
    explanation: z.string().trim().min(1).max(1500),
});
export const generatedQuizSchema = z.object({
    title: z.string().trim().min(1).max(160),
    questions: z.array(quizQuestionSchema).min(3).max(10),
}).superRefine((quiz, context) => {
    quiz.questions.forEach((question, index) => {
        if (new Set(question.options).size !== question.options.length) {
            context.addIssue({ code: 'custom', path: ['questions', index, 'options'], message: 'Quiz options must be distinct.' });
        }
        if (!question.options.includes(question.correctAnswer)) {
            context.addIssue({ code: 'custom', path: ['questions', index, 'correctAnswer'], message: 'A correct answer must match one of the options.' });
        }
    });
});
export const submitQuizSchema = z.object({
    answers: z.record(z.string().uuid(), z.string().max(500)).refine((answers) => Object.keys(answers).length <= 10, 'Too many quiz answers.'),
});
export const customGroupSchema = z.object({
    name: z.string().trim().min(3).max(100),
    description: z.string().trim().max(500).default(''),
    topic: z.string().trim().min(2).max(120),
});
export const communityPostSchema = z.object({
    content: z.string().trim().min(1).max(5000),
    groupId: z.string().uuid().optional(),
});
export const resourceSchema = z.object({
    title: z.string().trim().min(1).max(180),
    url: z.string().url().max(2000).optional(),
    resourceType: z.enum(['note', 'link', 'video', 'reference']),
    notes: z.string().trim().max(3000).default(''),
});
