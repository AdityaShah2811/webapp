const request = require('supertest');
const app = require('../server');

describe('Application Health and Routing', () => {
  describe('GET /healthz - Health Check Endpoint', () => {
    it('should return application health status', async () => {
      const response = await request(app)
        .get('/healthz')
        .expect(200);

      expect(response.body).toEqual({ status: 'OK' });
    });
  });

  describe('Error Handling', () => {
    it('should return 404 for undefined endpoints', async () => {
      const response = await request(app)
        .get('/non-existent-endpoint')
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBe('Endpoint not found');
    });

    it('should handle malformed JSON requests', async () => {
      await request(app)
        .post('/v1/user')
        .set('Content-Type', 'application/json')
        .send('{"invalid": json}')
        .expect(400);
    });
  });
});