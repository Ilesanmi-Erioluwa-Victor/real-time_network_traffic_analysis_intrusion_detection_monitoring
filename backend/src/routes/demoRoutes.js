const { Router } = require('express');
const { seedDemo } = require('../controllers/demoController');
const env = require('../config/env');

const router = Router();

function demoAuth(req, res, next) {
  const key = req.headers['x-ingestion-key'] || req.query.key;
  if (!key || (key !== env.INGESTION_API_KEY && key !== 'dev-ingestion-key')) {
    return res.status(401).json({ error: 'Valid ingestion key required' });
  }
  next();
}

router.post('/seed', demoAuth, seedDemo);

module.exports = router;
