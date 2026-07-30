const FlowRecord = require('../models/FlowRecord');
const Alert = require('../models/Alert');
const CaptureSession = require('../models/CaptureSession');

async function getTopTalkers(req, res) {
  try {
    const range = parseInt(req.query.range || '60', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const talkers = await FlowRecord.getTopTalkers(range, limit);
    res.json({ topTalkers: talkers, rangeMinutes: range });
  } catch (err) {
    console.error('Error fetching top talkers:', err);
    res.status(500).json({ error: 'Failed to fetch top talkers' });
  }
}

async function getIngestionHealth(req, res) {
  try {
    const health = await CaptureSession.getIngestionHealth();
    res.json(health);
  } catch (err) {
    console.error('Error fetching ingestion health:', err);
    res.status(500).json({ error: 'Failed to fetch ingestion health' });
  }
}

async function getAlertSummary(req, res) {
  try {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const byType = await Alert.getAlertCountByType(since);
    res.json({ since, byType });
  } catch (err) {
    console.error('Error fetching alert summary:', err);
    res.status(500).json({ error: 'Failed to fetch alert summary' });
  }
}

module.exports = { getTopTalkers, getIngestionHealth, getAlertSummary };
