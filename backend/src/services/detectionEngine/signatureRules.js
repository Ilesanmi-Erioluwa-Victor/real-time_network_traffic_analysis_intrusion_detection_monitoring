const { getDB } = require('../../config/db');

const CONFIG = {
  PORT_SCAN_THRESHOLD: 20,
  PORT_SCAN_WINDOW_SECONDS: 60,
  SYN_FLOOD_THRESHOLD: 100,
  SYN_FLOOD_WINDOW_SECONDS: 30,
  ICMP_FLOOD_THRESHOLD: 50,
  ICMP_FLOOD_WINDOW_SECONDS: 30
};

let config = { ...CONFIG };

function updateConfig(overrides) {
  if (overrides.PORT_SCAN_THRESHOLD !== undefined) config.PORT_SCAN_THRESHOLD = overrides.PORT_SCAN_THRESHOLD;
  if (overrides.SYN_FLOOD_THRESHOLD !== undefined) config.SYN_FLOOD_THRESHOLD = overrides.SYN_FLOOD_THRESHOLD;
  if (overrides.ICMP_FLOOD_THRESHOLD !== undefined) config.ICMP_FLOOD_THRESHOLD = overrides.ICMP_FLOOD_THRESHOLD;
}

async function isWhitelisted(ip) {
  const db = await getDB();
  const entry = await db.collection('whitelistedIps').findOne({ ipAddress: ip });
  return !!entry;
}

async function isBlacklisted(ip) {
  const db = await getDB();
  const entry = await db.collection('blacklistedIps').findOne({ ipAddress: ip });
  return entry;
}

async function checkPortScan() {
  const db = await getDB();
  const since = new Date(Date.now() - config.PORT_SCAN_WINDOW_SECONDS * 1000);

  const results = await db.collection('flowRecords').aggregate([
    { $match: { firstSeenAt: { $gte: since } } },
    { $group: { _id: { srcIp: '$srcIp', dstIp: '$dstIp' }, distinctPorts: { $addToSet: '$dstPort' } } },
    { $project: { srcIp: '$_id.srcIp', dstIp: '$_id.dstIp', portCount: { $size: '$distinctPorts' } } },
    { $match: { portCount: { $gte: config.PORT_SCAN_THRESHOLD } } }
  ]).toArray();

  const alerts = [];
  for (const r of results) {
    if (await isWhitelisted(r.srcIp)) continue;
    alerts.push({
      type: 'port_scan',
      sourceIp: r.srcIp,
      targetIp: r.dstIp,
      severity: r.portCount >= config.PORT_SCAN_THRESHOLD * 2 ? 'critical' : 'high',
      ruleTriggered: `Source IP ${r.srcIp} contacted ${r.portCount} distinct ports on ${r.dstIp} within ${config.PORT_SCAN_WINDOW_SECONDS}s (threshold: ${config.PORT_SCAN_THRESHOLD})`
    });
  }
  return alerts;
}

async function checkSynFlood() {
  const db = await getDB();
  const since = new Date(Date.now() - config.SYN_FLOOD_WINDOW_SECONDS * 1000);

  const synFlows = await db.collection('flowRecords').aggregate([
    {
      $match: {
        firstSeenAt: { $gte: since },
        protocol: 'tcp',
        tcpFlagsObserved: { $in: ['SYN'] }
      }
    },
    {
      $group: {
        _id: { srcIp: '$srcIp', dstIp: '$dstIp', dstPort: '$dstPort' },
        synCount: { $sum: 1 },
        hasSynAck: { $max: { $cond: [{ $in: ['SYN-ACK', '$tcpFlagsObserved'] }, 1, 0] } },
        hasAck: { $max: { $cond: [{ $in: ['ACK', '$tcpFlagsObserved'] }, 1, 0] } }
      }
    },
    {
      $match: {
        synCount: { $gte: config.SYN_FLOOD_THRESHOLD },
        hasSynAck: 0,
        hasAck: 0
      }
    }
  ]).toArray();

  const alerts = [];
  for (const r of synFlows) {
    if (await isWhitelisted(r._id.srcIp)) continue;
    alerts.push({
      type: 'syn_flood',
      sourceIp: r._id.srcIp,
      targetIp: r._id.dstIp,
      targetPort: r._id.dstPort,
      severity: r.synCount >= config.SYN_FLOOD_THRESHOLD * 2 ? 'critical' : 'high',
      ruleTriggered: `Source IP ${r._id.srcIp} sent ${r.synCount} SYN packets to ${r._id.dstIp}:${r._id.dstPort} without completing handshake in ${config.SYN_FLOOD_WINDOW_SECONDS}s (threshold: ${config.SYN_FLOOD_THRESHOLD})`
    });
  }
  return alerts;
}

