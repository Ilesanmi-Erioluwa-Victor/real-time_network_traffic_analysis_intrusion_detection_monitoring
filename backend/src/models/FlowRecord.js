const { getDB } = require('../config/db');
const { ObjectId } = require('mongodb');

const COLLECTION = 'flowRecords';

async function insertBatch(flows) {
  const db = await getDB();
  if (flows.length === 0) return { insertedCount: 0 };
  const docs = flows.map(f => ({
    ...f,
    firstSeenAt: new Date(f.firstSeenAt),
    lastSeenAt: new Date(f.lastSeenAt),
    captureSessionId: f.captureSessionId ? new ObjectId(f.captureSessionId) : null
  }));
  const result = await db.collection(COLLECTION).insertMany(docs);
  return { insertedCount: result.insertedCount };
}

async function query(filters = {}, limit = 100, skip = 0) {
  const db = await getDB();
  const query = {};
  if (filters.srcIp) query.srcIp = filters.srcIp;
  if (filters.dstIp) query.dstIp = filters.dstIp;
  if (filters.protocol) query.protocol = filters.protocol;
  const [items, total] = await Promise.all([
    db.collection(COLLECTION).find(query).sort({ firstSeenAt: -1 }).skip(skip).limit(Math.min(limit, 500)).toArray(),
    db.collection(COLLECTION).countDocuments(query)
  ]);
  return { items, total };
}

async function getRecentFlows(minutes = 5, limit = 200) {
  const db = await getDB();
  const since = new Date(Date.now() - minutes * 60 * 1000);
  return db.collection(COLLECTION)
    .find({ lastSeenAt: { $gte: since } })
    .sort({ lastSeenAt: -1 })
    .limit(limit)
    .toArray();
}

async function getTopTalkers(rangeMinutes = 60, limit = 10) {
  const db = await getDB();
  const since = new Date(Date.now() - rangeMinutes * 60 * 1000);
  return db.collection(COLLECTION).aggregate([
    { $match: { lastSeenAt: { $gte: since } } },
    { $group: { _id: '$srcIp', totalPackets: { $sum: '$packetCount' }, totalBytes: { $sum: '$byteCount' }, flowCount: { $sum: 1 } } },
    { $sort: { totalBytes: -1 } },
    { $limit: limit }
  ]).toArray();
}

module.exports = { insertBatch, query, getRecentFlows, getTopTalkers };
