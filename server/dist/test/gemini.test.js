import { describe, expect, it } from 'vitest';
import { generateText } from '../services/gemini.js';
describe('Gemini service configuration', () => {
    it.skipIf(Boolean(process.env.GEMINI_API_KEY))('reports missing configuration as service unavailable', async () => {
        await expect(generateText('Explain photosynthesis.')).rejects.toMatchObject({
            statusCode: 503,
            message: expect.stringContaining('GEMINI_API_KEY'),
        });
    });
});