async function checkIcmpFlood() {
  const db = await getDB();
  const since = new Date(Date.now() - config.ICMP_FLOOD_WINDOW_SECONDS * 1000);

  const results = await db.collection('flowRecords').aggregate([
    { $match: { firstSeenAt: { $gte: since }, protocol: 'icmp' } },
    {
      $group: {
        _id: { srcIp: '$srcIp', dstIp: '$dstIp' },
        icmpCount: { $sum: '$packetCount' }
      }
    },
    { $match: { icmpCount: { $gte: config.ICMP_FLOOD_THRESHOLD } } }
  ]).toArray();

  const alerts = [];
  for (const r of results) {
    if (await isWhitelisted(r._id.srcIp)) continue;
    alerts.push({
      type: 'icmp_flood',
      sourceIp: r._id.srcIp,
      targetIp: r._id.dstIp,
      severity: r.icmpCount >= config.ICMP_FLOOD_THRESHOLD * 2 ? 'critical' : 'high',
      ruleTriggered: `Source IP ${r._id.srcIp} sent ${r.icmpCount} ICMP packets to ${r._id.dstIp} within ${config.ICMP_FLOOD_WINDOW_SECONDS}s (threshold: ${config.ICMP_FLOOD_THRESHOLD})`
    });
  }
  return alerts;
}

async function checkBlacklistedIps(flowBatch) {
  const alerts = [];
  const checkedIps = new Set();

  for (const flow of flowBatch) {
    const ipsToCheck = [flow.srcIp, flow.dstIp].filter(ip => !checkedIps.has(ip));
    for (const ip of ipsToCheck) {
      checkedIps.add(ip);
      const blacklisted = await isBlacklisted(ip);
      if (blacklisted) {
        if (await isWhitelisted(ip)) continue;
        alerts.push({
          type: 'blacklisted_ip',
          sourceIp: flow.srcIp,
          targetIp: flow.dstIp,
          severity: 'high',
          ruleTriggered: `IP ${ip} matched blacklisted entry: "${blacklisted.reason}"`
        });
      }
    }
  }
  return alerts;
}

async function checkSuspiciousPayload(flowBatch) {
  const alerts = [];
  for (const flow of flowBatch) {
    if (!flow.suspiciousPayload) continue;
    if (flow.srcPort === 443 || flow.dstPort === 443) continue;
    if (await isWhitelisted(flow.srcIp)) continue;
    alerts.push({
      type: 'suspicious_payload',
      sourceIp: flow.srcIp,
      targetIp: flow.dstIp,
      targetPort: flow.dstPort,
      severity: 'high',
      ruleTriggered: `Suspicious payload detected from ${flow.srcIp} to ${flow.dstIp}:${flow.dstPort} — ${flow.suspiciousPayload}`
    });
  }
  return alerts;
}

async function runSignatureDetection(flowBatch = []) {
  const alerts = [];
  const [portScan, synFlood, icmpFlood, blacklisted, suspiciousPayload] = await Promise.all([
    checkPortScan(),
    checkSynFlood(),
    checkIcmpFlood(),
    checkBlacklistedIps(flowBatch),
    checkSuspiciousPayload(flowBatch)
  ]);
  alerts.push(...portScan, ...synFlood, ...icmpFlood, ...blacklisted, ...suspiciousPayload);
  return alerts;
}

module.exports = { runSignatureDetection, updateConfig, CONFIG };
