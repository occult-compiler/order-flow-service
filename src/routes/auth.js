const express = require('express');
const router = express.Router();
const { query } = require('../../config/db');
const { hashPassword, verifyPassword } = require('../utils/hash');
const { sign } = require('../utils/jwt');

const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

router.post('/register', async (req, res, next) => {
  try {
    const { name, businessName, email, password, phone } = req.body || {};
    if (!name || !email || !password || !businessName) {
      return res.status(400).json({ error: 'missing_fields', message: 'Business name, your name, email and password are all required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'weak_password', message: 'Password must be at least 6 characters' });
    }
    const existing = await query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
    if (existing.length) {
      return res.status(409).json({ error: 'email_taken', message: 'An account with this email already exists.' });
    }
    const hash = await hashPassword(password);
    const result = await query(
      'INSERT INTO users (name, business_name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, "merchant", ?)',
      [name, businessName, email, hash, phone || null]
    );
    const uid = result.insertId;
    const token = sign({ uid, role: 'merchant' });
    res.cookie('sf_token', token, COOKIE_OPTS);
    res.json({
      user: {
        id: uid,
        name,
        business_name: businessName,
        email,
        role: 'merchant',
        phone: phone || null,
      },
    });
  } catch (e) {
    next(e);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'missing_fields' });
    const rows = await query(
      'SELECT id, name, business_name, email, password_hash, role, phone FROM users WHERE email = ? LIMIT 1',
      [email]
    );
    const user = rows[0];
    if (!user) return res.status(401).json({ error: 'invalid_credentials', message: 'Invalid email or password' });
    const ok = await verifyPassword(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: 'invalid_credentials', message: 'Invalid email or password' });
    const token = sign({ uid: user.id, role: user.role });
    res.cookie('sf_token', token, COOKIE_OPTS);
    res.json({
      user: {
        id: user.id,
        name: user.name,
        business_name: user.business_name,
        email: user.email,
        role: user.role,
        phone: user.phone,
      },
    });
  } catch (e) {
    next(e);
  }
});

router.post('/logout', (_req, res) => {
  res.clearCookie('sf_token');
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  if (!req.user) return res.json({ user: null });
  res.json({ user: req.user });
});

module.exports = router;
