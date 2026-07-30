const { getDB } = require('../config/db');
const { ObjectId } = require('mongodb');

const COLLECTION = 'auditLogs';

async function logAction(actorUserId, action, targetType, targetId, details = {}) {
  const db = await getDB();
  const doc = {
    actorUserId: actorUserId ? new ObjectId(actorUserId) : null,
    action,
    targetType,
    targetId: targetId ? String(targetId) : null,
    timestamp: new Date(),
    details
  };
  return db.collection(COLLECTION).insertOne(doc);
}

async function getAll(limit = 100) {
  const db = await getDB();
  return db.collection(COLLECTION)
    .find()
    .sort({ timestamp: -1 })
    .limit(Math.min(limit, 500))
    .toArray();
}

module.exports = { logAction, getAll };
