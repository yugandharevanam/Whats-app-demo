const mongoose = require('mongoose');
const logger = require('./logger');
const config = require('./config');

const mongoUri = config.mongodb.uri;

// Simple MongoDB connection
async function connectDB() {
  try {
    if (!mongoUri || mongoUri.trim().length === 0) {
      logger.error('MONGODB_URI is missing or empty. Set it in your environment or .env file.');
      process.exit(1);
    }
    await mongoose.connect(mongoUri);
    logger.info('Connected to MongoDB successfully');
  } catch (error) {
    logger.error('Failed to connect to MongoDB: %s', error?.message || error);
    process.exit(1);
  }
}

// Handle connection events
mongoose.connection.on('connected', () => {
  logger.info('Mongoose connected to MongoDB');
});

mongoose.connection.on('error', (err) => {
  logger.error('Mongoose connection error: %s', err?.message || err);
});

mongoose.connection.on('disconnected', () => {
  logger.info('Mongoose disconnected from MongoDB');
});

// Initialize connection
connectDB();

module.exports = mongoose; 