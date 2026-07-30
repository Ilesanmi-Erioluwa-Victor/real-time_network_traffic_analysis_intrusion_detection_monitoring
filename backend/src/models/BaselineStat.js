const { getDB } = require('../config/db');

const COLLECTION = 'baselineStats';
const MIN_SAMPLE_COUNT = 10;

async function upsert(hostIp, metric, rollingMean, rollingStdDev, sampleCount, windowStart, windowEnd) {
  const db = await getDB();
  const doc = { hostIp, metric, rollingMean, rollingStdDev, sampleCount, windowStart, windowEnd, updatedAt: new Date() };
  return db.collection(COLLECTION).replaceOne(
    { hostIp, metric },
    doc,
    { upsert: true }
  );
}

async function findByHostIp(hostIp) {
  const db = await getDB();
  return db.collection(COLLECTION).find({ hostIp }).toArray();
}

async function getAllBaselines() {
  const db = await getDB();
  return db.collection(COLLECTION).find().toArray();
}

module.exports = { upsert, findByHostIp, getAllBaselines, MIN_SAMPLE_COUNT };
