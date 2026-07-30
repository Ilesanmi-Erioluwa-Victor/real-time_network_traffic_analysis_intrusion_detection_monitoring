const { getDB } = require('../../config/db');

const CONFIG = {
  ANOMALY_K: 3,
  MIN_SAMPLE_COUNT: 10,
  WINDOW_MINUTES: 10
};

let config = { ...CONFIG };

function updateConfig(overrides) {
  if (overrides.ANOMALY_K !== undefined) config.ANOMALY_K = overrides.ANOMALY_K;
  if (overrides.MIN_SAMPLE_COUNT !== undefined) config.MIN_SAMPLE_COUNT = overrides.MIN_SAMPLE_COUNT;
  if (overrides.WINDOW_MINUTES !== undefined) config.WINDOW_MINUTES = overrides.WINDOW_MINUTES;
}

function computeRollingStats(existing, newValue) {
  const prevCount = existing?.sampleCount || 0;
  const prevMean = existing?.rollingMean || 0;
  const prevM2 = existing?.m2 || 0;

  const count = prevCount + 1;
  const delta = newValue - prevMean;
  const newMean = prevMean + delta / count;
  const delta2 = newValue - newMean;
  const m2 = prevM2 + delta * delta2;

  const variance = count > 1 ? m2 / (count - 1) : 0;
  const stddev = Math.sqrt(variance);

  return { count, mean: newMean, m2, stddev };
}

async function getCurrentMetrics(hostIp) {
  const db = await getDB();
  const since = new Date(Date.now() - config.WINDOW_MINUTES * 60 * 1000);

  const flows = await db.collection('flowRecords')
    .find({ srcIp: hostIp, firstSeenAt: { $gte: since } })
    .toArray();

  const totalPackets = flows.reduce((sum, f) => sum + (f.packetCount || 0), 0);
  const totalBytes = flows.reduce((sum, f) => sum + (f.byteCount || 0), 0);

  const distinctPorts = new Set();
  for (const f of flows) {
    if (f.dstPort != null) distinctPorts.add(f.dstPort);
  }

  const windowMinutes = Math.max(1, config.WINDOW_MINUTES);
  return {
    packetsPerMinute: Math.round((totalPackets / windowMinutes) * 100) / 100,
    bytesPerMinute: Math.round((totalBytes / windowMinutes) * 100) / 100,
    distinctPortsContacted: distinctPorts.size
  };
}

async function runAnomalyDetection() {
  const db = await getDB();
  const since = new Date(Date.now() - config.WINDOW_MINUTES * 60 * 1000);

  const activeHosts = await db.collection('flowRecords')
    .distinct('srcIp', { firstSeenAt: { $gte: since } });

  const alerts = [];

  for (const hostIp of activeHosts) {
    const currentMetrics = await getCurrentMetrics(hostIp);

    for (const [metric, currentValue] of Object.entries(currentMetrics)) {
      const existing = await db.collection('baselineStats').findOne({ hostIp, metric });

      const stats = computeRollingStats(existing, currentValue);

      const baselineEntry = {
        hostIp,
        metric,
        rollingMean: stats.mean,
        rollingStdDev: stats.stddev,
        sampleCount: stats.count,
        windowStart: new Date(Date.now() - config.WINDOW_MINUTES * 60 * 1000),
        windowEnd: new Date(),
        m2: stats.m2
      };

      await db.collection('baselineStats').replaceOne(
        { hostIp, metric },
        { ...baselineEntry, updatedAt: new Date() },
        { upsert: true }
      );

      if (stats.count < config.MIN_SAMPLE_COUNT) {
        continue;
      }

      const threshold = stats.mean + config.ANOMALY_K * stats.stddev;
      if (stats.stddev > 0 && currentValue > threshold) {
        const deviationFactor = stats.stddev > 0
          ? Math.round(((currentValue - stats.mean) / stats.stddev) * 10) / 10
          : 0;

        alerts.push({
          type: 'anomalous_volume',
          sourceIp: hostIp,
          severity: deviationFactor >= config.ANOMALY_K * 2 ? 'critical' : 'medium',
          ruleTriggered: `Host ${hostIp} shows anomalous ${metric}: current=${currentValue}, mean=${Math.round(stats.mean * 100) / 100}, stddev=${Math.round(stats.stddev * 100) / 100}, deviation=${deviationFactor}σ (threshold: ${Math.round(threshold * 100) / 100}, k=${config.ANOMALY_K})`
        });
      }
    }
  }

  return alerts;
}

async function getBaselineStatus(hostIp) {
  const db = await getDB();
  const baselines = await db.collection('baselineStats').find({ hostIp }).toArray();

  if (baselines.length === 0) {
    return { hostIp, status: 'no_data', message: 'No baseline data yet' };
  }

  const allEstablished = baselines.every(b => b.sampleCount >= config.MIN_SAMPLE_COUNT);
  return {
    hostIp,
    status: allEstablished ? 'established' : 'establishing',
    baselines: baselines.map(b => ({
      metric: b.metric,
      sampleCount: b.sampleCount,
      isEstablished: b.sampleCount >= config.MIN_SAMPLE_COUNT
    }))
  };
}

module.exports = { runAnomalyDetection, getBaselineStatus, updateConfig, CONFIG };
