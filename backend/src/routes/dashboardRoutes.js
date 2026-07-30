const { Router } = require('express');
const { getTopTalkers, getIngestionHealth, getAlertSummary } = require('../controllers/dashboardController');
const { authenticateToken } = require('../middleware/auth');

const router = Router();

router.get('/top-talkers', authenticateToken, getTopTalkers);
router.get('/ingestion-health', authenticateToken, getIngestionHealth);
router.get('/alert-summary', authenticateToken, getAlertSummary);

module.exports = router;
