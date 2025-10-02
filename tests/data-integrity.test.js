const request = require('supertest');
const app = require('../server');
const { sequelize } = require('../config/database');
const User = require('../models/User');
const Product = require('../models/Product');

describe('Data Integrity Tests', () => {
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

  describe('Data Persistence Tests', () => {
    it('should verify created user data persists correctly', async () => {
      const userData = {
        first_name: 'Persistent',
        last_name: 'User',
        email: `persistent${Date.now()}@northeastern.edu`,
        password: 'SecurePass123!'
      };

      const createResponse = await request(app)
        .post('/v1/user')
        .send(userData)
        .expect(201);

      // Verify data persists by fetching from database
      const persistedUser = await User.findByPk(createResponse.body.id);
      expect(persistedUser).not.toBeNull();
      expect(persistedUser.first_name).toBe(userData.first_name);
      expect(persistedUser.last_name).toBe(userData.last_name);
      expect(persistedUser.email).toBe(userData.email);
      expect(persistedUser.password).not.toBe(userData.password); // Should be hashed
    });

    it('should verify created product data persists correctly', async () => {
      const productData = {
        name: 'Persistent Product',
        description: 'This product should persist in database',
        sku: `PERSIST-${Date.now()}`,
        manufacturer: 'Persistent Manufacturer',
        quantity: 25
      };

      const createResponse = await request(app)
        .post('/v1/product')
        .set('Authorization', authHeader)
        .send(productData)
        .expect(201);

      // Verify data persists by fetching from database
      const persistedProduct = await Product.findByPk(createResponse.body.id);
      expect(persistedProduct).not.toBeNull();
      expect(persistedProduct.name).toBe(productData.name);
      expect(persistedProduct.description).toBe(productData.description);
      expect(persistedProduct.sku).toBe(productData.sku);
      expect(persistedProduct.manufacturer).toBe(productData.manufacturer);
      expect(persistedProduct.quantity).toBe(productData.quantity);
      expect(persistedProduct.owner_user_id).toBe(user.id);
    });

    it('should verify deleted product data is properly removed', async () => {
      const product = await Product.create({
        name: 'To Be Deleted',
        description: 'This product will be deleted',
        sku: `DELETE-${Date.now()}`,
        manufacturer: 'Delete Manufacturer',
        quantity: 10,
        owner_user_id: user.id
      });

      // Delete the product
      await request(app)
        .delete(`/v1/product/${product.id}`)
        .set('Authorization', authHeader)
        .expect(204);

      // Verify product is removed from database
      const deletedProduct = await Product.findByPk(product.id);
      expect(deletedProduct).toBeNull();
    });
  });

  describe('Update Field Isolation Tests', () => {
    it('should verify user updates do not affect unmodified fields', async () => {
      const originalData = {
        first_name: 'Original',
        last_name: 'User',
        email: `original${Date.now()}@northeastern.edu`,
        password: 'OriginalPass123!'
      };

      // Create user
      const createResponse = await request(app)
        .post('/v1/user')
        .send(originalData)
        .expect(201);

      const userId = createResponse.body.id;
      const originalCreatedTime = createResponse.body.account_created;

      // Update only first name
      const credentials = Buffer.from(`${originalData.email}:${originalData.password}`).toString('base64');
      const userAuthHeader = `Basic ${credentials}`;

      await request(app)
        .put('/v1/user/self')
        .set('Authorization', userAuthHeader)
        .send({ first_name: 'Updated' })
        .expect(204);

      // Verify only first_name changed, other fields remain unchanged
      const updatedUser = await User.findByPk(userId);
      expect(updatedUser.first_name).toBe('Updated');
      expect(updatedUser.last_name).toBe(originalData.last_name);
      expect(updatedUser.email).toBe(originalData.email);
      expect(new Date(updatedUser.account_created).getTime()).toBe(new Date(originalCreatedTime).getTime());
      expect(new Date(updatedUser.account_updated).getTime()).toBeGreaterThan(new Date(originalCreatedTime).getTime());
    });

    it('should verify product updates do not affect unmodified fields', async () => {
      const product = await Product.create({
        name: 'Original Product',
        description: 'Original description',
        sku: `ORIG-${Date.now()}`,
        manufacturer: 'Original Manufacturer',
        quantity: 15,
        owner_user_id: user.id
      });

      const originalDateAdded = product.date_added;

      // Update only quantity
      await request(app)
        .put(`/v1/product/${product.id}`)
        .set('Authorization', authHeader)
        .send({ quantity: 30 })
        .expect(204);

      // Verify only quantity changed, other fields remain unchanged
      const updatedProduct = await Product.findByPk(product.id);
      expect(updatedProduct.quantity).toBe(30);
      expect(updatedProduct.name).toBe('Original Product');
      expect(updatedProduct.description).toBe('Original description');
      expect(updatedProduct.sku).toBe(product.sku);
      expect(updatedProduct.manufacturer).toBe('Original Manufacturer');
      expect(updatedProduct.owner_user_id).toBe(user.id);
      expect(new Date(updatedProduct.date_added).getTime()).toBe(new Date(originalDateAdded).getTime());
      expect(new Date(updatedProduct.date_last_updated).getTime()).toBeGreaterThan(new Date(originalDateAdded).getTime());
    });

    it('should verify PATCH updates only specified fields', async () => {
      const product = await Product.create({
        name: 'Patch Test Product',
        description: 'Original patch description',
        sku: `PATCH-${Date.now()}`,
        manufacturer: 'Patch Manufacturer',
        quantity: 20,
        owner_user_id: user.id
      });

      // PATCH only description
      await request(app)
        .patch(`/v1/product/${product.id}`)
        .set('Authorization', authHeader)
        .send({ description: 'Updated patch description' })
        .expect(204);

      // Verify only description changed
      const patchedProduct = await Product.findByPk(product.id);
      expect(patchedProduct.description).toBe('Updated patch description');
      expect(patchedProduct.name).toBe('Patch Test Product');
      expect(patchedProduct.sku).toBe(product.sku);
      expect(patchedProduct.manufacturer).toBe('Patch Manufacturer');
      expect(patchedProduct.quantity).toBe(20);
      expect(patchedProduct.owner_user_id).toBe(user.id);
    });
  });

  describe('Audit Field Protection Tests', () => {
    it('should verify account_created is set automatically and cannot be modified', async () => {
      const userData = {
        first_name: 'Audit',
        last_name: 'Test',
        email: `audit${Date.now()}@northeastern.edu`,
        password: 'SecurePass123!',
        account_created: '2020-01-01T00:00:00.000Z', // Should be ignored
        account_updated: '2020-01-01T00:00:00.000Z'  // Should be ignored
      };

      const response = await request(app)
        .post('/v1/user')
        .send(userData)
        .expect(201);

      // Verify audit fields are set by system, not user input
      expect(response.body.account_created).not.toBe(userData.account_created);
      expect(response.body.account_updated).not.toBe(userData.account_updated);
      expect(new Date(response.body.account_created)).toBeInstanceOf(Date);
      expect(new Date(response.body.account_updated)).toBeInstanceOf(Date);
    });

    it('should verify product audit fields are set automatically', async () => {
      const productData = {
        name: 'Audit Product',
        description: 'Product for audit testing',
        sku: `AUDIT-${Date.now()}`,
        manufacturer: 'Audit Manufacturer',
        quantity: 10,
        id: 'custom-id', // Should be ignored
        date_added: '2020-01-01T00:00:00.000Z', // Should be ignored
        date_last_updated: '2020-01-01T00:00:00.000Z', // Should be ignored
        owner_user_id: 'different-user-id' // Should be ignored
      };

      const response = await request(app)
        .post('/v1/product')
        .set('Authorization', authHeader)
        .send(productData)
        .expect(201);

      // Verify audit fields are set by system
      expect(response.body.id).not.toBe(productData.id);
      expect(response.body.date_added).not.toBe(productData.date_added);
      expect(response.body.date_last_updated).not.toBe(productData.date_last_updated);
      expect(response.body.owner_user_id).toBe(user.id);
      expect(new Date(response.body.date_added)).toBeInstanceOf(Date);
      expect(new Date(response.body.date_last_updated)).toBeInstanceOf(Date);
    });

    it('should verify account_updated changes on user update', async () => {
      const userData = {
        first_name: 'Update',
        last_name: 'Test',
        email: `update${Date.now()}@northeastern.edu`,
        password: 'SecurePass123!'
      };

      const createResponse = await request(app)
        .post('/v1/user')
        .send(userData)
        .expect(201);

      const originalUpdatedTime = createResponse.body.account_updated;

      // Wait to ensure timestamp difference
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Update user
      const credentials = Buffer.from(`${userData.email}:${userData.password}`).toString('base64');
      const userAuthHeader = `Basic ${credentials}`;

      await request(app)
        .put('/v1/user/self')
        .set('Authorization', userAuthHeader)
        .send({ first_name: 'Updated Name' })
        .expect(204);

      // Verify account_updated changed
      const updatedUser = await User.findByPk(createResponse.body.id);
      expect(new Date(updatedUser.account_updated).getTime()).toBeGreaterThan(new Date(originalUpdatedTime).getTime());
    });

    it('should verify date_last_updated changes on product update', async () => {
      const product = await Product.create({
        name: 'Update Test Product',
        description: 'Product for update testing',
        sku: `UPDATE-${Date.now()}`,
        manufacturer: 'Update Manufacturer',
        quantity: 5,
        owner_user_id: user.id
      });

      const originalUpdatedTime = product.date_last_updated;

      // Wait to ensure timestamp difference
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Update product
      await request(app)
        .put(`/v1/product/${product.id}`)
        .set('Authorization', authHeader)
        .send({ name: 'Updated Product Name' })
        .expect(204);

      // Verify date_last_updated changed
      const updatedProduct = await Product.findByPk(product.id);
      expect(new Date(updatedProduct.date_last_updated).getTime()).toBeGreaterThan(new Date(originalUpdatedTime).getTime());
    });
  });

  describe('Data Consistency Tests', () => {
    it('should maintain unique constraints', async () => {
      const productData = {
        name: 'Unique Test Product',
        description: 'Product for unique constraint testing',
        sku: `UNIQUE-${Date.now()}`,
        manufacturer: 'Unique Manufacturer',
        quantity: 10
      };

      // Create first product
      await request(app)
        .post('/v1/product')
        .set('Authorization', authHeader)
        .send(productData)
        .expect(201);

      // Try to create second product with same SKU
      const response = await request(app)
        .post('/v1/product')
        .set('Authorization', authHeader)
        .send(productData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });
  });
});