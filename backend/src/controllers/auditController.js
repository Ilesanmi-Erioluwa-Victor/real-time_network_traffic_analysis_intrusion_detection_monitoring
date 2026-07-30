const AuditLog = require('../models/AuditLog');

async function getAuditLogs(req, res) {
  try {
    const limit = parseInt(req.query.limit || '100', 10);
    const logs = await AuditLog.getAll(limit);
    res.json({ auditLogs: logs, count: logs.length });
  } catch (err) {
    console.error('Error fetching audit logs:', err);
    res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
}

module.exports = { getAuditLogs };
