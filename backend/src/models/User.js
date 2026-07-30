const { getDB } = require('../config/db');
const { ObjectId } = require('mongodb');

const COLLECTION = 'users';

async function create(user) {
  const db = await getDB();
  const doc = {
    name: user.name,
    email: user.email,
    passwordHash: user.passwordHash,
    role: user.role || 'analyst',
    createdAt: new Date()
  };
  return db.collection(COLLECTION).insertOne(doc);
}

async function findByEmail(email) {
  const db = await getDB();
  return db.collection(COLLECTION).findOne({ email });
}

async function findById(id) {
  const db = await getDB();
  return db.collection(COLLECTION).findOne({ _id: new ObjectId(id) });
}

module.exports = { create, findByEmail, findById };
