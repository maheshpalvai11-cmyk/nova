import { describe, expect, it } from 'vitest';
import { chatSchema } from '../validators/schemas.js';
describe('chat request validation', () => {
    it('accepts a new conversation when the client sends a null conversation ID', () => {
        expect(chatSchema.safeParse({ conversationId: null, message: 'Help me understand fractions.' }).success).toBe(true);
    });
    it('validates voice-first parameters including voiceMode and multilingual language tags', () => {
        const result = chatSchema.safeParse({
            conversationId: null,
            message: 'NOVA, explain Python loops in simple English.',
            voiceMode: true,
            language: 'te-IN',
        });
        expect(result.success).toBe(true);
        if (result.success) {
            expect(result.data.voiceMode).toBe(true);
            expect(result.data.language).toBe('te-IN');
        }
    });
    it('validates prompt inputs for voice learning intents', () => {
        const intents = [
            'Create a seven-day full-stack development roadmap',
            'Give me a quiz on HTML',
            'What should I study today?',
            'I didn\'t understand your previous explanation',
            'Explain this topic in Telugu',
        ];
        intents.forEach((message) => {
            const parsed = chatSchema.safeParse({
                message,
                voiceMode: true,
                language: 'en-IN',
            });
            expect(parsed.success).toBe(true);
        });
    });
});
