require('dotenv').config();

const env = {
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/netsentry',
  JWT_SECRET: process.env.JWT_SECRET || 'dev-jwt-secret-change-in-production',
  INGESTION_API_KEY: process.env.INGESTION_API_KEY || 'dev-ingestion-key',
  PORT: parseInt(process.env.PORT || '3001', 10),
  NODE_ENV: process.env.NODE_ENV || 'development'
};

module.exports = env;
