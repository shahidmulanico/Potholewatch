const express = require('express');
const db = require('../db');
const { detectState } = require('../geo');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { ALLOWED_ROLES } = require('../utils/validators');

const router = express.Router();

// City anchors across India for generating realistic random test potholes on land
const TEST_CITY_ANCHORS = [
  { city: 'Panvel', lat: 18.9894, lng: 73.1175 },
  { city: 'Pune', lat: 18.5204, lng: 73.8567 },
  { city: 'Nagpur', lat: 21.1458, lng: 79.0882 },
  { city: 'Kochi', lat: 9.9312, lng: 76.2673 },
  { city: 'Thiruvananthapuram', lat: 8.5241, lng: 76.9366 },
  { city: 'New Delhi', lat: 28.6139, lng: 77.209 },
  { city: 'Ahmedabad', lat: 23.0225, lng: 72.5714 },
  { city: 'Surat', lat: 21.1702, lng: 72.8311 },
  { city: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  { city: 'Hyderabad', lat: 17.385, lng: 78.4867 },
  { city: 'Chennai', lat: 13.0827, lng: 80.2707 },
  { city: 'Jaipur', lat: 26.9124, lng: 75.7873 },
  { city: 'Lucknow', lat: 26.8467, lng: 80.9462 },
  { city: 'Kolkata', lat: 22.5726, lng: 88.3639 },
  { city: 'Indore', lat: 22.7196, lng: 75.8577 },
  { city: 'Bhubaneswar', lat: 20.2961, lng: 85.8245 },
  { city: 'Guwahati', lat: 26.1445, lng: 91.7362 },
  { city: 'Chandigarh', lat: 30.7333, lng: 76.7794 },
  { city: 'Srinagar', lat: 34.0837, lng: 74.7973 },
  { city: 'Leh', lat: 34.1526, lng: 77.5771 },
  { city: 'Panaji', lat: 15.4909, lng: 73.8278 },
  { city: 'Patna', lat: 25.5941, lng: 85.1376 },
  { city: 'Dehradun', lat: 30.3165, lng: 78.0322 },
];

// All admin routes require authentication + admin role
router.use(requireAuth, requireAdmin);

// GET /api/admin/users
router.get('/users', (req, res) => {
  try {
    const users = db.all(
      `SELECT
         u.id,
         u.name,
         u.email,
         u.role,
         u.created_at,
         COUNT(DISTINCT c.id) AS car_count,
         COUNT(DISTINCT p.id) AS pothole_count
       FROM users u
       LEFT JOIN cars c ON c.user_id = u.id
       LEFT JOIN potholes p ON p.car_id = c.id
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    );
    return res.json({ users });
  } catch (err) {
    console.error('[admin/users GET] error:', err);
    return res.status(500).json({ error: 'Failed to load users.' });
  }
});

// PATCH /api/admin/users/:id/role
router.patch('/users/:id/role', (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const role = (req.body.role || '').toString().trim();

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid user ID.' });
    }
    if (!ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({ error: `Role must be one of: ${ALLOWED_ROLES.join(', ')}.` });
    }
    if (id === req.user.id && role !== 'admin') {
      return res.status(400).json({ error: 'You cannot remove your own admin role.' });
    }
    const existing = db.get('SELECT id FROM users WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'User not found.' });
    }

    db.run('UPDATE users SET role = ? WHERE id = ?', [role, id]);
    const updated = db.get('SELECT id, name, email, role, created_at FROM users WHERE id = ?', [id]);
    return res.json({ message: 'User role updated.', user: updated });
  } catch (err) {
    console.error('[admin/users PATCH] error:', err);
    return res.status(500).json({ error: 'Failed to update user role.' });
  }
});

// POST /api/admin/test-pothole — inserts a random pothole in India for testing
router.post('/test-pothole', (req, res) => {
  try {
    let anchor = TEST_CITY_ANCHORS[0];
    let lat = anchor.lat;
    let lng = anchor.lng;
    let state = 'Unknown';

    // Retry a few times so coastal cities (e.g. Kochi, Mumbai) stay on land
    for (let attempt = 0; attempt < 8; attempt++) {
      anchor = TEST_CITY_ANCHORS[Math.floor(Math.random() * TEST_CITY_ANCHORS.length)];
      lat = +(anchor.lat + (Math.random() - 0.5) * 0.04).toFixed(6);
      lng = +(anchor.lng + (Math.random() - 0.5) * 0.04).toFixed(6);
      state = detectState(lat, lng);
      if (state !== 'Unknown') break;
    }
    if (state === 'Unknown') {
      lat = anchor.lat;
      lng = anchor.lng;
      state = detectState(lat, lng);
    }

    const recordedAt = new Date().toISOString();

    const defaultCar = db.get('SELECT id FROM cars ORDER BY id ASC LIMIT 1');
    const carId = defaultCar ? defaultCar.id : null;

    const result = db.run(
      `INSERT INTO potholes (car_id, latitude, longitude, state, status, photo_url, recorded_at)
       VALUES (?, ?, ?, ?, 'Reported', NULL, ?)`,
      [carId, lat, lng, state, recordedAt]
    );

    const pothole = db.get(
      `SELECT p.*, c.name AS car_name, c.device_id AS device_id
       FROM potholes p
       LEFT JOIN cars c ON p.car_id = c.id
       WHERE p.id = ?`,
      [result.lastInsertRowid]
    );

    return res.status(201).json({
      message: `Added test pothole near ${anchor.city} (${state}).`,
      pothole,
    });
  } catch (err) {
    console.error('[admin/test-pothole POST] error:', err);
    return res.status(500).json({ error: 'Failed to add test pothole.' });
  }
});

module.exports = router;
