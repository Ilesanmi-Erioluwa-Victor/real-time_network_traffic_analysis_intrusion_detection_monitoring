const { Router } = require('express');
const { getAlerts, acknowledgeAlert, resolveAlert, markFalsePositive } = require('../controllers/alertController');
const { authenticateToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');

const router = Router();

router.get('/', authenticateToken, getAlerts);
router.patch('/:id/acknowledge', authenticateToken, requireRole('admin', 'analyst'), acknowledgeAlert);
router.patch('/:id/resolve', authenticateToken, requireRole('admin', 'analyst'), resolveAlert);
router.patch('/:id/false-positive', authenticateToken, requireRole('admin', 'analyst'), markFalsePositive);

module.exports = router;
