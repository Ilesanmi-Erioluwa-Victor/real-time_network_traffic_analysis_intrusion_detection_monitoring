const { Router } = require('express');
const { getFlows } = require('../controllers/flowController');
const { authenticateToken } = require('../middleware/auth');

const router = Router();

router.get('/', authenticateToken, getFlows);

module.exports = router;
