const request = require('supertest');
const app = require('../server');
const { sequelize } = require('../config/database');
const User = require('../models/User');
const Product = require('../models/Product');

describe('Edge Cases and Boundary Value Tests', () => {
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

  describe('String Length Boundary Tests', () => {
    it('should handle reasonable length strings for user fields', async () => {
      const reasonableString = 'a'.repeat(50); // More reasonable length
      
      const userData = {
        first_name: reasonableString,
        last_name: reasonableString,
        email: `test${Date.now()}@northeastern.edu`,
        password: 'SecurePass123!'
      };

      const response = await request(app)
        .post('/v1/user')
        .send(userData)
        .expect(201);

      expect(response.body.first_name).toBe(reasonableString);
      expect(response.body.last_name).toBe(reasonableString);
    });

    it('should handle maximum length strings for product fields', async () => {
      const maxLengthString = 'a'.repeat(255);
      const longDescription = 'a'.repeat(1000);
      
      const productData = {
        name: maxLengthString,
        description: longDescription,
        sku: `SKU-${Date.now()}`,
        manufacturer: maxLengthString,
        quantity: 100
      };

      const response = await request(app)
        .post('/v1/product')
        .set('Authorization', authHeader)
        .send(productData)
        .expect(201);

      expect(response.body.name).toBe(maxLengthString);
      expect(response.body.description).toBe(longDescription);
    });

    it('should reject empty required fields', async () => {
      const userData = {
        first_name: '',
        last_name: '',
        email: '',
        password: ''
      };

      await request(app)
        .post('/v1/user')
        .send(userData)
        .expect(400);
    });
  });

  describe('Boundary Value Tests', () => {
    it('should handle zero quantity for products', async () => {
      const productData = {
        name: 'Zero Quantity Product',
        description: 'Product with zero quantity',
        sku: `ZERO-${Date.now()}`,
        manufacturer: 'Test Manufacturer',
        quantity: 0
      };

      const response = await request(app)
        .post('/v1/product')
        .set('Authorization', authHeader)
        .send(productData)
        .expect(201);

      expect(response.body.quantity).toBe(0);
    });

    it('should handle maximum integer value for quantity', async () => {
      const maxInt = 2147483647; // Max 32-bit signed integer
      
      const productData = {
        name: 'Max Quantity Product',
        description: 'Product with maximum quantity',
        sku: `MAX-${Date.now()}`,
        manufacturer: 'Test Manufacturer',
        quantity: maxInt
      };

      const response = await request(app)
        .post('/v1/product')
        .set('Authorization', authHeader)
        .send(productData)
        .expect(201);

      expect(response.body.quantity).toBe(maxInt);
    });

    it('should reject negative quantities', async () => {
      const productData = {
        name: 'Negative Quantity Product',
        description: 'Product with negative quantity',
        sku: `NEG-${Date.now()}`,
        manufacturer: 'Test Manufacturer',
        quantity: -1
      };

      await request(app)
        .post('/v1/product')
        .set('Authorization', authHeader)
        .send(productData)
        .expect(400);
    });

    it('should handle minimum string lengths', async () => {
      const userData = {
        first_name: 'A',
        last_name: 'B',
        email: `a${Date.now()}@northeastern.edu`,
        password: 'Pass123!'
      };

      const response = await request(app)
        .post('/v1/user')
        .send(userData)
        .expect(201);

      expect(response.body.first_name).toBe('A');
      expect(response.body.last_name).toBe('B');
    });

    it('should handle non-empty description fields', async () => {
      const productData = {
        name: 'Product with Valid Description',
        description: 'Valid product description',
        sku: `VALID-${Date.now()}`,
        manufacturer: 'Test Manufacturer',
        quantity: 5
      };

      const response = await request(app)
        .post('/v1/product')
        .set('Authorization', authHeader)
        .send(productData)
        .expect(201);

      expect(response.body.description).toBe('Valid product description');
    });
  });

  describe('Special Characters Tests', () => {
    it('should handle special characters in user names', async () => {
      const userData = {
        first_name: "José-María",
        last_name: "O'Connor",
        email: `special${Date.now()}@northeastern.edu`,
        password: 'SecurePass123!'
      };

      const response = await request(app)
        .post('/v1/user')
        .send(userData)
        .expect(201);

      expect(response.body.first_name).toBe(userData.first_name);
      expect(response.body.last_name).toBe(userData.last_name);
    });
  });

  describe('Concurrent Request Tests', () => {
    it('should handle concurrent user creation attempts', async () => {
      const createUser = (index) => {
        return request(app)
          .post('/v1/user')
          .send({
            first_name: `User${index}`,
            last_name: `Test${index}`,
            email: `concurrent${index}@northeastern.edu`,
            password: 'SecurePass123!'
          });
      };

      const promises = Array.from({ length: 5 }, (_, i) => createUser(i));
      const responses = await Promise.all(promises);

      // All should succeed with different emails
      responses.forEach(response => {
        expect(response.status).toBe(201);
      });
    });

    it('should handle concurrent product creation by same user', async () => {
      const createProduct = (index) => {
        return request(app)
          .post('/v1/product')
          .set('Authorization', authHeader)
          .send({
            name: `Concurrent Product ${index}`,
            description: `Product created concurrently ${index}`,
            sku: `CONC-${Date.now()}-${index}`,
            manufacturer: 'Concurrent Manufacturer',
            quantity: index + 1
          });
      };

      const promises = Array.from({ length: 3 }, (_, i) => createProduct(i));
      const responses = await Promise.all(promises);

      // All should succeed
      responses.forEach(response => {
        expect(response.status).toBe(201);
      });
    });
  });

  describe('Data Type Validation Tests', () => {
    it('should reject non-string values for string fields', async () => {
      const userData = {
        first_name: 123,
        last_name: true,
        email: 'test@northeastern.edu',
        password: 'SecurePass123!'
      };

      await request(app)
        .post('/v1/user')
        .send(userData)
        .expect(400);
    });

    it('should reject non-numeric values for quantity', async () => {
      const productData = {
        name: 'Test Product',
        description: 'Test Description',
        sku: `TYPE-${Date.now()}`,
        manufacturer: 'Test Manufacturer',
        quantity: 'not-a-number'
      };

      await request(app)
        .post('/v1/product')
        .set('Authorization', authHeader)
        .send(productData)
        .expect(400);
    });

    it('should reject boolean values for required string fields', async () => {
      const productData = {
        name: true,
        description: false,
        sku: `BOOL-${Date.now()}`,
        manufacturer: null,
        quantity: 10
      };

      await request(app)
        .post('/v1/product')
        .set('Authorization', authHeader)
        .send(productData)
        .expect(400);
    });
  });

  describe('Performance Tests', () => {
    it('should respond to health check within reasonable time', async () => {
      const startTime = Date.now();
      
      await request(app)
        .get('/healthz')
        .expect(200);
      
      const responseTime = Date.now() - startTime;
      expect(responseTime).toBeLessThan(1000);
    });
  });
});