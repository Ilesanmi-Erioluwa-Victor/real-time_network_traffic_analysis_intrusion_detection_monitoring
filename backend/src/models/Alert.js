const { getDB } = require('../config/db');
const { ObjectId } = require('mongodb');

const COLLECTION = 'alerts';

async function create(alert) {
  const db = await getDB();
  const doc = {
    ...alert,
    detectedAt: new Date(),
    status: 'open',
    relatedFlowIds: (alert.relatedFlowIds || []).map(id => new ObjectId(id)),
    acknowledgedByUserId: null,
    resolvedAt: null,
    analystNote: null
  };
  const result = await db.collection(COLLECTION).insertOne(doc);
  return { ...doc, _id: result.insertedId };
}

async function query(filters = {}, limit = 100, skip = 0) {
  const db = await getDB();
  const query = {};
  if (filters.type) query.type = filters.type;
  if (filters.severity) query.severity = filters.severity;
  if (filters.status) query.status = filters.status;
  if (filters.sourceIp) query.sourceIp = filters.sourceIp;
  const [items, total] = await Promise.all([
    db.collection(COLLECTION).find(query).sort({ detectedAt: -1 }).skip(skip).limit(Math.min(limit, 500)).toArray(),
    db.collection(COLLECTION).countDocuments(query)
  ]);
  return { items, total };
}

async function getById(id) {
  const db = await getDB();
  return db.collection(COLLECTION).findOne({ _id: new ObjectId(id) });
}

async function updateStatus(id, status, userId = null, note = null) {
  const db = await getDB();
  const update = {
    $set: {
      status,
      acknowledgedByUserId: userId ? new ObjectId(userId) : null,
      analystNote: note || null,
      ...(status === 'resolved' || status === 'false_positive' ? { resolvedAt: new Date() } : {})
    }
  };
  return db.collection(COLLECTION).updateOne({ _id: new ObjectId(id) }, update);
}

async function getAlertCountByType(since) {
  const db = await getDB();
  return db.collection(COLLECTION).aggregate([
    { $match: { detectedAt: { $gte: since } } },
    { $group: { _id: '$type', count: { $sum: 1 } } }
  ]).toArray();
}

module.exports = { create, query, getById, updateStatus, getAlertCountByType };
