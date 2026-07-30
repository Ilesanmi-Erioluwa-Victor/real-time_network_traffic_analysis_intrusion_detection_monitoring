const express = require('express');
const http = require('http');
const cors = require('cors');
const env = require('./config/env');
const { connectDB, closeDB } = require('./config/db');
const { initSocketIO } = require('./sockets/socketHandlers');
const { apiLimiter } = require('./middleware/rateLimit');

const ingestionRoutes = require('./routes/ingestionRoutes');
const flowRoutes = require('./routes/flowRoutes');
const alertRoutes = require('./routes/alertRoutes');
const blacklistRoutes = require('./routes/blacklistRoutes');
const whitelistRoutes = require('./routes/whitelistRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const auditRoutes = require('./routes/auditRoutes');
const authRoutes = require('./routes/authRoutes');
const seedRoutes = require('./routes/seedRoutes');

const app = express();
const server = http.createServer(app);

initSocketIO(server);

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(apiLimiter);

app.use('/api/ingest', ingestionRoutes);
app.use('/api/flows', flowRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/blacklist', blacklistRoutes);
app.use('/api/whitelist', whitelistRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/audit-logs', auditRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/seed', seedRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

async function start() {
  try {
    await connectDB();
    server.listen(env.PORT, () => {
      console.log(`NetSentry backend running on port ${env.PORT}`);
      console.log(`Environment: ${env.NODE_ENV}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down...');
  await closeDB();
  server.close(() => process.exit(0));
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down...');
  await closeDB();
  server.close(() => process.exit(0));
});

start();
