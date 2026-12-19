const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const config = require('./config');
const db = require('./db');
const { loadGeoJSON } = require('./geo');
const { runSeed } = require('./seed');
const { generalLimiter } = require('./middleware/rateLimit');

const authRoutes = require('./routes/auth');
const potholeRoutes = require('./routes/potholes');
const statsRoutes = require('./routes/stats');
const carRoutes = require('./routes/cars');
const contactRoutes = require('./routes/contact');
const adminRoutes = require('./routes/admin');

async function createApp() {
  await db.initDatabase();
  loadGeoJSON();
  // Auto-seed if DB is empty (handy for fresh installs & free-tier ephemeral hosts)
  await runSeed({ force: false });

  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: false }));

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (ESP32, curl, Postman, server-to-server)
        if (!origin) return callback(null, true);
        if (config.corsOrigin.includes('*') || config.corsOrigin.includes(origin)) {
          return callback(null, true);
        }
        // In development allow any localhost / 127.0.0.1 origin
        if (
          config.nodeEnv !== 'production' &&
          /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
        ) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(generalLimiter);

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'PotholeWatch India API',
      timestamp: new Date().toISOString(),
    });
  });

  // Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/potholes', potholeRoutes);
  app.use('/api', statsRoutes); // /api/stats and /api/states
  app.use('/api/cars', carRoutes);
  app.use('/api/contact', contactRoutes);
  app.use('/api/admin', adminRoutes);

  // 404 for unknown API routes
  app.use('/api/*', (req, res) => {
    res.status(404).json({ error: `API endpoint not found: ${req.method} ${req.originalUrl}` });
  });

  // Global error handler
  app.use((err, req, res, _next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
    if (err.message === 'Not allowed by CORS') {
      return res.status(403).json({ error: 'Origin not permitted by CORS policy.' });
    }
    console.error('[server] Unhandled error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}

if (require.main === module) {
  createApp()
    .then((app) => {
      app.listen(config.port, () => {
        console.log(`🚀 PotholeWatch India API running at http://localhost:${config.port}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}

module.exports = { createApp };
