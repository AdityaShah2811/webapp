const request = require('supertest');
const app = require('../server');
const { sequelize } = require('../config/database');
const User = require('../models/User');
const Product = require('../models/Product');

describe('Negative Test Cases', () => {
  let user;
  let authHeader;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  beforeEach(async () => {
    await Product.destroy({ where: {} });
    await User.destroy({ where: {} });

    user = await User.create({
      first_name: 'Test',
      last_name: 'User',
      email: 'test@northeastern.edu',
      password: 'SecurePass123!'
    });
    
    const credentials = Buffer.from('test@northeastern.edu:SecurePass123!').toString('base64');
    authHeader = `Basic ${credentials}`;
  });

  describe('Invalid Input Tests', () => {
    describe('User Creation with Missing Required Fields', () => {
      it('should return 400 when first_name is missing', async () => {
        const userData = {
          last_name: 'Shah',
          email: 'test@northeastern.edu',
          password: 'SecurePass123!'
        };

        const response = await request(app)
          .post('/v1/user')
          .send(userData)
          .expect(400);

        expect(response.body).toHaveProperty('error');
      });

      it('should return 400 when last_name is missing', async () => {
        const userData = {
          first_name: 'Aditya',
          email: 'test@northeastern.edu',
          password: 'SecurePass123!'
        };

        const response = await request(app)
          .post('/v1/user')
          .send(userData)
          .expect(400);

        expect(response.body).toHaveProperty('error');
      });

      it('should return 400 when email is missing', async () => {
        const userData = {
          first_name: 'Aditya',
          last_name: 'Shah',
          password: 'SecurePass123!'
        };

        const response = await request(app)
          .post('/v1/user')
          .send(userData)
          .expect(400);

        expect(response.body).toHaveProperty('error');
      });

      it('should return 400 when password is missing', async () => {
        const userData = {
          first_name: 'Aditya',
          last_name: 'Shah',
          email: 'test@northeastern.edu'
        };

        const response = await request(app)
          .post('/v1/user')
          .send(userData)
          .expect(400);

        expect(response.body).toHaveProperty('error');
      });
    });

    describe('User Creation with Invalid Email Format', () => {
      it('should return 400 for email without @ symbol', async () => {
        const userData = {
          first_name: 'Aditya',
          last_name: 'Shah',
          email: 'invalidemail.com',
          password: 'SecurePass123!'
        };

        const response = await request(app)
          .post('/v1/user')
          .send(userData)
          .expect(400);

        expect(response.body).toHaveProperty('error');
      });

      it('should return 400 for email without domain', async () => {
        const userData = {
          first_name: 'Aditya',
          last_name: 'Shah',
          email: 'test@',
          password: 'SecurePass123!'
        };

        const response = await request(app)
          .post('/v1/user')
          .send(userData)
          .expect(400);

        expect(response.body).toHaveProperty('error');
      });

      it('should return 400 for email with spaces', async () => {
        const userData = {
          first_name: 'Aditya',
          last_name: 'Shah',
          email: 'test user@northeastern.edu',
          password: 'SecurePass123!'
        };

        const response = await request(app)
          .post('/v1/user')
          .send(userData)
          .expect(400);

        expect(response.body).toHaveProperty('error');
      });
    });

    describe('Product Creation with Missing Required Fields', () => {
      it('should return 400 when name is missing', async () => {
        const productData = {
          description: 'Test description',
          sku: 'TEST-001',
          manufacturer: 'Test Manufacturer',
          quantity: 10
        };

        const response = await request(app)
          .post('/v1/product')
          .set('Authorization', authHeader)
          .send(productData)
          .expect(400);

        expect(response.body).toHaveProperty('error');
      });

      it('should return 400 when sku is missing', async () => {
        const productData = {
          name: 'Test Product',
          description: 'Test description',
          manufacturer: 'Test Manufacturer',
          quantity: 10
        };

        const response = await request(app)
          .post('/v1/product')
          .set('Authorization', authHeader)
          .send(productData)
          .expect(400);

        expect(response.body).toHaveProperty('error');
      });

      it('should return 400 when manufacturer is missing', async () => {
        const productData = {
          name: 'Test Product',
          description: 'Test description',
          sku: 'TEST-001',
          quantity: 10
        };

        const response = await request(app)
          .post('/v1/product')
          .set('Authorization', authHeader)
          .send(productData)
          .expect(400);

        expect(response.body).toHaveProperty('error');
      });

      it('should return 400 when quantity is missing', async () => {
        const productData = {
          name: 'Test Product',
          description: 'Test description',
          sku: 'TEST-001',
          manufacturer: 'Test Manufacturer'
        };

        const response = await request(app)
          .post('/v1/product')
          .set('Authorization', authHeader)
          .send(productData)
          .expect(400);

        expect(response.body).toHaveProperty('error');
      });
    });

    describe('Updates with Invalid Data Types', () => {
      it('should return 400 when updating user with invalid data types', async () => {
        const updateData = {
          first_name: 123,
          last_name: true
        };

        const response = await request(app)
          .put('/v1/user/self')
          .set('Authorization', authHeader)
          .send(updateData)
          .expect(400);

        expect(response.body).toHaveProperty('error');
      });

      it('should return 400 when updating product with invalid quantity type', async () => {
        const product = await Product.create({
          name: 'Test Product',
          description: 'Test description',
          sku: 'TEST-001',
          manufacturer: 'Test Manufacturer',
          quantity: 10,
          owner_user_id: user.id
        });

        const updateData = {
          quantity: 'not-a-number'
        };

        const response = await request(app)
          .put(`/v1/product/${product.id}`)
          .set('Authorization', authHeader)
          .send(updateData)
          .expect(400);

        expect(response.body).toHaveProperty('error');
      });
    });
  });

  describe('Authentication Error Tests', () => {
    describe('Login with Invalid Credentials', () => {
      it('should return 401 for wrong password', async () => {
        const invalidCredentials = Buffer.from('test@northeastern.edu:wrongpassword').toString('base64');
        
        const response = await request(app)
          .get('/v1/user/self')
          .set('Authorization', `Basic ${invalidCredentials}`)
          .expect(401);

        expect(response.body).toHaveProperty('error');
      });

      it('should return 401 for non-existent user', async () => {
        const invalidCredentials = Buffer.from('nonexistent@northeastern.edu:password').toString('base64');
        
        const response = await request(app)
          .get('/v1/user/self')
          .set('Authorization', `Basic ${invalidCredentials}`)
          .expect(401);

        expect(response.body).toHaveProperty('error');
      });

      it('should return 401 for malformed credentials', async () => {
        const response = await request(app)
          .get('/v1/user/self')
          .set('Authorization', 'Basic invalid-base64')
          .expect(401);

        expect(response.body).toHaveProperty('error');
      });
    });

    describe('Accessing Protected Endpoints Without Token', () => {
      it('should return 401 when accessing user info without auth', async () => {
        const response = await request(app)
          .get('/v1/user/self')
          .expect(401);

        expect(response.body).toHaveProperty('error');
      });

      it('should return 401 when updating user without auth', async () => {
        const updateData = {
          first_name: 'Updated'
        };

        const response = await request(app)
          .put('/v1/user/self')
          .send(updateData)
          .expect(401);

        expect(response.body).toHaveProperty('error');
      });

      it('should return 401 when creating product without auth', async () => {
        const productData = {
          name: 'Test Product',
          description: 'Test description',
          sku: 'TEST-001',
          manufacturer: 'Test Manufacturer',
          quantity: 10
        };

        const response = await request(app)
          .post('/v1/product')
          .send(productData)
          .expect(401);

        expect(response.body).toHaveProperty('error');
      });

      it('should return 401 when updating product without auth', async () => {
        const product = await Product.create({
          name: 'Test Product',
          description: 'Test description',
          sku: 'TEST-001',
          manufacturer: 'Test Manufacturer',
          quantity: 10,
          owner_user_id: user.id
        });

        const updateData = {
          name: 'Updated Product'
        };

        const response = await request(app)
          .put(`/v1/product/${product.id}`)
          .send(updateData)
          .expect(401);

        expect(response.body).toHaveProperty('error');
      });

      it('should return 401 when deleting product without auth', async () => {
        const product = await Product.create({
          name: 'Test Product',
          description: 'Test description',
          sku: 'TEST-001',
          manufacturer: 'Test Manufacturer',
          quantity: 10,
          owner_user_id: user.id
        });

        const response = await request(app)
          .delete(`/v1/product/${product.id}`)
          .expect(401);

        expect(response.body).toHaveProperty('error');
      });
    });
  });

  describe('Resource Not Found Tests', () => {
    describe('Getting Non-Existent Resources', () => {
      it('should return 404 for non-existent product by ID', async () => {
        const nonExistentId = '123e4567-e89b-12d3-a456-426614174000';
        
        const response = await request(app)
          .get(`/v1/product/${nonExistentId}`)
          .expect(404);

        expect(response.body).toHaveProperty('error');
      });

      it('should return 404 for invalid UUID format', async () => {
        const invalidId = 'invalid-uuid-format';
        
        const response = await request(app)
          .get(`/v1/product/${invalidId}`)
          .expect(404);

        expect(response.body).toHaveProperty('error');
      });
    });

    describe('Updating Non-Existent Resources', () => {
      it('should return 404 when updating non-existent product', async () => {
        const nonExistentId = '123e4567-e89b-12d3-a456-426614174000';
        const updateData = {
          name: 'Updated Product'
        };

        const response = await request(app)
          .put(`/v1/product/${nonExistentId}`)
          .set('Authorization', authHeader)
          .send(updateData)
          .expect(404);

        expect(response.body).toHaveProperty('error');
      });

      it('should return 404 when patching non-existent product', async () => {
        const nonExistentId = '123e4567-e89b-12d3-a456-426614174000';
        const updateData = {
          quantity: 50
        };

        const response = await request(app)
          .patch(`/v1/product/${nonExistentId}`)
          .set('Authorization', authHeader)
          .send(updateData)
          .expect(404);

        expect(response.body).toHaveProperty('error');
      });
    });

    describe('Deleting Non-Existent Resources', () => {
      it('should return 404 when deleting non-existent product', async () => {
        const nonExistentId = '123e4567-e89b-12d3-a456-426614174000';

        const response = await request(app)
          .delete(`/v1/product/${nonExistentId}`)
          .set('Authorization', authHeader)
          .expect(404);

        expect(response.body).toHaveProperty('error');
      });
    });
  });

  describe('HTTP Method Tests', () => {
    describe('Using Wrong HTTP Methods on Endpoints', () => {
      it('should return 404 for POST on user self endpoint', async () => {
        const response = await request(app)
          .post('/v1/user/self')
          .set('Authorization', authHeader)
          .send({})
          .expect(404);

        expect(response.body).toHaveProperty('error');
      });

      it('should return 404 for DELETE on user self endpoint', async () => {
        const response = await request(app)
          .delete('/v1/user/self')
          .set('Authorization', authHeader)
          .expect(404);

        expect(response.body).toHaveProperty('error');
      });

      it('should return 404 for POST on specific product endpoint', async () => {
        const product = await Product.create({
          name: 'Test Product',
          description: 'Test description',
          sku: 'TEST-001',
          manufacturer: 'Test Manufacturer',
          quantity: 10,
          owner_user_id: user.id
        });

        const response = await request(app)
          .post(`/v1/product/${product.id}`)
          .set('Authorization', authHeader)
          .send({})
          .expect(404);

        expect(response.body).toHaveProperty('error');
      });
    });

    describe('Unsupported Endpoints', () => {
      it('should return 404 for completely invalid endpoints', async () => {
        const response = await request(app)
          .get('/v1/invalid-endpoint')
          .expect(404);

        expect(response.body).toHaveProperty('error');
      });

      it('should return 404 for invalid API version', async () => {
        const response = await request(app)
          .get('/v2/user')
          .expect(404);

        expect(response.body).toHaveProperty('error');
      });

      it('should return 404 for missing resource in valid path', async () => {
        const response = await request(app)
          .get('/v1/')
          .expect(404);

        expect(response.body).toHaveProperty('error');
      });
    });
  });
});