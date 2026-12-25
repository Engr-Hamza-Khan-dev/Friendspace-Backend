import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';

describe('Health, 404, and Auth Middleware', () => {
  it('GET /api/v1/health returns 200 with standard API response format', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data).toHaveProperty('database');
  });

  it('returns 404 for unknown routes', async () => {
    const res = await request(app).get('/api/v1/nonexistent-route');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('Route not found');
  });

  it('rejects protected GraphQL queries without Bearer token', async () => {
    const res = await request(app)
      .post('/graphql')
      .send({ query: '{ me }' });
    expect(res.status).toBe(401);
    expect(res.body.errors?.[0]?.message).toContain('Authentication required');
  });
});
