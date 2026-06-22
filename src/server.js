const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');

const { loadUser } = require('./middleware/auth');
const { notFound, errorHandler } = require('./middleware/errors');

const authRoutes = require('./routes/auth');
const shipmentRoutes = require('./routes/shipments');
const adminRoutes = require('./routes/admin');
const invoiceRoutes = require('./routes/invoice');

const app = express();

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(loadUser);

// Static frontend
app.use(express.static(path.join(__dirname, '..', 'public')));

// API
app.use('/api/auth', authRoutes);
app.use('/api/shipments', shipmentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/shipments', invoiceRoutes);

// SPA fallback (Express 5-safe pattern)
app.use((req, res, next) => {
  if (req.method !== 'GET') return next();
  if (req.path.startsWith('/api/')) return next();
  if (path.extname(req.path)) return next();
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT;
app.listen(PORT, () => {
  console.log('[syedfreight] listening on port', PORT);
});
