import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';
describe('NOVA API foundation', () => {
    it('reports a healthy API without exposing configuration', async () => {
        const response = await request(app).get('/api/health');
        expect(response.status).toBe(200);
        expect(response.body).toEqual({ success: true, data: { status: 'ok' } });
    });
    it('requires a valid Supabase access token for student data', async () => {
        const response = await request(app).get('/api/roadmaps');
        expect(response.status).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.error.message).toMatch(/access token/i);
    });
    it('rejects malformed JSON with a client error', async () => {
        const response = await request(app)
            .post('/api/auth/verify')
            .set('Content-Type', 'application/json')
            .send('{');
        expect(response.status).toBe(400);
        expect(response.body.error.message).toMatch(/valid JSON/i);
    });
});
