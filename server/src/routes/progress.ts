import { Router } from 'express';
import { asyncHandler } from '../utils/async-handler.js';
import { unwrapDatabaseResult } from '../utils/validation.js';

export const progressRouter = Router();

function asDateKey(value: string): string {
  return new Date(value).toISOString().slice(0, 10);
}

progressRouter.get('/overview', asyncHandler(async (_request, response) => {
  const client = response.locals.supabase;
  const userId = response.locals.userId as string;
  const [roadmapsResult, progressResult, attemptsResult, preferencesResult, lessonsResult] = await Promise.all([
    client.from('roadmaps').select('id, goal, status, created_at'),
    client.from('lesson_progress').select('completed_at, minutes_spent').not('completed_at', 'is', null),
    client.from('quiz_attempts').select('score, total_questions, completed_at'),
    client.from('user_preferences').select('skills_to_learn').eq('user_id', userId).single(),
    client.from('daily_lessons').select('id, title, created_at, lesson_progress(completed_at)').order('created_at', { ascending: false }),
  ]);
  const roadmaps = unwrapDatabaseResult(roadmapsResult) as Array<Record<string, unknown>>;
  const progress = unwrapDatabaseResult(progressResult) as Array<{ completed_at: string; minutes_spent: number }>;
  const attempts = unwrapDatabaseResult(attemptsResult) as Array<{ score: number; total_questions: number; completed_at: string }>;
  const preferences = unwrapDatabaseResult(preferencesResult) as { skills_to_learn: string[] };
  const lessons = unwrapDatabaseResult(lessonsResult) as Array<Record<string, unknown>>;

  const activityDates = new Set<string>();
  const activity: Array<{ id: string; title: string; kind: string; createdAt: string }> = [];
  let studyMinutes = 0;
  for (const item of progress) {
    if (!item.completed_at) continue;
    studyMinutes += item.minutes_spent;
    activityDates.add(asDateKey(item.completed_at));
  }
  for (const attempt of attempts) {
    activityDates.add(asDateKey(attempt.completed_at));
    activity.push({
      id: `quiz-${attempt.completed_at}`,
      title: 'Quiz practice completed',
      kind: `${attempt.score} of ${attempt.total_questions} correct`,
      createdAt: attempt.completed_at,
    });
  }
  for (const lesson of lessons) {
    const lessonProgress = (lesson.lesson_progress as Array<{ completed_at: string | null }>)[0];
    if (!lessonProgress?.completed_at) continue;
    activity.push({
      id: `lesson-${String(lesson.id)}`,
      title: String(lesson.title),
      kind: 'Lesson completed',
      createdAt: lessonProgress.completed_at,
    });
  }
  activity.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  const now = new Date();
  const todayKey = asDateKey(now.toISOString());
  const yesterday = new Date(now);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  let cursor = activityDates.has(todayKey) ? now : yesterday;
  let streak = 0;
  while (activityDates.has(asDateKey(cursor.toISOString()))) {
    streak += 1;
    cursor = new Date(cursor);
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  const weeklyActivity = Array.from({ length: 7 }, (_unused, index) => {
    const date = new Date(now);
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() - (6 - index));
    return { day: date.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }), date: asDateKey(date.toISOString()), minutes: 0 };
  });
  for (const item of progress) {
    const day = weeklyActivity.find((entry) => entry.date === asDateKey(item.completed_at));
    if (day) day.minutes += item.minutes_spent;
  }

  const averageScore = attempts.length
    ? Math.round(attempts.reduce((sum, attempt) => sum + attempt.score / attempt.total_questions, 0) / attempts.length * 100)
    : 0;
  response.json({ success: true, data: {
    completedLessons: progress.length,
    activeRoadmaps: roadmaps.filter((roadmap) => roadmap.status === 'active').length,
    totalRoadmaps: roadmaps.length,
    quizzesTaken: attempts.length,
    averageScore,
    studyMinutes,
    streak,
    skills: preferences.skills_to_learn,
    recentActivity: activity.slice(0, 10),
    weeklyActivity: weeklyActivity.map(({ day, minutes }) => ({ day, minutes })),
  } });
}));

progressRouter.get('/activity', asyncHandler(async (_request, response) => {
  const result = await response.locals.supabase.from('lesson_progress')
    .select('id, completed_at, minutes_spent, daily_lessons(title)')
    .not('completed_at', 'is', null)
    .order('completed_at', { ascending: false })
    .limit(50);
  const rows = unwrapDatabaseResult(result) as Array<Record<string, unknown>>;
  response.json({ success: true, data: rows.map((row) => ({
    id: row.id,
    title: (row.daily_lessons as Record<string, unknown>).title,
    kind: `${row.minutes_spent} minutes studied`,
    createdAt: row.completed_at,
  })) });
}));
