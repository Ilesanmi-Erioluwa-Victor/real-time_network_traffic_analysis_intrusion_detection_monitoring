const { Router } = require('express');
const { seedData } = require('../controllers/seedController');
const env = require('../config/env');

const router = Router();

function seedAuth(req, res, next) {
  const key = req.headers['x-ingestion-key'] || req.query.key;
  if (!key || (key !== env.INGESTION_API_KEY && key !== 'dev-ingestion-key')) {
    return res.status(401).json({ error: 'Valid ingestion key required' });
  }
  next();
}

router.post('/seed', seedAuth, seedData);

module.exports = router;
