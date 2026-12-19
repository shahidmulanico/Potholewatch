const jwt = require('jsonwebtoken');
const config = require('../config');
const db = require('../db');

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }
  const token = header.slice(7).trim();
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const user = db.get(
      'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
      [payload.sub]
    );
    if (!user) {
      return res.status(401).json({ error: 'Account not found. Please log in again.' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session token. Please log in again.' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  next();
}

function requireCarApiKey(req, res, next) {
  const apiKey = (req.headers['x-api-key'] || '').toString().trim();
  if (!apiKey) {
    return res.status(401).json({ error: 'Missing x-api-key header.' });
  }
  const car = db.get(
    'SELECT id, user_id, name, device_id, api_key, created_at FROM cars WHERE api_key = ?',
    [apiKey]
  );
  if (!car) {
    return res.status(401).json({ error: 'Invalid API key. Register your car on PotholeWatch India to get a valid key.' });
  }
  req.car = car;
  next();
}

module.exports = {
  signToken,
  requireAuth,
  requireAdmin,
  requireCarApiKey,
};
