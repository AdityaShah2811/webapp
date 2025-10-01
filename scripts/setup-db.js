const dotenv = require('dotenv');

dotenv.config();

const setupDatabase = async () => {
  try {
    if (process.env.DB_DIALECT === 'sqlite') {
      console.log('Using SQLite database - no setup required.');
      console.log('Database file will be created automatically at:', process.env.DB_STORAGE || './database.sqlite');
      return;
    }

    // PostgreSQL setup
    const { Client } = require('pg');
    
    const client = new Client({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || '',
      database: 'postgres'
    });

    await client.connect();

    const dbName = process.env.DB_NAME || 'webapp_db';
    
    const checkDb = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [dbName]
    );

    if (checkDb.rows.length === 0) {
      await client.query(`CREATE DATABASE "${dbName}"`);
      console.log(`Database '${dbName}' created successfully.`);
    } else {
      console.log(`Database '${dbName}' already exists.`);
    }

    if (process.env.NODE_ENV === 'development') {
      const testDbName = `${dbName}_test`;
      const checkTestDb = await client.query(
        'SELECT 1 FROM pg_database WHERE datname = $1',
        [testDbName]
      );

      if (checkTestDb.rows.length === 0) {
        await client.query(`CREATE DATABASE "${testDbName}"`);
        console.log(`Test database '${testDbName}' created successfully.`);
      } else {
        console.log(`Test database '${testDbName}' already exists.`);
      }
    }

    await client.end();
    console.log('Database setup completed successfully.');
  } catch (error) {
    console.error('Database setup failed:', error);
    console.error('Make sure PostgreSQL is running and credentials are correct.');
    console.error('Or use SQLite by setting DB_DIALECT=sqlite in .env file');
    process.exit(1);
  }
};

setupDatabase();