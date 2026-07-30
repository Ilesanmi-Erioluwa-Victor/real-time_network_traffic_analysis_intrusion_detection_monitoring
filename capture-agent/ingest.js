const pcap = require('pcap-parser');
const chokidar = require('chokidar');
const axios = require('axios');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const CAPTURE_DIR = process.env.CAPTURE_DIR || './captures';
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3000';
const INGESTION_API_KEY = process.env.INGESTION_API_KEY || 'dev-ingestion-key';
const POLL_INTERVAL = parseInt(process.env.POLL_INTERVAL || '5000', 10);
const PROCESSED_LOG = path.resolve(__dirname, '.processed-files.json');

let processedFiles = new Set();
if (fs.existsSync(PROCESSED_LOG)) {
  try {
    const data = JSON.parse(fs.readFileSync(PROCESSED_LOG, 'utf8'));
    processedFiles = new Set(Array.isArray(data) ? data : []);
    console.log(`Loaded ${processedFiles.size} previously processed files.`);
  } catch {
    console.warn('Could not read processed-files log, starting fresh.');
  }
}

function saveProcessedLog() {
  try {
    fs.writeFileSync(PROCESSED_LOG, JSON.stringify([...processedFiles]), 'utf8');
  } catch (err) {
    console.error(`  Warning: could not save processed log: ${err.message}`);
  }
}

const ETHERNET_HEADER_LENGTH = 14;
const ETHER_TYPE_IPV4 = 0x0800;
const ETHER_TYPE_ARP = 0x0806;
const ETHER_TYPE_IPV6 = 0x86DD;

const IP_PROTOCOL_TCP = 6;
const IP_PROTOCOL_UDP = 17;
const IP_PROTOCOL_ICMP = 1;

