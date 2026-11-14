import { describe, expect, it } from 'vitest';
import { chatSchema } from '../validators/schemas.js';
describe('chat request validation', () => {
    it('accepts a new conversation when the client sends a null conversation ID', () => {
        expect(chatSchema.safeParse({ conversationId: null, message: 'Help me understand fractions.' }).success).toBe(true);
    });
});
