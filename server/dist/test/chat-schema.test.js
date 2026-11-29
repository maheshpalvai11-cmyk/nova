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
});
