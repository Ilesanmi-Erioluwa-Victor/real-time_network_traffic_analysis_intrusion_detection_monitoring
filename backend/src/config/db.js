const { MongoClient } = require('mongodb');
const env = require('./env');

let client = null;
let db = null;

async function connectDB() {
  if (db) return db;

  client = new MongoClient(env.MONGODB_URI);
  await client.connect();
  db = client.db();

  await ensureIndexes(db);

  console.log('Connected to MongoDB');
  return db;
}

async function getDB() {
  if (!db) {
    throw new Error('Database not initialized. Call connectDB() first.');
  }
  return db;
}

async function closeDB() {
  if (client) {
    await client.close();
    client = null;
    db = null;
    console.log('MongoDB connection closed');
  }
}

async function ensureIndexes(database) {
  await database.collection('captureSessions').createIndex({ fileName: 1 }, { unique: true });
  await database.collection('flowRecords').createIndex({ srcIp: 1, firstSeenAt: 1 });
  await database.collection('flowRecords').createIndex({ dstIp: 1, dstPort: 1, firstSeenAt: 1 });
  await database.collection('alerts').createIndex({ status: 1, detectedAt: 1 });
  await database.collection('alerts').createIndex({ sourceIp: 1, type: 1 });
  await database.collection('blacklistedIps').createIndex({ ipAddress: 1 }, { unique: true });
  await database.collection('whitelistedIps').createIndex({ ipAddress: 1 }, { unique: true });
  await database.collection('baselineStats').createIndex({ hostIp: 1, metric: 1 });
  await database.collection('users').createIndex({ email: 1 }, { unique: true });
  console.log('Database indexes ensured');
}

module.exports = { connectDB, getDB, closeDB };
