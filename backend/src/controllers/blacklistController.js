const BlacklistedIp = require('../models/BlacklistedIp');
const WhitelistedIp = require('../models/WhitelistedIp');
const AuditLog = require('../models/AuditLog');

async function getBlacklist(req, res) {
  try {
    const ips = await BlacklistedIp.getAll();
    res.json({ blacklistedIps: ips });
  } catch (err) {
    console.error('Error fetching blacklist:', err);
    res.status(500).json({ error: 'Failed to fetch blacklist' });
  }
}

async function addToBlacklist(req, res) {
  try {
    const { ipAddress, reason } = req.body;
    if (!ipAddress) return res.status(400).json({ error: 'ipAddress is required' });

    const existing = await BlacklistedIp.findByIp(ipAddress);
    if (existing) return res.status(409).json({ error: 'IP already blacklisted' });

    const conflict = await WhitelistedIp.checkConflict(ipAddress);
    if (conflict.conflict) {
      return res.status(409).json({
        error: 'IP is also whitelisted. Whitelist takes precedence. Resolve the conflict first.',
        conflict: true
      });
    }

    const result = await BlacklistedIp.create({
      ipAddress,
      reason,
      addedByUserId: req.user?.userId
    });

    await AuditLog.logAction(req.user?.userId, 'ip_blacklisted', 'blacklistedIp', result.insertedId, { ipAddress, reason });

    res.status(201).json({ message: 'IP blacklisted', id: result.insertedId });
  } catch (err) {
    console.error('Error blacklisting IP:', err);
    res.status(500).json({ error: 'Failed to blacklist IP' });
  }
}

async function removeFromBlacklist(req, res) {
  try {
    const result = await BlacklistedIp.remove(req.params.id);
    if (result.deletedCount === 0) return res.status(404).json({ error: 'Entry not found' });
    await AuditLog.logAction(req.user?.userId, 'ip_unblacklisted', 'blacklistedIp', req.params.id);
    res.json({ message: 'IP removed from blacklist' });
  } catch (err) {
    console.error('Error removing from blacklist:', err);
    res.status(500).json({ error: 'Failed to remove from blacklist' });
  }
}

module.exports = { getBlacklist, addToBlacklist, removeFromBlacklist };
