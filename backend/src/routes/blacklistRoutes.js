const { Router } = require('express');
const { getBlacklist, addToBlacklist, removeFromBlacklist } = require('../controllers/blacklistController');
const { authenticateToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');

const router = Router();

router.get('/', authenticateToken, requireRole('admin', 'analyst'), getBlacklist);
router.post('/', authenticateToken, requireRole('admin'), addToBlacklist);
router.delete('/:id', authenticateToken, requireRole('admin'), removeFromBlacklist);

module.exports = router;
