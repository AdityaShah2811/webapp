const request = require('supertest');
const app = require('../server');
const { sequelize } = require('../config/database');
const User = require('../models/User');
const Product = require('../models/Product');

describe('Product Management API', () => {
  let user;
  let authHeader;
  let secondUser;
  let secondAuthHeader;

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
      first_name: 'Aditya',
      last_name: 'Shah',
      email: 'aditya.shah@northeastern.edu',
      password: 'SecurePass123!'
    });
    
    secondUser = await User.create({
      first_name: 'Test',
      last_name: 'User',
      email: 'test.user@northeastern.edu',
      password: 'SecurePass123!'
    });
    
    const credentials = Buffer.from('aditya.shah@northeastern.edu:SecurePass123!').toString('base64');
    authHeader = `Basic ${credentials}`;
    
    const secondCredentials = Buffer.from('test.user@northeastern.edu:SecurePass123!').toString('base64');
    secondAuthHeader = `Basic ${secondCredentials}`;
  });

  describe('POST /v1/product - Product Creation', () => {
    it('should create a new product successfully', async () => {
      const productData = {
        name: 'Cloud Computing Textbook',
        description: 'Comprehensive guide to cloud-native application development and deployment strategies',
        sku: 'CCT-2024-001',
        manufacturer: 'Academic Press International',
        quantity: 25
      };

      const response = await request(app)
        .post('/v1/product')
        .set('Authorization', authHeader)
        .send(productData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe(productData.name);
      expect(response.body.sku).toBe(productData.sku);
      expect(response.body.quantity).toBe(productData.quantity);
      expect(response.body.owner_user_id).toBe(user.id);
      expect(response.body).toHaveProperty('date_added');
      expect(response.body).toHaveProperty('date_last_updated');
    });

    it('should require authentication for product creation', async () => {
      const productData = {
        name: 'Cloud Computing Textbook',
        description: 'Comprehensive guide to cloud-native applications',
        sku: 'CCT-2024-001',
        manufacturer: 'Academic Press',
        quantity: 25
      };

      await request(app)
        .post('/v1/product')
        .send(productData)
        .expect(401);
    });

    it('should validate quantity is non-negative', async () => {
      const productData = {
        name: 'Cloud Computing Textbook',
        description: 'Comprehensive guide to cloud-native applications',
        sku: 'CCT-2024-001',
        manufacturer: 'Academic Press',
        quantity: -5
      };

      const response = await request(app)
        .post('/v1/product')
        .set('Authorization', authHeader)
        .send(productData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });

    it('should enforce unique SKU constraint', async () => {
      const productData = {
        name: 'Cloud Computing Textbook',
        description: 'Comprehensive guide to cloud-native applications',
        sku: 'CCT-2024-001',
        manufacturer: 'Academic Press',
        quantity: 25
      };

      await request(app)
        .post('/v1/product')
        .set('Authorization', authHeader)
        .send(productData);

      const response = await request(app)
        .post('/v1/product')
        .set('Authorization', authHeader)
        .send(productData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });

    it('should ignore read-only fields in request', async () => {
      const productData = {
        name: 'Cloud Computing Textbook',
        description: 'Comprehensive guide to cloud-native applications',
        sku: 'CCT-2024-001',
        manufacturer: 'Academic Press',
        quantity: 25,
        id: 'custom-id',
        date_added: '2020-01-01T00:00:00.000Z',
        owner_user_id: 'different-user-id'
      };

      const response = await request(app)
        .post('/v1/product')
        .set('Authorization', authHeader)
        .send(productData)
        .expect(201);

      expect(response.body.id).not.toBe(productData.id);
      expect(response.body.owner_user_id).toBe(user.id);
      expect(response.body.date_added).not.toBe(productData.date_added);
    });
  });

  describe('GET /v1/product/:id - Product Retrieval', () => {
    let product;

    beforeEach(async () => {
      product = await Product.create({
        name: 'Cloud Computing Textbook',
        description: 'Comprehensive guide to cloud-native application development',
        sku: 'CCT-2024-001',
        manufacturer: 'Academic Press International',
        quantity: 25,
        owner_user_id: user.id
      });
    });

    it('should return product information by ID', async () => {
      const response = await request(app)
        .get(`/v1/product/${product.id}`)
        .expect(200);

      expect(response.body.id).toBe(product.id);
      expect(response.body.name).toBe(product.name);
      expect(response.body.sku).toBe(product.sku);
      expect(response.body.owner_user_id).toBe(user.id);
    });

    it('should return 404 for non-existent product', async () => {
      const nonExistentId = '123e4567-e89b-12d3-a456-426614174000';
      
      await request(app)
        .get(`/v1/product/${nonExistentId}`)
        .expect(404);
    });

    it('should not require authentication for product retrieval', async () => {
      const response = await request(app)
        .get(`/v1/product/${product.id}`)
        .expect(200);

      expect(response.body.id).toBe(product.id);
    });
  });

  describe('PUT /v1/product/:id - Product Update', () => {
    let product;

    beforeEach(async () => {
      product = await Product.create({
        name: 'Cloud Computing Textbook',
        description: 'Comprehensive guide to cloud-native applications',
        sku: 'CCT-2024-001',
        manufacturer: 'Academic Press',
        quantity: 25,
        owner_user_id: user.id
      });
    });

    it('should update product successfully by owner', async () => {
      const updateData = {
        name: 'Advanced Cloud Computing Textbook',
        quantity: 30
      };

      await request(app)
        .put(`/v1/product/${product.id}`)
        .set('Authorization', authHeader)
        .send(updateData)
        .expect(204);

      const updatedProduct = await Product.findByPk(product.id);
      expect(updatedProduct.name).toBe(updateData.name);
      expect(updatedProduct.quantity).toBe(updateData.quantity);
    });

    it('should support PATCH method for partial updates', async () => {
      const updateData = {
        quantity: 35
      };

      await request(app)
        .patch(`/v1/product/${product.id}`)
        .set('Authorization', authHeader)
        .send(updateData)
        .expect(204);

      const updatedProduct = await Product.findByPk(product.id);
      expect(updatedProduct.quantity).toBe(updateData.quantity);
    });

    it('should prevent non-owners from updating products', async () => {
      const updateData = {
        name: 'Unauthorized Update',
        quantity: 100
      };

      await request(app)
        .put(`/v1/product/${product.id}`)
        .set('Authorization', secondAuthHeader)
        .send(updateData)
        .expect(403);
    });

    it('should require authentication for updates', async () => {
      const updateData = {
        name: 'Updated Name'
      };

      await request(app)
        .put(`/v1/product/${product.id}`)
        .send(updateData)
        .expect(401);
    });

    it('should reject forbidden field updates', async () => {
      const updateData = {
        id: 'new-id',
        owner_user_id: secondUser.id,
        date_added: '2020-01-01T00:00:00.000Z'
      };

      await request(app)
        .put(`/v1/product/${product.id}`)
        .set('Authorization', authHeader)
        .send(updateData)
        .expect(400);
    });
  });

  describe('DELETE /v1/product/:id - Product Deletion', () => {
    let product;

    beforeEach(async () => {
      product = await Product.create({
        name: 'Cloud Computing Textbook',
        description: 'Comprehensive guide to cloud-native applications',
        sku: 'CCT-2024-001',
        manufacturer: 'Academic Press',
        quantity: 25,
        owner_user_id: user.id
      });
    });

    it('should delete product successfully by owner', async () => {
      await request(app)
        .delete(`/v1/product/${product.id}`)
        .set('Authorization', authHeader)
        .expect(204);

      const deletedProduct = await Product.findByPk(product.id);
      expect(deletedProduct).toBeNull();
    });

    it('should prevent non-owners from deleting products', async () => {
      await request(app)
        .delete(`/v1/product/${product.id}`)
        .set('Authorization', secondAuthHeader)
        .expect(403);

      const existingProduct = await Product.findByPk(product.id);
      expect(existingProduct).not.toBeNull();
    });

    it('should require authentication for deletion', async () => {
      await request(app)
        .delete(`/v1/product/${product.id}`)
        .expect(401);
    });

    it('should return 404 for non-existent product deletion', async () => {
      const nonExistentId = '123e4567-e89b-12d3-a456-426614174000';
      
      await request(app)
        .delete(`/v1/product/${nonExistentId}`)
        .set('Authorization', authHeader)
        .expect(404);
    });
  });
});