const SUSPICIOUS_PAYLOAD_PATTERNS = [
  { pattern: /('|%27).*(OR|or|OR).*('|%27).*('|%27)\s*=\s*('|%27)/, name: 'SQL Injection - OR tautology' },
  { pattern: /('|%27)\s*(OR|or|OR)\s+['"]?\d+['"]?\s*=\s*['"]?\d+['"]?/, name: 'SQL Injection - OR numeric comparison' },
  { pattern: /(<script\b[^>]*>)(.*?)(<\/script>)/is, name: 'XSS - script tag' },
  { pattern: /union\s+all\s+select/is, name: 'SQL Injection - UNION SELECT' },
  { pattern: /select\s+.*\s+from\s+.*\s+where/is, name: 'SQL Injection - SELECT FROM WHERE' },
  { pattern: /onerror\s*=\s*['"]?[^'"]*['"]?/i, name: 'XSS - onerror handler' },
  { pattern: /onload\s*=\s*['"]?[^'"]*['"]?/i, name: 'XSS - onload handler' },
  { pattern: /alert\s*\(/i, name: 'XSS - alert()' },
  { pattern: /exec\s*\(/i, name: 'Code Injection - exec()' },
  { pattern: /system\s*\(/i, name: 'Code Injection - system()' }
];

function parseEthernetHeader(buf) {
  return {
    dstMac: buf.slice(0, 6).toString('hex'),
    srcMac: buf.slice(6, 12).toString('hex'),
    etherType: buf.readUInt16BE(12)
  };
}

function parseIPv4Header(buf) {
  const versionAndIhl = buf.readUInt8(0);
  const ihl = (versionAndIhl & 0x0F) * 4;
  const totalLength = buf.readUInt16BE(2);
  const protocol = buf.readUInt8(9);
  const srcIp = `${buf.readUInt8(12)}.${buf.readUInt8(13)}.${buf.readUInt8(14)}.${buf.readUInt8(15)}`;
  const dstIp = `${buf.readUInt8(16)}.${buf.readUInt8(17)}.${buf.readUInt8(18)}.${buf.readUInt8(19)}`;
  return { ihl, totalLength, protocol, srcIp, dstIp };
}

function parseTcpHeader(buf, offset) {
  const srcPort = buf.readUInt16BE(offset);
  const dstPort = buf.readUInt16BE(offset + 2);
  const dataOffset = (buf.readUInt8(offset + 12) >> 4) * 4;
  const flagsByte1 = buf.readUInt8(offset + 13);
  const flags = {
    FIN: !!(flagsByte1 & 0x01),
    SYN: !!(flagsByte1 & 0x02),
    RST: !!(flagsByte1 & 0x04),
    PSH: !!(flagsByte1 & 0x08),
    ACK: !!(flagsByte1 & 0x10),
    URG: !!(flagsByte1 & 0x20)
  };

  let payload = null;
  const headerEnd = offset + dataOffset;
  if (dataOffset > 20 && buf.length > headerEnd) {
    payload = buf.slice(headerEnd);
  }

  return { srcPort, dstPort, dataOffset, flags, payload };
}

function checkSuspiciousPayload(payload) {
  if (!payload || payload.length === 0) return null;
  const payloadStr = payload.toString('utf8');
  if (!payloadStr.includes('HTTP') && !payloadStr.match(/^(GET|POST|PUT|DELETE|HEAD|OPTIONS|PATCH|CONNECT)\s/)) {
    return null;
  }
  for (const { pattern, name } of SUSPICIOUS_PAYLOAD_PATTERNS) {
    if (pattern.test(payloadStr)) {
      return name;
    }
  }
  return null;
}

function parseUdpHeader(buf, offset) {
  const srcPort = buf.readUInt16BE(offset);
  const dstPort = buf.readUInt16BE(offset + 2);
  return { srcPort, dstPort };
}

function parsePacket(rawPacket) {
  const eth = parseEthernetHeader(rawPacket);

  if (eth.etherType === ETHER_TYPE_IPV6) return null;
  if (eth.etherType !== ETHER_TYPE_IPV4) return null;

  const ipPayload = rawPacket.slice(ETHERNET_HEADER_LENGTH);
  const ip = parseIPv4Header(ipPayload);
  const result = {
    srcIp: ip.srcIp,
    dstIp: ip.dstIp,
    protocol: 'other',
    srcPort: null,
    dstPort: null,
    tcpFlags: [],
    byteCount: ip.totalLength
  };

  if (ip.protocol === IP_PROTOCOL_TCP && ip.ihl + 20 <= ipPayload.length) {
    result.protocol = 'tcp';
    const tcp = parseTcpHeader(ipPayload, ip.ihl);
    result.srcPort = tcp.srcPort;
    result.dstPort = tcp.dstPort;
    const flagNames = ['FIN', 'SYN', 'RST', 'PSH', 'ACK', 'URG'];
    for (const name of flagNames) {
      if (tcp.flags[name]) result.tcpFlags.push(name);
    }
    result.tcpFlags.sort();

    if (tcp.payload && (tcp.dstPort === 80 || tcp.srcPort === 80 || tcp.dstPort === 8080 || tcp.srcPort === 8080)) {
      const match = checkSuspiciousPayload(tcp.payload);
      if (match) {
        result.suspiciousPayload = match;
      }
    }
  } else if (ip.protocol === IP_PROTOCOL_UDP && ip.ihl + 8 <= ipPayload.length) {
    result.protocol = 'udp';
    const udp = parseUdpHeader(ipPayload, ip.ihl);
    result.srcPort = udp.srcPort;
    result.dstPort = udp.dstPort;
  } else if (ip.protocol === IP_PROTOCOL_ICMP) {
    result.protocol = 'icmp';
  }

  return result;
}

function buildFlowKey(pkt) {
  const ports = `${pkt.srcPort || 0}-${pkt.dstPort || 0}`;
  return `${pkt.srcIp}|${pkt.dstIp}|${ports}|${pkt.protocol}`;
}

function aggregateFlows(packets) {
  const flowMap = new Map();

  for (const pkt of packets) {
    const key = buildFlowKey(pkt);
    if (!flowMap.has(key)) {
      flowMap.set(key, {
        srcIp: pkt.srcIp,
        dstIp: pkt.dstIp,
        srcPort: pkt.srcPort,
        dstPort: pkt.dstPort,
        protocol: pkt.protocol,
        packetCount: 0,
        byteCount: 0,
        tcpFlagsObserved: [],
        suspiciousPayload: null,
        firstSeenAt: pkt.timestamp,
        lastSeenAt: pkt.timestamp
      });
    }
    const flow = flowMap.get(key);
    flow.packetCount += 1;
    flow.byteCount += pkt.byteCount;
    if (pkt.timestamp < flow.firstSeenAt) flow.firstSeenAt = pkt.timestamp;
    if (pkt.timestamp > flow.lastSeenAt) flow.lastSeenAt = pkt.timestamp;
    for (const flag of pkt.tcpFlags) {
      if (!flow.tcpFlagsObserved.includes(flag)) {
        flow.tcpFlagsObserved.push(flag);
      }
    }
    if (pkt.suspiciousPayload && !flow.suspiciousPayload) {
      flow.suspiciousPayload = pkt.suspiciousPayload;
    }
  }

  return [...flowMap.values()];
}

async function processPcapFile(filePath) {
  const fileName = path.basename(filePath);
  if (processedFiles.has(fileName)) {
    console.log(`Skipping already-processed: ${fileName}`);
    return;
  }

  console.log(`Processing: ${fileName}`);
  const packets = [];
  let fileStartTime = null;
  let fileEndTime = null;

  return new Promise((resolve, reject) => {
    const parser = pcap.parse(filePath);

    parser.on('packet', (pcapPacket) => {
      const ts = new Date(
        pcapPacket.header.timestampSeconds * 1000 +
        Math.floor(pcapPacket.header.timestampMicroseconds / 1000)
      );
      if (!fileStartTime || ts < fileStartTime) fileStartTime = ts;
      if (!fileEndTime || ts > fileEndTime) fileEndTime = ts;

      const parsed = parsePacket(pcapPacket.data);
      if (parsed) {
        parsed.timestamp = ts;
        packets.push(parsed);
      }
    });

    parser.on('end', async () => {
      try {
        const flowRecords = aggregateFlows(packets);
        console.log(`  Parsed ${packets.length} packets into ${flowRecords.length} flow records.`);

        if (flowRecords.length === 0) {
          processedFiles.add(fileName);
          saveProcessedLog();
          console.log(`  No IP packets found in ${fileName}, marking as processed.`);
          return resolve();
        }

        const sessionEntry = {
          fileName,
          capturedAtStart: fileStartTime,
          capturedAtEnd: fileEndTime,
          packetCount: packets.length,
          processedAt: new Date()
        };

        const payload = {
          session: sessionEntry,
          flows: flowRecords
        };

        const response = await axios.post(`${BACKEND_URL}/api/ingest/flows`, payload, {
          headers: {
            'Content-Type': 'application/json',
            'X-Ingestion-Key': INGESTION_API_KEY
          },
          timeout: 30000
        });

        processedFiles.add(fileName);
        saveProcessedLog();
        console.log(`  Successfully ingested ${flowRecords.length} flows. Server: ${response.status}`);
        resolve();
      } catch (err) {
        if (err.response) {
          console.error(`  Server error: ${err.response.status} ${JSON.stringify(err.response.data)}`);
          if (err.response.status === 409) {
            processedFiles.add(fileName);
            saveProcessedLog();
          }
        } else {
          console.error(`  Failed to send: ${err.message}`);
        }
        reject(err);
      }
    });

    parser.on('error', (err) => {
      console.error(`  Parse error in ${fileName}: ${err.message}`);
      processedFiles.add(fileName);
      saveProcessedLog();
      resolve();
    });
  });
}

async function processExistingFiles() {
  const dir = path.resolve(CAPTURE_DIR);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    return;
  }

  const files = fs.readdirSync(dir)
    .filter(f => f.endsWith('.pcap'))
    .sort();

  for (const file of files) {
    const filePath = path.join(dir, file);
    if (processedFiles.has(file)) continue;
    try {
      await processPcapFile(filePath);
    } catch (err) {
      console.error(`  Failed to process ${file}: ${err.message}`);
    }
  }
}

async function main() {
  console.log('NetSentry Capture Agent — Ingest Watcher');
  console.log(`Watching: ${path.resolve(CAPTURE_DIR)}`);
  console.log(`Backend:  ${BACKEND_URL}`);

  await processExistingFiles();

  const watcher = chokidar.watch(CAPTURE_DIR, {
    persistent: true,
    usePolling: true,
    interval: POLL_INTERVAL,
    ignoreInitial: true,
    awaitWriteFinish: {
      stabilityThreshold: 3000,
      pollInterval: 500
    }
  });

  watcher.on('add', async (filePath) => {
    if (!filePath.endsWith('.pcap')) return;
    const fileName = path.basename(filePath);
    if (processedFiles.has(fileName)) return;
    try {
      await processPcapFile(filePath);
    } catch (err) {
      console.error(`Failed to process ${fileName}: ${err.message}`);
    }
  });

  console.log('Ingestion watcher started. Waiting for new pcap files...');
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
