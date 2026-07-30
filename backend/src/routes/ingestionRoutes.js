const { Router } = require('express');
const env = require('../config/env');
const { ingestFlows } = require('../controllers/ingestionController');
const { ingestionLimiter } = require('../middleware/rateLimit');

const router = Router();

function ingestionAuth(req, res, next) {
  const key = req.headers['x-ingestion-key'];
  if (!key || key !== env.INGESTION_API_KEY) {
    return res.status(401).json({ error: 'Invalid ingestion API key' });
  }
  next();
}

router.post('/flows', ingestionLimiter, ingestionAuth, ingestFlows);

module.exports = router;
