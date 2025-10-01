const request = require('supertest');
const app = require('../server');
const { sequelize } = require('../config/database');
const User = require('../models/User');

describe('User Management API', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  beforeEach(async () => {
    await User.destroy({ where: {} });
  });

  describe('GET /healthz - Health Check', () => {
    it('should return 200 OK for health check', async () => {
      const response = await request(app)
        .get('/healthz')
        .expect(200);

      expect(response.body).toHaveProperty('status');
      expect(response.body.status).toBe('OK');
    });
  });

  describe('POST /v1/user - User Registration', () => {
    it('should successfully create a new user account', async () => {
      const userData = {
        first_name: 'Aditya',
        last_name: 'Shah',
        email: `shah.aditya+test-${Date.now()}@northeastern.edu`,
        password: 'SecurePass123!'
      };

      const response = await request(app)
        .post('/v1/user')
        .send(userData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.first_name).toBe(userData.first_name);
      expect(response.body.last_name).toBe(userData.last_name);
      expect(response.body.email).toBe(userData.email);
      expect(response.body).not.toHaveProperty('password');
      expect(response.body).toHaveProperty('account_created');
      expect(response.body).toHaveProperty('account_updated');
    });

    it('should reject duplicate email registration', async () => {
      const userData = {
        first_name: 'Aditya',
        last_name: 'Shah',
        email: 'shah.aditya@northeastern.edu',
        password: 'SecurePass123!'
      };

      await request(app).post('/v1/user').send(userData);
      
      const response = await request(app)
        .post('/v1/user')
        .send(userData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('already exists');
    });

    it('should validate email format', async () => {
      const userData = {
        first_name: 'Aditya',
        last_name: 'Shah',
        email: 'invalid-email-format',
        password: 'SecurePass123!'
      };

      const response = await request(app)
        .post('/v1/user')
        .send(userData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });

    it('should enforce password requirements', async () => {
      const userData = {
        first_name: 'Aditya',
        last_name: 'Shah',
        email: 'shah.aditya@northeastern.edu',
        password: '123'
      };

      const response = await request(app)
        .post('/v1/user')
        .send(userData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });

    it('should ignore read-only fields in request', async () => {
      const userData = {
        first_name: 'Aditya',
        last_name: 'Shah',
        email: 'shah.aditya@northeastern.edu',
        password: 'SecurePass123!',
        account_created: '2020-01-01T00:00:00.000Z',
        account_updated: '2020-01-01T00:00:00.000Z',
        id: 'custom-id'
      };

      const response = await request(app)
        .post('/v1/user')
        .send(userData)
        .expect(201);

      expect(response.body.account_created).not.toBe(userData.account_created);
      expect(response.body.id).not.toBe(userData.id);
    });

    it('should encrypt password using BCrypt with salt', async () => {
      const userData = {
        first_name: 'Aditya',
        last_name: 'Shah',
        email: 'shah.aditya@northeastern.edu',
        password: 'SecurePass123!'
      };

      await request(app)
        .post('/v1/user')
        .send(userData)
        .expect(201);

      const user = await User.findOne({ where: { email: userData.email } });
      expect(user.password).not.toBe(userData.password);
      expect(user.password).toMatch(/^\$2[aby]\$\d+\$/); // BCrypt hash pattern
      expect(user.password.length).toBeGreaterThan(50); // BCrypt hashes are typically 60 chars
    });
  });

  describe('GET /v1/user/self - User Information Retrieval', () => {
    let user;
    let authHeader;

    beforeEach(async () => {
      user = await User.create({
        first_name: 'Aditya',
        last_name: 'Shah',
        email: 'shah.aditya@northeastern.edu',
        password: 'SecurePass123!'
      });
      
      const credentials = Buffer.from('shah.aditya@northeastern.edu:SecurePass123!').toString('base64');
      authHeader = `Basic ${credentials}`;
    });

    it('should return authenticated user information', async () => {
      const response = await request(app)
        .get('/v1/user/self')
        .set('Authorization', authHeader)
        .expect(200);

      expect(response.body.id).toBe(user.id);
      expect(response.body.email).toBe(user.email);
      expect(response.body.first_name).toBe(user.first_name);
      expect(response.body.last_name).toBe(user.last_name);
      expect(response.body).not.toHaveProperty('password');
    });

    it('should require authentication', async () => {
      await request(app)
        .get('/v1/user/self')
        .expect(401);
    });

    it('should reject invalid credentials', async () => {
      const invalidCredentials = Buffer.from('shah.aditya@northeastern.edu:wrongpassword').toString('base64');
      
      await request(app)
        .get('/v1/user/self')
        .set('Authorization', `Basic ${invalidCredentials}`)
        .expect(401);
    });
  });

  describe('PUT /v1/user/self - User Information Update', () => {
    let user;
    let authHeader;

    beforeEach(async () => {
      user = await User.create({
        first_name: 'Aditya',
        last_name: 'Shah',
        email: 'shah.aditya@northeastern.edu',
        password: 'SecurePass123!'
      });
      
      const credentials = Buffer.from('shah.aditya@northeastern.edu:SecurePass123!').toString('base64');
      authHeader = `Basic ${credentials}`;
    });

    it('should update user information successfully', async () => {
      const updateData = {
        first_name: 'AdityaUpdated',
        last_name: 'ShahUpdated'
      };

      const originalUpdatedTime = user.account_updated;

      // Wait a moment to ensure timestamp difference
      await new Promise(resolve => setTimeout(resolve, 1000));

      await request(app)
        .put('/v1/user/self')
        .set('Authorization', authHeader)
        .send(updateData)
        .expect(204);

      const updatedUser = await User.findByPk(user.id);
      expect(updatedUser.first_name).toBe(updateData.first_name);
      expect(updatedUser.last_name).toBe(updateData.last_name);
      expect(new Date(updatedUser.account_updated)).toBeInstanceOf(Date);
      expect(new Date(updatedUser.account_updated).getTime()).toBeGreaterThan(new Date(originalUpdatedTime).getTime());
    });

    it('should reject forbidden field updates', async () => {
      const updateData = {
        email: 'newemail@northeastern.edu',
        account_created: '2020-01-01T00:00:00.000Z'
      };

      await request(app)
        .put('/v1/user/self')
        .set('Authorization', authHeader)
        .send(updateData)
        .expect(400);
    });

    it('should require authentication for updates', async () => {
      const updateData = {
        first_name: 'AdityaUpdated'
      };

      await request(app)
        .put('/v1/user/self')
        .send(updateData)
        .expect(401);
    });
  });
});