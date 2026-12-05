const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const express = require('express');
const fs = require('fs');
const cors = require('cors');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const morgan = require('morgan');
const compression = require('compression');

const connectDB = require('./config/db');
const apiRoutes = require('./routes/index');
const streamRoutes = require('./routes/streamRoutes');
const { getStreamSettings } = require('./utils/streamSecurity');
const errorHandler = require('./middlewares/errorMiddleware');
const { apiLimiter } = require('./middlewares/security');

// Initialize Express App
const app = express();
app.set('trust proxy', 1);

// High Speed Gzip/Deflate Compression
app.use(compression());

// Connect to Database
connectDB();

// -------------------------------------------------------------
// Security Middlewares
// -------------------------------------------------------------

// Secure HTTP headers
app.use(helmet({
  crossOriginResourcePolicy: false,
  contentSecurityPolicy: false,
}));

// Cross-Origin Resource Sharing
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Mount Stripe Webhooks (requires raw body handling)
const webhookRoutes = require('./routes/webhookRoutes');
app.use('/api/v1/webhooks', webhookRoutes);

// Body parsers with request size limits
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Data sanitization against NoSQL injection
app.use(mongoSanitize());

// Prevent HTTP parameter pollution
app.use(hpp());

// Mount Install Routes (After body parsers, before global notInstalled interceptor)
const installRoutes = require('./routes/installRoutes');
app.use('/api/v1/install', installRoutes);

// Global Install Interceptor for all other API routes
const installLockPath = path.join(__dirname, '../installed.lock');
app.use('/api', (req, res, next) => {
  if (process.env.IS_INSTALLED !== 'true' && !fs.existsSync(installLockPath)) {
    return res.status(503).json({ success: false, message: 'System is not installed yet. Please run the installer.', notInstalled: true });
  }
  next();
});

// Rate limiting
app.use('/api/v1/', apiLimiter);

// Development Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// -------------------------------------------------------------
// Serve Static Assets & Client Application
// -------------------------------------------------------------
// Assets with immutable caching
app.use('/assets', express.static(path.join(__dirname, '../public/assets'), {
  maxAge: '1y',
  immutable: true,
}));

// Restrict direct video file access
app.use(['/uploads/videos', '/uploads/video'], async (req, res, next) => {
  try {
    const settings = await getStreamSettings();
    if (settings?.videoProtection?.enabled !== false && settings?.videoProtection?.blockDirectAccess !== false) {
      return res.status(403).json({
        success: false,
        message: 'Direct video file access is forbidden. Please access media through authorized streaming playback.',
      });
    }
  } catch (err) {
    // Continue on settings lookup error
  }
  next();
});

// Uploads and default avatars
app.use('/uploads/images/avatars', express.static(path.join(__dirname, '../public/avatars'), {
  maxAge: '7d',
}));
app.use('/uploads', express.static(path.join(__dirname, '../public/uploads'), {
  maxAge: '7d',
  setHeaders: (res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; media-src 'self'; img-src 'self'");
  }
}));

// Fallback resolver for legacy upload paths
app.get('/uploads/:filename', (req, res, next) => {
  const filename = req.params.filename;
  if (!filename || filename.includes('..')) return next();
  const searchDirs = [
    path.join(__dirname, '../public/uploads/images/movies'),
    path.join(__dirname, '../public/uploads/images/series'),
    path.join(__dirname, '../public/uploads/images/actors'),
    path.join(__dirname, '../public/uploads/images'),
    path.join(__dirname, '../public/uploads/images/payments'),
    path.join(__dirname, '../public/uploads/videos'),
    path.join(__dirname, '../public/uploads/subtitles'),
  ];
  for (const dir of searchDirs) {
    const candidate = path.join(dir, filename);
    if (fs.existsSync(candidate) && !fs.statSync(candidate).isDirectory()) {
      return res.sendFile(candidate);
    }
  }
  next();
});

// Static files with no-cache for index.html (SPA handler injects initial settings)
app.use(express.static(path.join(__dirname, '../public'), {
  maxAge: '1d',
  index: false,
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    }
  },
}));

// Video stream route
app.use('/api/v1/stream', streamRoutes);

// Mount versioned REST API routes
app.use('/api/v1', apiRoutes);

// JSON 404 handler for unmatched API routes
app.all('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint ${req.method} ${req.originalUrl} not found`,
  });
});

