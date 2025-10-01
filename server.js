const express = require('express');
const dotenv = require('dotenv');
const { sequelize } = require('./config/database');
const userRoutes = require('./routes/userRoutes');
const productRoutes = require('./routes/productRoutes');
const { errorHandler } = require('./middleware/errorHandler');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

// Routes
app.use('/v1/user', userRoutes);
app.use('/v1/product', productRoutes);

// Health check endpoint
app.get('/healthz', (req, res) => {
  res.status(200).json({ status: 'OK' });
});

// Error handling middleware
app.use(errorHandler);

// Handle 404
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Database connection and server startup
const startServer = async () => {
  try {
    await sequelize.authenticate();
    if (process.env.NODE_ENV !== 'test') {
      console.log('Database connection established successfully.');
    }
    
    await sequelize.sync();
    if (process.env.NODE_ENV !== 'test') {
      console.log('Database synchronized successfully.');
    }
    
    // Only start the server if not in test environment
    if (process.env.NODE_ENV !== 'test') {
      const server = app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
      });
      return server;
    }
  } catch (error) {
    console.error('Unable to start server:', error);
    if (process.env.NODE_ENV !== 'test') {
      process.exit(1);
    }
  }
};

// Initialize database for both test and production
const initializeDatabase = async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
  } catch (error) {
    console.error('Database initialization failed:', error);
    throw error;
  }
};

// Only start server if this file is run directly (not imported)
if (require.main === module) {
  startServer();
} else {
  // Initialize database when imported (for tests)
  initializeDatabase();
}

module.exports = app;