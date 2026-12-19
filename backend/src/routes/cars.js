const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { isNonEmptyString, generateApiKey, sanitizeText } = require('../utils/validators');

const router = express.Router();

// GET /api/cars — list authenticated user's cars with pothole stats
router.get('/', requireAuth, (req, res) => {
  try {
    const cars = db.all(
      `SELECT
         c.id,
         c.user_id,
         c.name,
         c.device_id,
         c.api_key,
         c.created_at,
         COUNT(p.id) AS pothole_count,
         MAX(p.created_at) AS last_upload_at
       FROM cars c
       LEFT JOIN potholes p ON p.car_id = c.id
       WHERE c.user_id = ?
       GROUP BY c.id
       ORDER BY c.created_at DESC`,
      [req.user.id]
    );

    return res.json({ cars });
  } catch (err) {
    console.error('[cars GET] error:', err);
    return res.status(500).json({ error: 'Failed to load your cars.' });
  }
});

// POST /api/cars — register an additional robot car for this user
router.post('/', requireAuth, (req, res) => {
  try {
    const name = sanitizeText(req.body.name || req.body.carName);
    const deviceId = sanitizeText(req.body.deviceId || req.body.device_id);

    if (!isNonEmptyString(name, 2, 100)) {
      return res.status(400).json({ error: 'Please enter a valid car name or model.' });
    }
    if (!isNonEmptyString(deviceId, 2, 80)) {
      return res.status(400).json({ error: 'Please enter a valid device ID.' });
    }

    const apiKey = generateApiKey();
    const result = db.run(
      'INSERT INTO cars (user_id, name, device_id, api_key) VALUES (?, ?, ?, ?)',
      [req.user.id, name, deviceId, apiKey]
    );

    const car = db.get(
      `SELECT id, user_id, name, device_id, api_key, created_at, 0 AS pothole_count, NULL AS last_upload_at
       FROM cars WHERE id = ?`,
      [result.lastInsertRowid]
    );

    return res.status(201).json({
      message: 'Robot car added with a new API key.',
      car,
    });
  } catch (err) {
    console.error('[cars POST] error:', err);
    return res.status(500).json({ error: 'Failed to add car.' });
  }
});

// GET /api/cars/potholes — list all potholes uploaded by the logged-in user's cars
router.get('/potholes', requireAuth, (req, res) => {
  try {
    const potholes = db.all(
      `SELECT
         p.id,
         p.car_id,
         p.latitude,
         p.longitude,
         p.state,
         p.status,
         p.photo_url,
         p.recorded_at,
         p.created_at,
         c.name AS car_name,
         c.device_id AS device_id
       FROM potholes p
       INNER JOIN cars c ON p.car_id = c.id
       WHERE c.user_id = ?
       ORDER BY p.created_at DESC, p.id DESC
       LIMIT 500`,
      [req.user.id]
    );

    // Group upload history by date + car
    const historyMap = new Map();
    for (const p of potholes) {
      const day = (p.created_at || p.recorded_at || '').slice(0, 10);
      const key = `${day}::${p.car_id}`;
      if (!historyMap.has(key)) {
        historyMap.set(key, {
          date: day,
          car_id: p.car_id,
          car_name: p.car_name,
          device_id: p.device_id,
          count: 0,
          latest_state: p.state,
        });
      }
      historyMap.get(key).count += 1;
    }

    return res.json({
      potholes,
      history: Array.from(historyMap.values()),
    });
  } catch (err) {
    console.error('[cars/potholes GET] error:', err);
    return res.status(500).json({ error: 'Failed to load upload history.' });
  }
});

module.exports = router;
