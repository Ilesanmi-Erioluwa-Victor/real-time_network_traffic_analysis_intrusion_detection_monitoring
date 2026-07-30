const Alert = require('../models/Alert');
const AuditLog = require('../models/AuditLog');

async function getAlerts(req, res) {
  try {
    const filters = {};
    if (req.query.type) filters.type = req.query.type;
    if (req.query.severity) filters.severity = req.query.severity;
    if (req.query.status) filters.status = req.query.status;
    if (req.query.sourceIp) filters.sourceIp = req.query.sourceIp;
    const limit = Math.min(parseInt(req.query.limit || '20', 10), 200);
    const skip = parseInt(req.query.skip || '0', 10);

    const { items, total } = await Alert.query(filters, limit, skip);
    res.json({ alerts: items, count: items.length, total, skip, limit });
  } catch (err) {
    console.error('Error fetching alerts:', err);
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
}

async function acknowledgeAlert(req, res) {
  try {
    const alert = await Alert.getById(req.params.id);
    if (!alert) return res.status(404).json({ error: 'Alert not found' });
    await Alert.updateStatus(req.params.id, 'acknowledged', req.user?.userId);
    await AuditLog.logAction(req.user?.userId, 'alert_acknowledged', 'alert', req.params.id);
    res.json({ message: 'Alert acknowledged' });
  } catch (err) {
    console.error('Error acknowledging alert:', err);
    res.status(500).json({ error: 'Failed to acknowledge alert' });
  }
}

async function resolveAlert(req, res) {
  try {
    const alert = await Alert.getById(req.params.id);
    if (!alert) return res.status(404).json({ error: 'Alert not found' });
    const { note } = req.body;
    await Alert.updateStatus(req.params.id, 'resolved', req.user?.userId, note);
    await AuditLog.logAction(req.user?.userId, 'alert_resolved', 'alert', req.params.id, { note });
    res.json({ message: 'Alert resolved' });
  } catch (err) {
    console.error('Error resolving alert:', err);
    res.status(500).json({ error: 'Failed to resolve alert' });
  }
}

async function markFalsePositive(req, res) {
  try {
    const alert = await Alert.getById(req.params.id);
    if (!alert) return res.status(404).json({ error: 'Alert not found' });
    const { note } = req.body;
    await Alert.updateStatus(req.params.id, 'false_positive', req.user?.userId, note);
    await AuditLog.logAction(req.user?.userId, 'alert_false_positive', 'alert', req.params.id, { note });
    res.json({ message: 'Alert marked as false positive' });
  } catch (err) {
    console.error('Error marking false positive:', err);
    res.status(500).json({ error: 'Failed to mark false positive' });
  }
}

module.exports = { getAlerts, acknowledgeAlert, resolveAlert, markFalsePositive };
