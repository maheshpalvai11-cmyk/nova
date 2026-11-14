import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../utils/async-handler.js';
import { HttpError } from '../utils/http-error.js';
import { parseInput, unwrapDatabaseResult } from '../utils/validation.js';
import { communityPostSchema, customGroupSchema } from '../validators/schemas.js';
export const skillxRouter = Router();
skillxRouter.get('/', asyncHandler(async (_request, response) => {
    const client = response.locals.supabase;
    const userId = response.locals.userId;
    const [profilesResult, groupsResult, postsResult] = await Promise.all([
        client.from('public_profiles')
            .select('user_id, display_name, bio, avatar_url')
            .eq('is_discoverable', true)
            .neq('user_id', userId)
            .limit(40),
        client.from('study_groups')
            .select('id, name, description, topic, owner_id, created_at')
            .order('created_at', { ascending: false })
            .limit(30),
        client.from('community_posts')
            .select('id, user_id, content, created_at')
            .is('group_id', null)
            .order('created_at', { ascending: false })
            .limit(30),
    ]);
    const profiles = unwrapDatabaseResult(profilesResult);
    const groups = unwrapDatabaseResult(groupsResult);
    const posts = unwrapDatabaseResult(postsResult);
    const profileIds = profiles.map((profile) => String(profile.user_id));
    const groupIds = groups.map((group) => String(group.id));
    const postIds = posts.map((post) => String(post.id));
    const [skillsResult, membershipsResult, countsResult, publicProfilesResult, likesResult, commentsResult] = await Promise.all([
        profileIds.length
            ? client.from('user_skills').select('user_id, skill_type, skills(name)').in('user_id', profileIds)
            : Promise.resolve({ data: [], error: null }),
        client.from('group_members').select('group_id, status').eq('user_id', userId),
        groupIds.length
            ? client.rpc('public_group_member_counts', { p_group_ids: groupIds })
            : Promise.resolve({ data: [], error: null }),
        posts.length
            ? client.from('public_profiles').select('user_id, display_name').in('user_id', posts.map((post) => String(post.user_id)))
            : Promise.resolve({ data: [], error: null }),
        postIds.length
            ? client.from('post_likes').select('post_id, user_id').in('post_id', postIds)
            : Promise.resolve({ data: [], error: null }),
        postIds.length
            ? client.from('post_comments').select('post_id').in('post_id', postIds)
            : Promise.resolve({ data: [], error: null }),
    ]);
    const skills = unwrapDatabaseResult(skillsResult);
    const memberships = unwrapDatabaseResult(membershipsResult);
    const memberCountsUnavailable = countsResult.error?.code === 'PGRST202';
    if (memberCountsUnavailable) {
        console.error('SkillX member counts are unavailable because public_group_member_counts is missing; apply the SkillX member-count migration.');
    }
    const memberCounts = memberCountsUnavailable
        ? []
        : unwrapDatabaseResult(countsResult);
    const postAuthors = unwrapDatabaseResult(publicProfilesResult);
    const likes = unwrapDatabaseResult(likesResult);
    const comments = unwrapDatabaseResult(commentsResult);
    const memberCountById = new Map(memberCounts.map((item) => [item.group_id, Number(item.member_count)]));
    const membersByGroup = new Map(memberships.map((item) => [item.group_id, item.status]));
    const authorById = new Map(postAuthors.map((item) => [String(item.user_id), String(item.display_name)]));
    response.json({ success: true, data: {
            students: profiles.map((profile) => ({
                userId: profile.user_id,
                displayName: profile.display_name || 'NOVA learner',
                bio: profile.bio,
                avatarUrl: profile.avatar_url,
                skills: skills
                    .filter((skill) => skill.user_id === profile.user_id)
                    .map((skill) => ({
                    name: skill.skills?.name ?? 'Skill',
                    type: skill.skill_type,
                })),
            })),
            memberCountsAvailable: !memberCountsUnavailable,
            groups: groups.map((group) => ({
                id: group.id,
                name: group.name,
                description: group.description,
                topic: group.topic,
                memberCount: memberCountById.get(String(group.id)) ?? 0,
                isMember: membersByGroup.get(String(group.id)) === 'active',
            })),
            posts: posts.map((post) => ({
                id: post.id,
                content: post.content,
                displayName: authorById.get(String(post.user_id)) ?? 'NOVA learner',
                createdAt: post.created_at,
                likeCount: likes.filter((like) => like.post_id === post.id).length,
                commentCount: comments.filter((comment) => comment.post_id === post.id).length,
                likedByMe: likes.some((like) => like.post_id === post.id && like.user_id === userId),
            })),
        } });
}));
skillxRouter.get('/students', asyncHandler(async (_request, response) => {
    const result = await response.locals.supabase.from('public_profiles')
        .select('user_id, display_name, bio, avatar_url')
        .eq('is_discoverable', true)
        .neq('user_id', response.locals.userId)
        .limit(100);
    response.json({ success: true, data: unwrapDatabaseResult(result) });
}));
skillxRouter.get('/skills', asyncHandler(async (_request, response) => {
    const result = await response.locals.supabase.from('user_skills')
        .select('skill_type, level, skills(name)')
        .eq('user_id', response.locals.userId);
    const skills = unwrapDatabaseResult(result);
    response.json({ success: true, data: skills.map((skill) => ({
            name: skill.skills.name,
            type: skill.skill_type,
            level: skill.level,
        })) });
}));
skillxRouter.put('/skills', asyncHandler(async (request, response) => {
    const input = parseInput(z.object({
        offered: z.array(z.string().trim().min(1).max(80)).max(20),
        wanted: z.array(z.string().trim().min(1).max(80)).max(20),
        learning: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
    }), request.body);
    const client = response.locals.supabase;
    const uniqueNames = [...new Set([...input.offered, ...input.wanted, ...input.learning].map((name) => name.trim()))];
    if (uniqueNames.length) {
        const addResult = await client.from('skills').upsert(uniqueNames.map((name) => ({ name, category: 'general' })), { onConflict: 'name', ignoreDuplicates: true });
        if (addResult.error) {
            console.error('Skill catalog update failed:', addResult.error.message);
            throw new HttpError(500, 'Your skills could not be saved.');
        }
    }
    const skillsResult = uniqueNames.length
        ? await client.from('skills').select('id, name').in('name', uniqueNames)
        : { data: [], error: null };
    const skills = unwrapDatabaseResult(skillsResult);
    const idByName = new Map(skills.map((skill) => [skill.name.toLowerCase(), skill.id]));
    const deleteResult = await client.from('user_skills').delete().eq('user_id', response.locals.userId);
    if (deleteResult.error) {
        console.error('Existing student skills could not be replaced:', deleteResult.error.message);
        throw new HttpError(500, 'Your skills could not be saved.');
    }
    const records = [
        ...input.offered.map((name) => ({ user_id: response.locals.userId, skill_id: idByName.get(name.toLowerCase()), skill_type: 'offered', level: 'advanced' })),
        ...input.wanted.map((name) => ({ user_id: response.locals.userId, skill_id: idByName.get(name.toLowerCase()), skill_type: 'wanted', level: 'beginner' })),
        ...input.learning.map((name) => ({ user_id: response.locals.userId, skill_id: idByName.get(name.toLowerCase()), skill_type: 'learning', level: 'beginner' })),
    ];
    if (records.some((record) => !record.skill_id)) {
        throw new HttpError(500, 'A selected skill could not be matched.');
    }
    if (records.length) {
        const insertResult = await client.from('user_skills').insert(records);
        if (insertResult.error) {
            console.error('Student skills could not be saved:', insertResult.error.message);
            throw new HttpError(500, 'Your skills could not be saved.');
        }
    }
    response.json({ success: true, data: { updated: records.length } });
}));
skillxRouter.get('/groups', asyncHandler(async (_request, response) => {
    const result = await response.locals.supabase.from('study_groups')
        .select('id, name, description, topic, owner_id, visibility, created_at')
        .order('created_at', { ascending: false });
    response.json({ success: true, data: unwrapDatabaseResult(result) });
}));
skillxRouter.post('/connections', asyncHandler(async (request, response) => {
    const { addresseeId } = parseInput(z.object({ addresseeId: z.string().uuid() }), request.body);
    const userId = response.locals.userId;
    if (addresseeId === userId)
        throw new HttpError(400, 'You cannot connect with yourself.');
    const client = response.locals.supabase;
    const profileResult = await client.from('public_profiles')
        .select('user_id')
        .eq('user_id', addresseeId)
        .eq('is_discoverable', true)
        .single();
    unwrapDatabaseResult(profileResult);
    const existingResult = await client.from('student_connections')
        .select('id, requester_id, addressee_id, status')
        .or(`and(requester_id.eq.${userId},addressee_id.eq.${addresseeId}),and(requester_id.eq.${addresseeId},addressee_id.eq.${userId})`)
        .maybeSingle();
    if (existingResult.error) {
        console.error('Connection lookup failed:', existingResult.error.message);
        throw new HttpError(500, 'The connection could not be checked.');
    }
    if (existingResult.data) {
        const connection = existingResult.data;
        if (connection.status === 'accepted') {
            response.json({ success: true, data: connection });
            return;
        }
        if (connection.status === 'pending' && connection.addressee_id === userId) {
            const accepted = await client.from('student_connections')
                .update({ status: 'accepted', updated_at: new Date().toISOString() })
                .eq('id', connection.id)
                .select('*')
                .single();
            response.json({ success: true, data: unwrapDatabaseResult(accepted) });
            return;
        }
        response.status(200).json({
            success: true,
            data: connection,
            message: 'A connection request is already waiting for a response.',
        });
        return;
    }
    const result = await client.from('student_connections')
        .insert({ requester_id: userId, addressee_id: addresseeId })
        .select('id, requester_id, addressee_id, status, created_at')
        .single();
    response.status(201).json({ success: true, data: unwrapDatabaseResult(result) });
}));
skillxRouter.get('/connections', asyncHandler(async (_request, response) => {
    const client = response.locals.supabase;
    const userId = response.locals.userId;
    const connectionsResult = await client.from('student_connections')
        .select('id, requester_id, addressee_id, status, created_at')
        .order('created_at', { ascending: false });
    const connections = unwrapDatabaseResult(connectionsResult);
    const otherIds = connections.map((connection) => String(connection.requester_id === userId ? connection.addressee_id : connection.requester_id));
    const [profilesResult, reviewsResult] = await Promise.all([
        otherIds.length
            ? client.from('public_profiles').select('user_id, display_name').in('user_id', otherIds)
            : Promise.resolve({ data: [], error: null }),
        client.from('skill_exchange_reviews').select('connection_id, reviewer_id'),
    ]);
    const profiles = unwrapDatabaseResult(profilesResult);
    const reviews = unwrapDatabaseResult(reviewsResult);
    const profileNames = new Map(profiles.map((profile) => [String(profile.user_id), String(profile.display_name)]));
    const reviewedConnections = new Set(reviews.filter((review) => review.reviewer_id === userId).map((review) => String(review.connection_id)));
    response.json({ success: true, data: connections.map((connection) => {
            const otherId = String(connection.requester_id === userId ? connection.addressee_id : connection.requester_id);
            return {
                id: connection.id,
                otherId,
                otherName: profileNames.get(otherId) ?? 'NOVA learner',
                status: connection.status,
                direction: connection.addressee_id === userId ? 'incoming' : 'outgoing',
                canReview: connection.status === 'accepted' && !reviewedConnections.has(String(connection.id)),
                createdAt: connection.created_at,
            };
        }) });
}));
skillxRouter.put('/connections/:connectionId/accept', asyncHandler(async (request, response) => {
    const result = await response.locals.supabase.from('student_connections')
        .update({ status: 'accepted', updated_at: new Date().toISOString() })
        .eq('id', request.params.connectionId)
        .eq('addressee_id', response.locals.userId)
        .eq('status', 'pending')
        .select('id, status')
        .single();
    response.json({ success: true, data: unwrapDatabaseResult(result) });
}));
skillxRouter.put('/connections/:connectionId/decline', asyncHandler(async (request, response) => {
    const result = await response.locals.supabase.from('student_connections')
        .update({ status: 'declined', updated_at: new Date().toISOString() })
        .eq('id', request.params.connectionId)
        .eq('addressee_id', response.locals.userId)
        .eq('status', 'pending')
        .select('id, status')
        .single();
    response.json({ success: true, data: unwrapDatabaseResult(result) });
}));
skillxRouter.post('/groups', asyncHandler(async (request, response) => {
    const input = parseInput(customGroupSchema, request.body);
    const userId = response.locals.userId;
    const client = response.locals.supabase;
    const groupResult = await client.from('study_groups')
        .insert({ owner_id: userId, name: input.name, description: input.description, topic: input.topic, visibility: 'public' })
        .select('id, name, description, topic')
        .single();
    const group = unwrapDatabaseResult(groupResult);
    const memberResult = await client.from('group_members')
        .insert({ group_id: group.id, user_id: userId, role: 'owner', status: 'active' })
        .select('group_id')
        .single();
    if (memberResult.error) {
        console.error('Study group owner membership failed:', memberResult.error.message);
        await client.from('study_groups').delete().eq('id', group.id);
        throw new HttpError(500, 'The study group could not be initialized.');
    }
    response.status(201).json({ success: true, data: group });
}));
skillxRouter.post('/groups/:groupId/join', asyncHandler(async (request, response) => {
    const client = response.locals.supabase;
    const groupResult = await client.from('study_groups').select('id, visibility').eq('id', request.params.groupId).single();
    const group = unwrapDatabaseResult(groupResult);
    if (group.visibility !== 'public')
        throw new HttpError(403, 'This group is private.');
    const existingResult = await client.from('group_members')
        .select('status')
        .eq('group_id', request.params.groupId)
        .eq('user_id', response.locals.userId)
        .maybeSingle();
    if (existingResult.error) {
        console.error('Group membership lookup failed:', existingResult.error.message);
        throw new HttpError(500, 'Group membership could not be checked.');
    }
    if (existingResult.data) {
        if (existingResult.data.status === 'active') {
            response.json({ success: true, data: { groupId: group.id, joined: true } });
            return;
        }
        const activated = await client.from('group_members')
            .update({ status: 'active' })
            .eq('group_id', group.id)
            .eq('user_id', response.locals.userId)
            .select('group_id, status')
            .single();
        response.json({ success: true, data: { groupId: group.id, joined: true, status: unwrapDatabaseResult(activated).status } });
        return;
    }
    const result = await client.from('group_members')
        .insert({ group_id: group.id, user_id: response.locals.userId, role: 'member', status: 'active' })
        .select('group_id, status')
        .single();
    response.status(201).json({ success: true, data: unwrapDatabaseResult(result) });
}));
skillxRouter.post('/groups/:groupId/invitations', asyncHandler(async (request, response) => {
    const { userId } = parseInput(z.object({ userId: z.string().uuid() }), request.body);
    const profileResult = await response.locals.supabase.from('public_profiles')
        .select('user_id')
        .eq('user_id', userId)
        .eq('is_discoverable', true)
        .single();
    unwrapDatabaseResult(profileResult);
    const result = await response.locals.supabase.from('group_members')
        .insert({ group_id: request.params.groupId, user_id: userId, role: 'member', status: 'pending' })
        .select('group_id, user_id, status')
        .single();
    response.status(201).json({ success: true, data: unwrapDatabaseResult(result) });
}));
skillxRouter.put('/groups/:groupId/invitations/accept', asyncHandler(async (request, response) => {
    const result = await response.locals.supabase.from('group_members')
        .update({ status: 'active' })
        .eq('group_id', request.params.groupId)
        .eq('user_id', response.locals.userId)
        .eq('status', 'pending')
        .select('group_id, status')
        .single();
    response.json({ success: true, data: unwrapDatabaseResult(result) });
}));
skillxRouter.delete('/groups/:groupId/invitations', asyncHandler(async (request, response) => {
    const result = await response.locals.supabase.from('group_members')
        .delete()
        .eq('group_id', request.params.groupId)
        .eq('user_id', response.locals.userId)
        .eq('status', 'pending')
        .select('group_id');
    if (result.error) {
        console.error('Group invitation dismissal failed:', result.error.message);
        throw new HttpError(500, 'The invitation could not be dismissed.');
    }
    if (!result.data.length)
        throw new HttpError(404, 'The invitation was not found.');
    response.json({ success: true, data: { groupId: request.params.groupId } });
}));
skillxRouter.get('/reviews', asyncHandler(async (_request, response) => {
    const result = await response.locals.supabase.from('skill_exchange_reviews')
        .select('id, reviewer_id, reviewed_id, connection_id, rating, comment, created_at')
        .order('created_at', { ascending: false });
    response.json({ success: true, data: unwrapDatabaseResult(result) });
}));
skillxRouter.post('/reviews', asyncHandler(async (request, response) => {
    const input = parseInput(z.object({
        reviewedId: z.string().uuid(),
        connectionId: z.string().uuid(),
        rating: z.number().int().min(1).max(5),
        comment: z.string().trim().max(1000).default(''),
    }), request.body);
    const result = await response.locals.supabase.from('skill_exchange_reviews')
        .insert({
        reviewer_id: response.locals.userId,
        reviewed_id: input.reviewedId,
        connection_id: input.connectionId,
        rating: input.rating,
        comment: input.comment,
    })
        .select('id, reviewer_id, reviewed_id, rating, comment, created_at')
        .single();
    response.status(201).json({ success: true, data: unwrapDatabaseResult(result) });
}));
skillxRouter.get('/groups/:groupId/messages', asyncHandler(async (request, response) => {
    const client = response.locals.supabase;
    const result = await client.from('group_messages')
        .select('id, sender_id, content, created_at')
        .eq('group_id', request.params.groupId)
        .order('created_at', { ascending: true })
        .limit(200);
    const messages = unwrapDatabaseResult(result);
    const senderIds = [...new Set(messages.map((message) => String(message.sender_id)))];
    const profilesResult = senderIds.length
        ? await client.from('public_profiles').select('user_id, display_name').in('user_id', senderIds)
        : { data: [], error: null };
    const profiles = unwrapDatabaseResult(profilesResult);
    const names = new Map(profiles.map((profile) => [String(profile.user_id), String(profile.display_name)]));
    response.json({ success: true, data: messages.map((message) => ({
            id: message.id,
            senderId: message.sender_id,
            senderName: names.get(String(message.sender_id)) ?? 'NOVA learner',
            content: message.content,
            createdAt: message.created_at,
        })) });
}));
skillxRouter.post('/groups/:groupId/messages', asyncHandler(async (request, response) => {
    const { content } = parseInput(z.object({ content: z.string().trim().min(1).max(10000) }), request.body);
    const result = await response.locals.supabase.from('group_messages')
        .insert({ group_id: request.params.groupId, sender_id: response.locals.userId, content })
        .select('id, sender_id, content, created_at')
        .single();
    response.status(201).json({ success: true, data: unwrapDatabaseResult(result) });
}));
skillxRouter.post('/posts', asyncHandler(async (request, response) => {
    const input = parseInput(communityPostSchema, request.body);
    const result = await response.locals.supabase.from('community_posts')
        .insert({ user_id: response.locals.userId, content: input.content, group_id: input.groupId ?? null })
        .select('id, content, created_at')
        .single();
    response.status(201).json({ success: true, data: unwrapDatabaseResult(result) });
}));
skillxRouter.post('/posts/:postId/like', asyncHandler(async (request, response) => {
    const result = await response.locals.supabase.from('post_likes')
        .upsert({ post_id: request.params.postId, user_id: response.locals.userId }, { onConflict: 'post_id,user_id', ignoreDuplicates: true });
    if (result.error) {
        console.error('Post like failed:', result.error.message);
        throw new HttpError(500, 'The post could not be liked.');
    }
    response.json({ success: true, data: { postId: request.params.postId, liked: true } });
}));
skillxRouter.delete('/posts/:postId/like', asyncHandler(async (request, response) => {
    const result = await response.locals.supabase.from('post_likes')
        .delete()
        .eq('post_id', request.params.postId)
        .eq('user_id', response.locals.userId);
    if (result.error) {
        console.error('Post unlike failed:', result.error.message);
        throw new HttpError(500, 'The post could not be unliked.');
    }
    response.json({ success: true, data: { postId: request.params.postId, liked: false } });
}));
skillxRouter.post('/posts/:postId/comments', asyncHandler(async (request, response) => {
    const { content } = parseInput(z.object({ content: z.string().trim().min(1).max(5000) }), request.body);
    const result = await response.locals.supabase.from('post_comments')
        .insert({ post_id: request.params.postId, user_id: response.locals.userId, content })
        .select('id, post_id, content, created_at')
        .single();
    response.status(201).json({ success: true, data: unwrapDatabaseResult(result) });
}));
skillxRouter.get('/posts/:postId/comments', asyncHandler(async (request, response) => {
    const client = response.locals.supabase;
    const result = await client.from('post_comments')
        .select('id, user_id, content, created_at')
        .eq('post_id', request.params.postId)
        .order('created_at', { ascending: true })
        .limit(200);
    const comments = unwrapDatabaseResult(result);
    const profilesResult = comments.length
        ? await client.from('public_profiles').select('user_id, display_name').in('user_id', comments.map((comment) => String(comment.user_id)))
        : { data: [], error: null };
    const profiles = unwrapDatabaseResult(profilesResult);
    const names = new Map(profiles.map((profile) => [String(profile.user_id), String(profile.display_name)]));
    response.json({ success: true, data: comments.map((comment) => ({
            id: comment.id,
            displayName: names.get(String(comment.user_id)) ?? 'NOVA learner',
            content: comment.content,
            createdAt: comment.created_at,
        })) });
}));
