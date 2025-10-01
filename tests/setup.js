// Test setup file
process.env.NODE_ENV = 'test';
process.env.DB_DIALECT = 'sqlite';
process.env.DB_STORAGE = ':memory:'; // Use in-memory database for tests
process.env.BCRYPT_SALT_ROUNDS = '4'; // Lower for faster tests
process.env.PORT = '0'; // Use random available port for tests

// Increase timeout for database operations
jest.setTimeout(30000);

// Global test setup - database cleanup is handled by individual test files