const { Router } = require('express');
const { getAuditLogs } = require('../controllers/auditController');
const { authenticateToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');

const router = Router();

router.get('/', authenticateToken, requireRole('admin'), getAuditLogs);

module.exports = router;
