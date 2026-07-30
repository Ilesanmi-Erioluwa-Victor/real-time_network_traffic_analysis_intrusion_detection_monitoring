const WhitelistedIp = require('../models/WhitelistedIp');
const BlacklistedIp = require('../models/BlacklistedIp');
const AuditLog = require('../models/AuditLog');

async function getWhitelist(req, res) {
  try {
    const ips = await WhitelistedIp.getAll();
    res.json({ whitelistedIps: ips });
  } catch (err) {
    console.error('Error fetching whitelist:', err);
    res.status(500).json({ error: 'Failed to fetch whitelist' });
  }
}

async function addToWhitelist(req, res) {
  try {
    const { ipAddress, reason } = req.body;
    if (!ipAddress) return res.status(400).json({ error: 'ipAddress is required' });

    const existing = await WhitelistedIp.findByIp(ipAddress);
    if (existing) return res.status(409).json({ error: 'IP already whitelisted' });

    const conflict = await WhitelistedIp.checkConflict(ipAddress);
    if (conflict.conflict) {
      return res.status(409).json({
        error: 'IP is also blacklisted. Whitelist will take precedence, but resolve the conflict.',
        conflict: true
      });
    }

    const result = await WhitelistedIp.create({
      ipAddress,
      reason,
      addedByUserId: req.user?.userId
    });

    await AuditLog.logAction(req.user?.userId, 'ip_whitelisted', 'whitelistedIp', result.insertedId, { ipAddress, reason });

    res.status(201).json({ message: 'IP whitelisted', id: result.insertedId });
  } catch (err) {
    console.error('Error whitelisting IP:', err);
    res.status(500).json({ error: 'Failed to whitelist IP' });
  }
}

async function removeFromWhitelist(req, res) {
  try {
    const result = await WhitelistedIp.remove(req.params.id);
    if (result.deletedCount === 0) return res.status(404).json({ error: 'Entry not found' });
    await AuditLog.logAction(req.user?.userId, 'ip_unwhitelisted', 'whitelistedIp', req.params.id);
    res.json({ message: 'IP removed from whitelist' });
  } catch (err) {
    console.error('Error removing from whitelist:', err);
    res.status(500).json({ error: 'Failed to remove from whitelist' });
  }
}

module.exports = { getWhitelist, addToWhitelist, removeFromWhitelist };