// Dynamic Google XML Sitemap Generator
app.get('/sitemap.xml', async (req, res) => {
  try {
    const Movie = require('./models/Movie');
    const Series = require('./models/Series');
    const Settings = require('./models/Settings');

    const settings = await Settings.findOne().lean();
    const baseUrl = settings?.siteUrl?.replace(/\/$/, '') || `${req.protocol}://${req.get('host')}`;

    const [movies, series] = await Promise.all([
      Movie.find({}, 'slug updatedAt createdAt').lean(),
      Series.find({}, 'slug updatedAt createdAt').lean(),
    ]);

    const staticUrls = [
      { loc: `${baseUrl}/`, priority: '1.0', changefreq: 'daily' },
      { loc: `${baseUrl}/browse`, priority: '0.9', changefreq: 'daily' },
      { loc: `${baseUrl}/movies`, priority: '0.9', changefreq: 'daily' },
      { loc: `${baseUrl}/series`, priority: '0.9', changefreq: 'daily' },
      { loc: `${baseUrl}/shorts`, priority: '0.9', changefreq: 'daily' },
      { loc: `${baseUrl}/watchlist`, priority: '0.5', changefreq: 'monthly' },
      { loc: `${baseUrl}/terms`, priority: '0.3', changefreq: 'yearly' },
      { loc: `${baseUrl}/privacy`, priority: '0.3', changefreq: 'yearly' },
      { loc: `${baseUrl}/dmca`, priority: '0.3', changefreq: 'yearly' },
      { loc: `${baseUrl}/about`, priority: '0.4', changefreq: 'monthly' },
      { loc: `${baseUrl}/contact`, priority: '0.4', changefreq: 'monthly' },
    ];

    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;

    for (const page of staticUrls) {
      xml += `  <url>\n    <loc>${page.loc}</loc>\n    <changefreq>${page.changefreq}</changefreq>\n    <priority>${page.priority}</priority>\n  </url>\n`;
    }

    if (Array.isArray(settings?.customPages)) {
      for (const cp of settings.customPages) {
        if (cp.status === 'published' && cp.slug) {
          const lastMod = cp.updatedAt ? new Date(cp.updatedAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
          xml += `  <url>\n    <loc>${baseUrl}/page/${cp.slug}</loc>\n    <lastmod>${lastMod}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.5</priority>\n  </url>\n`;
        }
      }
    }

    for (const m of movies) {
      const slugOrId = m.slug || m._id;
      const lastMod = m.updatedAt ? new Date(m.updatedAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
      xml += `  <url>\n    <loc>${baseUrl}/movie/${slugOrId}</loc>\n    <lastmod>${lastMod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>\n`;
    }

    for (const s of series) {
      const slugOrId = s.slug || s._id;
      const lastMod = s.updatedAt ? new Date(s.updatedAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
      xml += `  <url>\n    <loc>${baseUrl}/series/${slugOrId}</loc>\n    <lastmod>${lastMod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>\n`;
    }

    xml += `</urlset>`;

    res.header('Content-Type', 'application/xml');
    res.header('Cache-Control', 'public, max-age=3600');
    res.status(200).send(xml);
  } catch (err) {
    console.error('Sitemap generation error:', err);
    res.status(500).send('Error generating sitemap');
  }
});

// Dynamic robots.txt Generator
app.get('/robots.txt', async (req, res) => {
  try {
    const Settings = require('./models/Settings');
    const settings = await Settings.findOne().lean();
    const baseUrl = settings?.siteUrl?.replace(/\/$/, '') || `${req.protocol}://${req.get('host')}`;

    let robotsTxt = settings?.robotsTxtContent;
    
    if (!robotsTxt) {
      robotsTxt = `User-agent: *\nAllow: /\n\nSitemap: ${baseUrl}/sitemap.xml`;
    }

    res.header('Content-Type', 'text/plain');
    res.status(200).send(robotsTxt);
  } catch (err) {
    res.status(500).send('Error generating robots.txt');
  }
});

// SPA Wildcard Route: Serves React SPA index.html with pre-injected settings
app.get('*', async (req, res) => {
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(404).json({ success: false, message: 'API endpoint not found' });
  }
  if (req.originalUrl.startsWith('/uploads/') || req.originalUrl.startsWith('/assets/')) {
    return res.status(404).type('text/plain').send('File not found');
  }

  try {
    const indexPath = path.join(__dirname, '../public/index.html');
    let html = fs.readFileSync(indexPath, 'utf8');

    const Settings = require('./models/Settings');
    const settings = await Settings.findOne().lean().catch(() => null);

    const isInstalled = process.env.IS_INSTALLED === 'true' || fs.existsSync(installLockPath);
    let injectedScripts = `<script>window.__INITIAL_IS_INSTALLED__ = ${isInstalled};`;

    if (settings) {
      const publicSettings = {
        siteName: settings.siteName,
        siteDescription: settings.siteDescription,
        siteUrl: settings.siteUrl,
        logoUrl: settings.logoUrl,
        faviconUrl: settings.faviconUrl,
        urlSlugMode: settings.urlSlugMode,
        isWhatsappSupportEnabled: !!settings.isWhatsappSupportEnabled,
        footerCopyright: settings.footerCopyright,
      };
      injectedScripts += ` window.__INITIAL_SETTINGS__ = ${JSON.stringify(publicSettings)};`;
    }
    injectedScripts += `</script>`;
    
    html = html.replace('</head>', `${injectedScripts}</head>`);

    res.setHeader('Content-Type', 'text/html; charset=UTF-8');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.send(html);
  } catch (err) {
    res.sendFile(path.join(__dirname, '../public/index.html'));
  }
});

// Centralized Error Handler Middleware
app.use(errorHandler);

// Start Server
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
  console.log(`API Base: http://localhost:${PORT}/api/v1`);
});

// Initialize Socket.io for Watch Party
const { Server } = require('socket.io');
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

io.on('connection', (socket) => {
  // console.log('Socket connected:', socket.id);

  socket.on('join_party', ({ roomId, user }) => {
    socket.join(roomId);
    socket.to(roomId).emit('user_joined', user);
  });

  socket.on('leave_party', ({ roomId, user }) => {
    socket.leave(roomId);
    socket.to(roomId).emit('user_left', user);
  });

  socket.on('party_play', ({ roomId, time }) => {
    socket.to(roomId).emit('party_play', { time });
  });

  socket.on('party_pause', ({ roomId, time }) => {
    socket.to(roomId).emit('party_pause', { time });
  });

  socket.on('party_seek', ({ roomId, time }) => {
    socket.to(roomId).emit('party_seek', { time });
  });

  socket.on('party_chat', ({ roomId, message, user }) => {
    io.to(roomId).emit('party_chat', { message, user, time: Date.now() });
  });

  socket.on('disconnect', () => {
    // console.log('Socket disconnected:', socket.id);
  });
});

// Handle unhandled promise rejections gracefully
process.on('unhandledRejection', (err) => {
  console.error(`[UnhandledRejection] Error: ${err.message}`);
});

module.exports = app;

