const { Router } = require('express');
const { getWhitelist, addToWhitelist, removeFromWhitelist } = require('../controllers/whitelistController');
const { authenticateToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');

const router = Router();

router.get('/', authenticateToken, requireRole('admin', 'analyst'), getWhitelist);
router.post('/', authenticateToken, requireRole('admin'), addToWhitelist);
router.delete('/:id', authenticateToken, requireRole('admin'), removeFromWhitelist);

module.exports = router;
