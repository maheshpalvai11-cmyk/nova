import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../utils/async-handler.js';
import { parseInput, unwrapDatabaseResult } from '../utils/validation.js';
import { preferencesSchema, profileSchema } from '../validators/schemas.js';
export const profileRouter = Router();
profileRouter.get('/profile', asyncHandler(async (_request, response) => {
    const client = response.locals.supabase;
    const userId = response.locals.userId;
    const [profileResult, preferencesResult] = await Promise.all([
        client.from('profiles').select('*').eq('user_id', userId).single(),
        client.from('user_preferences').select('*').eq('user_id', userId).single(),
    ]);
    const profile = unwrapDatabaseResult(profileResult);
    const preferences = unwrapDatabaseResult(preferencesResult);
    const publicProfileResult = await client.from('public_profiles')
        .select('bio, avatar_url, is_discoverable')
        .eq('user_id', userId)
        .single();
    const publicProfile = unwrapDatabaseResult(publicProfileResult);
    response.json({ success: true, data: {
            profile: {
                fullName: profile.full_name,
                educationLevel: profile.education_level ?? '',
                schoolOrCollege: profile.school_or_college ?? '',
                academicYear: profile.academic_year ?? '',
            },
            publicProfile: {
                bio: publicProfile.bio,
                avatarUrl: publicProfile.avatar_url,
                isDiscoverable: publicProfile.is_discoverable,
            },
            preferences: {
                interests: preferences.interests,
                skillsToLearn: preferences.skills_to_learn,
                currentSkillLevel: preferences.current_skill_level,
                dailyStudyMinutes: preferences.daily_study_minutes,
                learningStyle: preferences.learning_style,
                preferredLanguage: preferences.preferred_language,
                studyReminderEnabled: preferences.study_reminder_enabled,
                studyReminderTime: String(preferences.study_reminder_time).slice(0, 5),
            },
        } });
}));
profileRouter.put('/profile/public', asyncHandler(async (request, response) => {
    const input = parseInput(z.object({
        bio: z.string().trim().max(500).default(''),
        isDiscoverable: z.boolean(),
    }), request.body);
    const result = await response.locals.supabase.from('public_profiles')
        .update({ bio: input.bio, is_discoverable: input.isDiscoverable })
        .eq('user_id', response.locals.userId)
        .select('bio, is_discoverable')
        .single();
    const publicProfile = unwrapDatabaseResult(result);
    response.json({ success: true, data: {
            bio: publicProfile.bio,
            isDiscoverable: publicProfile.is_discoverable,
        } });
}));
profileRouter.put('/profile', asyncHandler(async (request, response) => {
    const input = parseInput(profileSchema, request.body);
    const result = await response.locals.supabase.from('profiles')
        .update({
        full_name: input.fullName,
        education_level: input.educationLevel || null,
        school_or_college: input.schoolOrCollege || null,
        academic_year: input.academicYear || null,
    })
        .eq('user_id', response.locals.userId)
        .select('user_id, full_name, education_level, school_or_college, academic_year')
        .single();
    const profile = unwrapDatabaseResult(result);
    response.json({ success: true, data: {
            fullName: profile.full_name,
            educationLevel: profile.education_level ?? '',
            schoolOrCollege: profile.school_or_college ?? '',
            academicYear: profile.academic_year ?? '',
        } });
}));
profileRouter.get('/preferences', asyncHandler(async (_request, response) => {
    const result = await response.locals.supabase.from('user_preferences')
        .select('*')
        .eq('user_id', response.locals.userId)
        .single();
    const preferences = unwrapDatabaseResult(result);
    response.json({ success: true, data: {
            interests: preferences.interests,
            skillsToLearn: preferences.skills_to_learn,
            currentSkillLevel: preferences.current_skill_level,
            dailyStudyMinutes: preferences.daily_study_minutes,
            learningStyle: preferences.learning_style,
            preferredLanguage: preferences.preferred_language,
            studyReminderEnabled: preferences.study_reminder_enabled,
            studyReminderTime: String(preferences.study_reminder_time).slice(0, 5),
        } });
}));
profileRouter.put('/preferences', asyncHandler(async (request, response) => {
    const input = parseInput(preferencesSchema, request.body);
    const result = await response.locals.supabase.from('user_preferences')
        .update({
        interests: input.interests,
        skills_to_learn: input.skillsToLearn,
        current_skill_level: input.currentSkillLevel,
        daily_study_minutes: input.dailyStudyMinutes,
        learning_style: input.learningStyle,
        preferred_language: input.preferredLanguage,
        study_reminder_enabled: input.studyReminderEnabled,
        study_reminder_time: input.studyReminderTime,
    })
        .eq('user_id', response.locals.userId)
        .select('*')
        .single();
    const preferences = unwrapDatabaseResult(result);
    response.json({ success: true, data: {
            interests: preferences.interests,
            skillsToLearn: preferences.skills_to_learn,
            currentSkillLevel: preferences.current_skill_level,
            dailyStudyMinutes: preferences.daily_study_minutes,
            learningStyle: preferences.learning_style,
            preferredLanguage: preferences.preferred_language,
            studyReminderEnabled: preferences.study_reminder_enabled,
            studyReminderTime: String(preferences.study_reminder_time).slice(0, 5),
        } });
}));
