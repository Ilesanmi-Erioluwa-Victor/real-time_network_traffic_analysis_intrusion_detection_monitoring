const Alert = require('../models/Alert');
const { runSignatureDetection } = require('./detectionEngine/signatureRules');
const { runAnomalyDetection } = require('./detectionEngine/anomalyDetection');
const { emitAlert } = require('../sockets/socketHandlers');

async function runDetection(flowBatch = []) {
  const allAlerts = [];

  try {
    const [signatureAlerts, anomalyAlerts] = await Promise.all([
      runSignatureDetection(flowBatch),
      runAnomalyDetection()
    ]);

    allAlerts.push(...signatureAlerts, ...anomalyAlerts);
  } catch (err) {
    console.error('Detection engine error:', err);
    return [];
  }

  const createdAlerts = [];
  for (const alertData of allAlerts) {
    try {
      const alert = await Alert.create(alertData);
      emitAlert(alert);
      createdAlerts.push(alert);
    } catch (err) {
      console.error('Failed to persist alert:', err);
    }
  }

  return createdAlerts;
}

module.exports = { runDetection };
