const { getDB } = require('../config/db');
const { ObjectId } = require('mongodb');

const COLLECTION = 'whitelistedIps';

async function create(entry) {
  const db = await getDB();
  const doc = {
    ipAddress: entry.ipAddress,
    reason: entry.reason || 'No reason provided',
    addedByUserId: entry.addedByUserId ? new ObjectId(entry.addedByUserId) : null,
    addedAt: new Date()
  };
  return db.collection(COLLECTION).insertOne(doc);
}

async function findByIp(ipAddress) {
  const db = await getDB();
  return db.collection(COLLECTION).findOne({ ipAddress });
}

async function getAll() {
  const db = await getDB();
  return db.collection(COLLECTION).find().sort({ addedAt: -1 }).toArray();
}

async function remove(id) {
  const db = await getDB();
  return db.collection(COLLECTION).deleteOne({ _id: new ObjectId(id) });
}

async function checkConflict(ipAddress) {
  const db = await getDB();
  const [blacklisted, whitelisted] = await Promise.all([
    db.collection('blacklistedIps').findOne({ ipAddress }),
    db.collection('whitelistedIps').findOne({ ipAddress })
  ]);
  if (blacklisted && whitelisted) {
    return { conflict: true, blacklisted, whitelisted };
  }
  return { conflict: false };
}

module.exports = { create, findByIp, getAll, remove, checkConflict };
