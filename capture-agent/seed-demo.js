const axios = require('axios');
require('dotenv').config();

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3000';
const INGESTION_API_KEY = process.env.INGESTION_API_KEY || 'dev-ingestion-key';

function randomIP(base) {
  return `${base}.${Math.floor(Math.random() * 254) + 1}`;
}

function ts(minutesAgo) {
  return new Date(Date.now() - minutesAgo * 60 * 1000).toISOString();
}

const SUSPICIOUS_PAYLOADS = [
  { payload: "GET /search?q=test'+OR+'1'%3D'1 HTTP/1.1", match: "SQL Injection - OR tautology" },
  { payload: "POST /login HTTP/1.1\nusername=admin&password=' OR '1'='1", match: "SQL Injection - OR tautology" },
  { payload: "GET /profile?user=<script>alert('xss')</script> HTTP/1.1", match: "XSS - script tag" }
];

async function seedDemoData() {
  console.log('Seeding demo data to', BACKEND_URL);
  let totalFlows = 0;

  // Session 1: Normal traffic (10 min ago)
  console.log('\n--- Session 1: Normal traffic ---');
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

  try {
    const r1 = await axios.post(`${BACKEND_URL}/api/ingest/flows`,
      { session: { fileName: 'demo-normal.pcap', capturedAtStart: ts(10), capturedAtEnd: ts(9.5), packetCount: normalFlows.length }, flows: normalFlows },
      { headers: { 'X-Ingestion-Key': INGESTION_API_KEY }, timeout: 15000 });
    totalFlows += normalFlows.length;
    console.log(`  ${normalFlows.length} flows inserted`);
  } catch (e) { console.error('  Session 1 failed:', e.response?.status, e.response?.data?.error || e.message); }

  // Session 2: Port scan (5 min ago)
  console.log('\n--- Session 2: Port scan ---');
  const scanFlows = [];
  const scanPorts = [22, 80, 443, 3306, 5432, 6379, 8080, 8443, 9000, 9200, 21, 25, 110, 143, 993, 389, 636, 1521, 1433, 5900, 5901, 27017, 11211, 12345, 31337];

  for (const port of scanPorts) {
    scanFlows.push({
      srcIp: '10.0.0.99', dstIp: randomIP('10.0.0'), srcPort: 50000 + port,
      dstPort: port, protocol: 'tcp', packetCount: 1, byteCount: 60,
      tcpFlagsObserved: ['SYN'], firstSeenAt: ts(5), lastSeenAt: ts(4.9)
    });
  }

  try {
    const r2 = await axios.post(`${BACKEND_URL}/api/ingest/flows`,
      { session: { fileName: 'demo-scan.pcap', capturedAtStart: ts(5), capturedAtEnd: ts(4.9), packetCount: scanFlows.length }, flows: scanFlows },
      { headers: { 'X-Ingestion-Key': INGESTION_API_KEY }, timeout: 15000 });
    totalFlows += scanFlows.length;
    console.log(`  ${scanFlows.length} flows inserted (port scan)`);
  } catch (e) { console.error('  Session 2 failed:', e.response?.status, e.response?.data?.error || e.message); }

  // Session 3: SYN flood (3 min ago)
  console.log('\n--- Session 3: SYN flood ---');
  const synFlows = [];
  for (let i = 0; i < 120; i++) {
    synFlows.push({
      srcIp: '10.0.0.200', dstIp: '192.168.1.1', srcPort: 60000 + i,
      dstPort: 80, protocol: 'tcp', packetCount: 1, byteCount: 40,
      tcpFlagsObserved: ['SYN'], firstSeenAt: ts(3), lastSeenAt: ts(2.9)
    });
  }

  try {
    const r3 = await axios.post(`${BACKEND_URL}/api/ingest/flows`,
      { session: { fileName: 'demo-synflood.pcap', capturedAtStart: ts(3), capturedAtEnd: ts(2.9), packetCount: synFlows.length }, flows: synFlows },
      { headers: { 'X-Ingestion-Key': INGESTION_API_KEY }, timeout: 15000 });
    totalFlows += synFlows.length;
    console.log(`  ${synFlows.length} flows inserted (SYN flood)`);
  } catch (e) { console.error('  Session 3 failed:', e.response?.status, e.response?.data?.error || e.message); }

  // Session 4: ICMP flood (2 min ago)
  console.log('\n--- Session 4: ICMP flood ---');
  const icmpFlows = [];
  for (let i = 0; i < 60; i++) {
    icmpFlows.push({
      srcIp: '10.0.0.77', dstIp: '192.168.1.1', srcPort: null, dstPort: null,
      protocol: 'icmp', packetCount: 1, byteCount: 84,
      tcpFlagsObserved: [], firstSeenAt: ts(2), lastSeenAt: ts(1.9)
    });
  }

  try {
    const r4 = await axios.post(`${BACKEND_URL}/api/ingest/flows`,
      { session: { fileName: 'demo-icmpflood.pcap', capturedAtStart: ts(2), capturedAtEnd: ts(1.9), packetCount: icmpFlows.length }, flows: icmpFlows },
      { headers: { 'X-Ingestion-Key': INGESTION_API_KEY }, timeout: 15000 });
    totalFlows += icmpFlows.length;
    console.log(`  ${icmpFlows.length} flows inserted (ICMP flood)`);
  } catch (e) { console.error('  Session 4 failed:', e.response?.status, e.response?.data?.error || e.message); }

  // Session 5: Suspicious HTTP payloads (1 min ago)
  console.log('\n--- Session 5: Suspicious HTTP payloads ---');
  const suspectFlows = [];
  for (const s of SUSPICIOUS_PAYLOADS) {
    suspectFlows.push({
      srcIp: '192.168.1.50', dstIp: '203.0.113.10', srcPort: 45000,
      dstPort: 80, protocol: 'tcp', packetCount: 2, byteCount: s.payload.length + 200,
      tcpFlagsObserved: ['PSH', 'ACK'], suspiciousPayload: s.match,
      firstSeenAt: ts(1), lastSeenAt: ts(0.9)
    });
  }

  try {
    const r5 = await axios.post(`${BACKEND_URL}/api/ingest/flows`,
      { session: { fileName: 'demo-suspicious.pcap', capturedAtStart: ts(1), capturedAtEnd: ts(0.9), packetCount: suspectFlows.length }, flows: suspectFlows },
      { headers: { 'X-Ingestion-Key': INGESTION_API_KEY }, timeout: 15000 });
    totalFlows += suspectFlows.length;
    console.log(`  ${suspectFlows.length} flows inserted (suspicious payload)`);
  } catch (e) { console.error('  Session 5 failed:', e.response?.status, e.response?.data?.error || e.message); }

  console.log(`\n✅ Done! Total: ${totalFlows} flows sent.`);
  console.log('Refresh your dashboard to see the data.');
  console.log('\nAlerts will fire automatically via detection engine after each batch.');
}

seedDemoData().catch(err => {
  console.error('Fatal:', err.message);
  process.exit(1);
});
