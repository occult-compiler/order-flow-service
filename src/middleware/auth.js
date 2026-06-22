const { verify } = require('../utils/jwt');
const { query } = require('../../config/db');

async function loadUser(req, _res, next) {
  const token = req.cookies && req.cookies.sf_token;
  if (!token) return next();
  const payload = verify(token);
  if (!payload) return next();
  const rows = await query(
    'SELECT id, name, business_name, email, role, phone FROM users WHERE id = ? LIMIT 1',
    [payload.uid]
  );
  if (rows[0]) req.user = rows[0];
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'auth_required' });
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'auth_required' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'admin_only' });
  next();
}

module.exports = { loadUser, requireAuth, requireAdmin };
