const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { signToken, requireAuth } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimit');
const {
  isValidEmail,
  isNonEmptyString,
  generateApiKey,
  sanitizeText,
} = require('../utils/validators');

const router = express.Router();

// POST /api/auth/register
router.post('/register', authLimiter, async (req, res) => {
  try {
    const name = sanitizeText(req.body.name);
    const email = sanitizeText(req.body.email).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const carName = sanitizeText(req.body.carName || req.body.car_name);
    const deviceId = sanitizeText(req.body.deviceId || req.body.device_id);

    if (!isNonEmptyString(name, 2, 100)) {
      return res.status(400).json({ error: 'Please enter your full name (2-100 characters).' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 6 || password.length > 128) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }
    if (!isNonEmptyString(carName, 2, 100)) {
      return res.status(400).json({ error: 'Please enter your robot car name or model.' });
    }
    if (!isNonEmptyString(deviceId, 2, 80)) {
      return res.status(400).json({ error: 'Please enter a device ID (e.g., ESP32-PANVEL-01).' });
    }

    const existing = db.get('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const apiKey = generateApiKey();

    const created = db.transaction(() => {
      const userResult = db.run(
        'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
        [name, email, passwordHash, 'user'],
        { persist: false }
      );
      const userId = userResult.lastInsertRowid;

      const carResult = db.run(
        'INSERT INTO cars (user_id, name, device_id, api_key) VALUES (?, ?, ?, ?)',
        [userId, carName, deviceId, apiKey],
        { persist: false }
      );
      const carId = carResult.lastInsertRowid;

      return { userId, carId };
    });

    const user = db.get(
      'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
      [created.userId]
    );
    const car = db.get(
      'SELECT id, user_id, name, device_id, api_key, created_at FROM cars WHERE id = ?',
      [created.carId]
    );

    const token = signToken(user);
    return res.status(201).json({
      message: 'Account created and robot car registered successfully.',
      token,
      user,
      car,
      cars: [car],
    });
  } catch (err) {
    console.error('[auth/register] error:', err);
    return res.status(500).json({ error: 'Unable to register account right now. Please try again.' });
  }
});

// POST /api/auth/login
router.post('/login', authLimiter, async (req, res) => {
  try {
    const email = sanitizeText(req.body.email).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ error: 'Please enter both email and password.' });
    }

    const userRow = db.get(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?',
      [email]
    );
    if (!userRow) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const match = await bcrypt.compare(password, userRow.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      role: userRow.role,
      created_at: userRow.created_at,
    };
    const cars = db.all(
      'SELECT id, user_id, name, device_id, api_key, created_at FROM cars WHERE user_id = ? ORDER BY created_at DESC',
      [user.id]
    );
    const token = signToken(user);

    return res.json({
      message: 'Logged in successfully.',
      token,
      user,
      cars,
    });
  } catch (err) {
    console.error('[auth/login] error:', err);
    return res.status(500).json({ error: 'Unable to log in right now. Please try again.' });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  const cars = db.all(
    'SELECT id, user_id, name, device_id, api_key, created_at FROM cars WHERE user_id = ? ORDER BY created_at DESC',
    [req.user.id]
  );
  return res.json({ user: req.user, cars });
});

module.exports = router;
