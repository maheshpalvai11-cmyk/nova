import { Router } from 'express';
import { generateText } from '../services/gemini.js';
import { asyncHandler } from '../utils/async-handler.js';
import { HttpError } from '../utils/http-error.js';
import { parseInput, unwrapDatabaseResult } from '../utils/validation.js';
import { chatSchema } from '../validators/schemas.js';
export const assistantRouter = Router();
assistantRouter.post('/chat', asyncHandler(async (request, response) => {
    const input = parseInput(chatSchema, request.body);
    const client = response.locals.supabase;
    const userId = response.locals.userId;
    let conversationId = input.conversationId;
    let title = input.message.slice(0, 60);
    if (conversationId) {
        const conversationResult = await client.from('ai_conversations')
            .select('id, title')
            .eq('id', conversationId)
            .single();
        const conversation = unwrapDatabaseResult(conversationResult);
        title = String(conversation.title);
        conversationId = String(conversation.id);
    }
    else {
        const conversationResult = await client.from('ai_conversations')
            .insert({ user_id: userId, title })
            .select('id, title')
            .single();
        const conversation = unwrapDatabaseResult(conversationResult);
        conversationId = String(conversation.id);
    }
    const messageResult = await client.from('ai_messages')
        .insert({ conversation_id: conversationId, role: 'user', content: input.message })
        .select('id, role, content, created_at')
        .single();
    const userMessage = unwrapDatabaseResult(messageResult);
    const [historyResult, preferencesResult] = await Promise.all([
        client.from('ai_messages')
            .select('role, content')
            .eq('conversation_id', conversationId)
            .order('created_at', { ascending: false })
            .limit(20),
        client.from('user_preferences')
            .select('current_skill_level, skills_to_learn, interests')
            .eq('user_id', userId)
            .single(),
    ]);
    const history = unwrapDatabaseResult(historyResult).reverse();
    const preferences = unwrapDatabaseResult(preferencesResult);
    const isVoice = Boolean(input.voiceMode);
    const langInstruction = input.language ? `Preferred language: ${input.language}.` : '';
    const voiceGuidelines = isVoice
        ? `The student is communicating using VOICE. Keep explanations conversational, spoken-friendly, articulate, and engaging.
Avoid raw markdown tables or complex symbols that sound unnatural when spoken by Text-To-Speech.
If code is needed, provide a concise snippet on screen and verbally explain the key insight in plain terms.
Support conversational follow-ups seamlessly (such as "explain again", "give me an example", "make it easier", "explain in Telugu", "explain in Hindi", "ask me 5 questions"). ${langInstruction}`
        : `Be accurate and clear, explain ideas step by step when useful, use examples, and ask a helpful follow-up only when appropriate. If asked to debug code, explain the issue and suggest a safe fix. ${langInstruction}`;
    const prompt = `You are NOVA, a conversational voice-first AI learning companion and tutor.
${voiceGuidelines}
Learner context: level ${preferences.current_skill_level}; learning goals ${preferences.skills_to_learn.join(', ') || 'not specified'}; interests ${preferences.interests.join(', ') || 'not specified'}.
Conversation so far:
${history.map((message) => `${message.role === 'assistant' ? 'NOVA' : 'Student'}: ${message.content}`).join('\n')}
NOVA:`;
    const answerText = await generateText(prompt);
    const answerResult = await client.from('ai_messages')
        .insert({ conversation_id: conversationId, role: 'assistant', content: answerText })
        .select('id, role, content, created_at')
        .single();
    const answer = unwrapDatabaseResult(answerResult);
    const updateResult = await client.from('ai_conversations')
        .update({ title, updated_at: new Date().toISOString() })
        .eq('id', conversationId)
        .select('id, title, updated_at')
        .single();
    const conversation = unwrapDatabaseResult(updateResult);
    response.json({ success: true, data: {
            conversation: { id: conversation.id, title: conversation.title, updatedAt: conversation.updated_at },
            userMessage: { id: userMessage.id, role: userMessage.role, content: userMessage.content, createdAt: userMessage.created_at },
            answer: { id: answer.id, role: answer.role, content: answer.content, createdAt: answer.created_at },
        } });
}));
assistantRouter.get('/conversations', asyncHandler(async (_request, response) => {
    const result = await response.locals.supabase.from('ai_conversations')
        .select('id, title, updated_at')
        .order('updated_at', { ascending: false });
    const conversations = unwrapDatabaseResult(result);
    response.json({ success: true, data: conversations.map((item) => ({
            id: item.id,
            title: item.title,
            updatedAt: item.updated_at,
        })) });
}));
assistantRouter.get('/conversations/:conversationId', asyncHandler(async (request, response) => {
    const conversationResult = await response.locals.supabase.from('ai_conversations')
        .select('id')
        .eq('id', request.params.conversationId)
        .single();
    unwrapDatabaseResult(conversationResult);
    const result = await response.locals.supabase.from('ai_messages')
        .select('id, role, content, created_at')
        .eq('conversation_id', request.params.conversationId)
        .order('created_at', { ascending: true })
        .limit(200);
    const messages = unwrapDatabaseResult(result);
    response.json({ success: true, data: messages.map((message) => ({
            id: message.id,
            role: message.role,
            content: message.content,
            createdAt: message.created_at,
        })) });
}));
assistantRouter.delete('/conversations/:conversationId', asyncHandler(async (request, response) => {
    const result = await response.locals.supabase.from('ai_conversations')
        .delete()
        .eq('id', request.params.conversationId)
        .select('id');
    if (result.error) {
        console.error('Conversation deletion failed:', result.error.message);
        throw new HttpError(500, 'The conversation could not be deleted.');
    }
    if (!result.data.length)
        throw new HttpError(404, 'The conversation was not found.');
    response.json({ success: true, data: { id: request.params.conversationId } });
}));
