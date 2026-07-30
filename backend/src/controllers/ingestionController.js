const CaptureSession = require('../models/CaptureSession');
const FlowRecord = require('../models/FlowRecord');
const { runDetection } = require('../services/alertService');
const { emitFlowIngested } = require('../sockets/socketHandlers');

async function ingestFlows(req, res) {
  try {
    const { session, flows } = req.body;

    if (!session || !session.fileName) {
      return res.status(400).json({ error: 'Missing session info with fileName' });
    }

    const existing = await CaptureSession.findByFileName(session.fileName);
    if (existing) {
      return res.status(409).json({
        error: 'File already ingested',
        existingSession: existing
      });
    }

    const capturedAtStart = new Date(session.capturedAtStart);
    const capturedAtEnd = new Date(session.capturedAtEnd);
    const processedAt = new Date();
    const ingestionLagSeconds = (processedAt - capturedAtEnd) / 1000;

    const sessionDoc = {
      fileName: session.fileName,
      capturedFrom: session.capturedFrom || 'unknown',
      capturedAtStart,
      capturedAtEnd,
      packetCount: session.packetCount || 0,
      processedAt,
      ingestionLagSeconds: Math.round(ingestionLagSeconds * 10) / 10
    };

    const sessionResult = await CaptureSession.create(sessionDoc);

    const flowRecords = (flows || []).map(f => ({
      srcIp: f.srcIp,
      dstIp: f.dstIp,
      srcPort: f.srcPort,
      dstPort: f.dstPort,
      protocol: f.protocol || 'other',
      packetCount: f.packetCount || 1,
      byteCount: f.byteCount || 0,
      tcpFlagsObserved: f.tcpFlagsObserved || [],
      firstSeenAt: new Date(f.firstSeenAt),
      lastSeenAt: new Date(f.lastSeenAt),
      captureSessionId: sessionResult.insertedId
    }));

    const flowResult = await FlowRecord.insertBatch(flowRecords);

    emitFlowIngested({ sessionId: sessionResult.insertedId, flowCount: flowResult.insertedCount });

    runDetection(flowRecords).catch(err => console.error('Detection error after ingestion:', err));

    res.status(201).json({
      message: 'Ingestion successful',
      sessionId: sessionResult.insertedId,
      flowsInserted: flowResult.insertedCount,
      ingestionLagSeconds: sessionDoc.ingestionLagSeconds
    });
  } catch (err) {
    console.error('Ingestion error:', err);
    res.status(500).json({ error: 'Internal server error during ingestion' });
  }
}

module.exports = { ingestFlows };
