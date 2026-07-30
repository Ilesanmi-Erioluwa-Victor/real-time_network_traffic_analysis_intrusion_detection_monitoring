const FlowRecord = require('../models/FlowRecord');

async function getFlows(req, res) {
  try {
    const filters = {};
    if (req.query.srcIp) filters.srcIp = req.query.srcIp;
    if (req.query.dstIp) filters.dstIp = req.query.dstIp;
    if (req.query.protocol) filters.protocol = req.query.protocol;
    const limit = Math.min(parseInt(req.query.limit || '20', 10), 200);
    const skip = parseInt(req.query.skip || '0', 10);

    const { items, total } = await FlowRecord.query(filters, limit, skip);
    res.json({ flows: items, count: items.length, total, skip, limit });
  } catch (err) {
    console.error('Error fetching flows:', err);
    res.status(500).json({ error: 'Failed to fetch flows' });
  }
}

async function getRecentFlows(req, res) {
  try {
    const minutes = parseInt(req.query.minutes || '5', 10);
    const limit = parseInt(req.query.limit || '200', 10);
    const flows = await FlowRecord.getRecentFlows(minutes, limit);
    res.json({ flows, count: flows.length });
  } catch (err) {
    console.error('Error fetching recent flows:', err);
    res.status(500).json({ error: 'Failed to fetch recent flows' });
  }
}

module.exports = { getFlows, getRecentFlows };
