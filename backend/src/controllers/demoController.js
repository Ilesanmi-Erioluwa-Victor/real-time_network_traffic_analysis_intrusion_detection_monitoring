const { getDB } = require('../config/db');

function randomIP(base) {
  return `${base}.${Math.floor(Math.random() * 254) + 1}`;
}

function ts(minutesAgo) {
  return new Date(Date.now() - minutesAgo * 60 * 1000);
}

async function seedDemo(req, res) {
  try {
    const db = await getDB();
    const ingestKey = req.headers['x-ingestion-key'];
    if (ingestKey !== process.env.INGESTION_API_KEY && ingestKey !== 'dev-ingestion-key') {
      return res.status(401).json({ error: 'Valid ingestion key required' });
    }

    const results = [];
    const sessions = [];

    // Session 1: Normal traffic
    const normalFlows = [];
    const hosts = ['192.168.1.10', '192.168.1.20', '192.168.1.30', '192.168.1.40', '192.168.1.50'];
    const services = [
      { ip: '8.8.8.8', port: 53, proto: 'udp' },
      { ip: '203.0.113.1', port: 80, proto: 'tcp' },
      { ip: '203.0.113.2', port: 443, proto: 'tcp' },
      { ip: '198.51.100.1', port: 25, proto: 'tcp' },
      { ip: '192.0.2.1', port: 3306, proto: 'tcp' }
    ];
    for (const host of hosts) {
      for (const svc of services) {
        normalFlows.push({
          srcIp: host, dstIp: svc.ip, srcPort: 40000 + Math.floor(Math.random() * 10000),
          dstPort: svc.port, protocol: svc.proto, packetCount: Math.floor(Math.random() * 10) + 1,
          byteCount: Math.floor(Math.random() * 5000) + 100,
          tcpFlagsObserved: svc.proto === 'tcp' ? ['SYN', 'ACK'] : [],
          firstSeenAt: ts(10), lastSeenAt: ts(9.5)
        });
      }
    }
    const s1 = { fileName: 'demo-normal.pcap', capturedAtStart: ts(10), capturedAtEnd: ts(9.5), packetCount: normalFlows.length, processedAt: new Date(), ingestionLagSeconds: 0 };
    await db.collection('captureSessions').insertOne(s1);
    const f1 = normalFlows.map(f => ({ ...f, captureSessionId: s1._id }));
    await db.collection('flowRecords').insertMany(f1);
    results.push({ session: 'demo-normal', flows: normalFlows.length });
    sessions.push(s1);

    // Session 2: Port scan
    const scanPorts = [22, 80, 443, 3306, 5432, 6379, 8080, 8443, 9000, 9200, 21, 25, 110, 143, 993, 389, 636, 1521, 1433, 5900, 5901, 27017, 11211, 12345, 31337];
    const scanFlows = scanPorts.map(p => ({
      srcIp: '10.0.0.99', dstIp: randomIP('10.0.0'), srcPort: 50000 + p,
      dstPort: p, protocol: 'tcp', packetCount: 1, byteCount: 60,
      tcpFlagsObserved: ['SYN'], firstSeenAt: ts(5), lastSeenAt: ts(4.9)
    }));
    const s2 = { fileName: 'demo-scan.pcap', capturedAtStart: ts(5), capturedAtEnd: ts(4.9), packetCount: scanFlows.length, processedAt: new Date(), ingestionLagSeconds: 0 };
    await db.collection('captureSessions').insertOne(s2);
    const f2 = scanFlows.map(f => ({ ...f, captureSessionId: s2._id }));
    await db.collection('flowRecords').insertMany(f2);
    results.push({ session: 'demo-scan', flows: scanFlows.length });
    sessions.push(s2);

    // Session 3: SYN flood
    const synFlows = [];
    for (let i = 0; i < 120; i++) {
      synFlows.push({
        srcIp: '10.0.0.200', dstIp: '192.168.1.1', srcPort: 60000 + i,
        dstPort: 80, protocol: 'tcp', packetCount: 1, byteCount: 40,
        tcpFlagsObserved: ['SYN'], firstSeenAt: ts(3), lastSeenAt: ts(2.9)
      });
    }
    const s3 = { fileName: 'demo-synflood.pcap', capturedAtStart: ts(3), capturedAtEnd: ts(2.9), packetCount: synFlows.length, processedAt: new Date(), ingestionLagSeconds: 0 };
    await db.collection('captureSessions').insertOne(s3);
    const f3 = synFlows.map(f => ({ ...f, captureSessionId: s3._id }));
    await db.collection('flowRecords').insertMany(f3);
    results.push({ session: 'demo-synflood', flows: synFlows.length });
    sessions.push(s3);

    // Session 4: ICMP flood
    const icmpFlows = [];
    for (let i = 0; i < 60; i++) {
      icmpFlows.push({
        srcIp: '10.0.0.77', dstIp: '192.168.1.1', srcPort: null, dstPort: null,
        protocol: 'icmp', packetCount: 1, byteCount: 84,
        tcpFlagsObserved: [], firstSeenAt: ts(2), lastSeenAt: ts(1.9)
      });
    }
    const s4 = { fileName: 'demo-icmpflood.pcap', capturedAtStart: ts(2), capturedAtEnd: ts(1.9), packetCount: icmpFlows.length, processedAt: new Date(), ingestionLagSeconds: 0 };
    await db.collection('captureSessions').insertOne(s4);
    const f4 = icmpFlows.map(f => ({ ...f, captureSessionId: s4._id }));
    await db.collection('flowRecords').insertMany(f4);
    results.push({ session: 'demo-icmpflood', flows: icmpFlows.length });
    sessions.push(s4);

    // Session 5: Suspicious payloads
    const suspiciousFlows = [
      { srcIp: '192.168.1.50', dstIp: '203.0.113.10', srcPort: 45000, dstPort: 80, protocol: 'tcp', packetCount: 2, byteCount: 350, tcpFlagsObserved: ['PSH', 'ACK'], suspiciousPayload: "SQL Injection - OR tautology", firstSeenAt: ts(1), lastSeenAt: ts(0.9) },
      { srcIp: '192.168.1.50', dstIp: '203.0.113.10', srcPort: 45001, dstPort: 80, protocol: 'tcp', packetCount: 2, byteCount: 320, tcpFlagsObserved: ['PSH', 'ACK'], suspiciousPayload: "XSS - script tag", firstSeenAt: ts(1), lastSeenAt: ts(0.9) },
      { srcIp: '192.168.1.50', dstIp: '203.0.113.10', srcPort: 45002, dstPort: 80, protocol: 'tcp', packetCount: 2, byteCount: 280, tcpFlagsObserved: ['PSH', 'ACK'], suspiciousPayload: "SQL Injection - UNION SELECT", firstSeenAt: ts(1), lastSeenAt: ts(0.9) }
    ];
    const s5 = { fileName: 'demo-suspicious.pcap', capturedAtStart: ts(1), capturedAtEnd: ts(0.9), packetCount: suspiciousFlows.length, processedAt: new Date(), ingestionLagSeconds: 0 };
    await db.collection('captureSessions').insertOne(s5);
    const f5 = suspiciousFlows.map(f => ({ ...f, captureSessionId: s5._id }));
    await db.collection('flowRecords').insertMany(f5);
    results.push({ session: 'demo-suspicious', flows: suspiciousFlows.length });
    sessions.push(s5);

    res.json({ message: 'Demo data seeded successfully', sessions: results, totalFlows: results.reduce((s, r) => s + r.flows, 0) });
  } catch (err) {
    console.error('Demo seed error:', err);
    res.status(500).json({ error: 'Failed to seed demo data', detail: err.message });
  }
}

module.exports = { seedDemo };
