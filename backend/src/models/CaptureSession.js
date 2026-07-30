const { getDB } = require('../config/db');

const COLLECTION = 'captureSessions';

async function create(session) {
  const db = await getDB();
  return db.collection(COLLECTION).insertOne(session);
}

async function findByFileName(fileName) {
  const db = await getDB();
  return db.collection(COLLECTION).findOne({ fileName });
}

async function getRecentSessions(limit = 20) {
  const db = await getDB();
  return db.collection(COLLECTION).find().sort({ processedAt: -1 }).limit(limit).toArray();
}

async function getIngestionHealth() {
  const db = await getDB();
  const latest = await db.collection(COLLECTION)
    .find()
    .sort({ processedAt: -1 })
    .limit(1)
    .toArray();
  if (latest.length === 0) {
    return { status: 'no_data', ingestionLagSeconds: null };
  }
  const session = latest[0];
  const lag = session.ingestionLagSeconds;
  return {
    status: lag > 60 ? 'behind' : 'healthy',
    ingestionLagSeconds: lag,
    lastProcessedAt: session.processedAt,
    lastFileName: session.fileName
  };
}

module.exports = { create, findByFileName, getRecentSessions, getIngestionHealth };
