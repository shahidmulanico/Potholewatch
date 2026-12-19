const express = require('express');
const db = require('../db');
const { detectState, isDuplicatePoint } = require('../geo');
const { requireAuth, requireAdmin, requireCarApiKey } = require('../middleware/auth');
const { robotUploadLimiter } = require('../middleware/rateLimit');
const {
  ALLOWED_STATUSES,
  isValidLatitude,
  isValidLongitude,
  isValidUrl,
  parseTimestamp,
  sanitizeText,
} = require('../utils/validators');

const router = express.Router();

// POST /api/potholes (ESP32 robot uploads via x-api-key header)
// Accepts BOTH a single pothole object and { potholes: [...] } batch
router.post('/', robotUploadLimiter, requireCarApiKey, (req, res) => {
  try {
    const body = req.body || {};
    let entries;

    if (Array.isArray(body.potholes)) {
      entries = body.potholes;
      if (entries.length === 0) {
        return res.status(400).json({ error: 'The potholes batch array cannot be empty.' });
      }
      if (entries.length > 500) {
        return res.status(400).json({ error: 'Batch size limit is 500 potholes per request.' });
      }
    } else if (body.latitude !== undefined || body.longitude !== undefined) {
      entries = [body];
    } else {
      return res.status(400).json({
        error: 'Provide either { latitude, longitude } or { potholes: [{ latitude, longitude }, ...] }.',
      });
    }

    // Validate all entries upfront and collect errors for bad items
    const validEntries = [];
    const invalidEntries = [];

    entries.forEach((entry, index) => {
      if (!entry || typeof entry !== 'object') {
        invalidEntries.push({ index, reason: 'Entry must be a JSON object.' });
        return;
      }
      const lat = Number(entry.latitude);
      const lng = Number(entry.longitude);
      if (!isValidLatitude(lat) || !isValidLongitude(lng)) {
        invalidEntries.push({ index, reason: 'Invalid latitude (-90..90) or longitude (-180..180).' });
        return;
      }
      const photoUrl = sanitizeText(entry.photo_url || entry.photo || '');
      if (photoUrl && !isValidUrl(photoUrl)) {
        invalidEntries.push({ index, reason: 'Invalid photo URL (must be http/https).' });
        return;
      }
      const recordedAt = parseTimestamp(entry.timestamp || entry.recorded_at);
      if (!recordedAt) {
        invalidEntries.push({ index, reason: 'Invalid timestamp format.' });
        return;
      }
      validEntries.push({
        latitude: +lat.toFixed(6),
        longitude: +lng.toFixed(6),
        photo_url: photoUrl || null,
        recorded_at: recordedAt,
      });
    });

    if (validEntries.length === 0) {
      return res.status(400).json({
        error: 'No valid pothole records found in request.',
        invalid: invalidEntries,
      });
    }

    // Load existing coordinates once for fast 5-metre duplicate detection
    const existingCoords = db.all('SELECT latitude, longitude FROM potholes');
    const acceptedInBatch = [];
    const savedRecords = [];
    let skipped = 0;

    db.transaction(() => {
      for (const item of validEntries) {
        const duplicate =
          isDuplicatePoint(item.latitude, item.longitude, existingCoords) ||
          isDuplicatePoint(item.latitude, item.longitude, acceptedInBatch);

        if (duplicate) {
          skipped++;
          continue;
        }

        const state = detectState(item.latitude, item.longitude);
        const result = db.run(
          `INSERT INTO potholes (car_id, latitude, longitude, state, status, photo_url, recorded_at)
           VALUES (?, ?, ?, ?, 'Reported', ?, ?)`,
          [req.car.id, item.latitude, item.longitude, state, item.photo_url, item.recorded_at],
          { persist: false }
        );

        acceptedInBatch.push({ latitude: item.latitude, longitude: item.longitude });
        savedRecords.push({
          id: result.lastInsertRowid,
          car_id: req.car.id,
          latitude: item.latitude,
          longitude: item.longitude,
          state,
          status: 'Reported',
          photo_url: item.photo_url,
          recorded_at: item.recorded_at,
        });
      }
    });

    return res.status(201).json({
      message: `Processed ${entries.length} record(s): ${savedRecords.length} saved, ${skipped} skipped as duplicates.`,
      saved: savedRecords.length,
      skipped,
      invalid: invalidEntries.length,
      invalidDetails: invalidEntries.length ? invalidEntries : undefined,
      car: { id: req.car.id, name: req.car.name, device_id: req.car.device_id },
      potholes: savedRecords,
    });
  } catch (err) {
    console.error('[potholes POST] error:', err);
    return res.status(500).json({ error: 'Failed to save pothole report(s).' });
  }
});

// GET /api/potholes?state=&status=&search=&limit=
router.get('/', (req, res) => {
  try {
    const state = sanitizeText(req.query.state);
    const status = sanitizeText(req.query.status);
    const search = sanitizeText(req.query.search);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 1000, 1), 5000);

    const clauses = [];
    const params = [];

    if (state && state.toLowerCase() !== 'all') {
      clauses.push('LOWER(p.state) = LOWER(?)');
      params.push(state);
    }
    if (status && status.toLowerCase() !== 'all') {
      if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({ error: `Status must be one of: ${ALLOWED_STATUSES.join(', ')}.` });
      }
      clauses.push('p.status = ?');
      params.push(status);
    }
    if (search) {
      clauses.push('(LOWER(p.state) LIKE LOWER(?) OR LOWER(COALESCE(c.name, \'\')) LIKE LOWER(?) OR LOWER(COALESCE(c.device_id, \'\')) LIKE LOWER(?))');
      const like = `%${search}%`;
      params.push(like, like, like);
    }

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    params.push(limit);

    const rows = db.all(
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
       LEFT JOIN cars c ON p.car_id = c.id
       ${where}
       ORDER BY p.recorded_at DESC, p.id DESC
       LIMIT ?`,
      params
    );

    return res.json({ potholes: rows, count: rows.length });
  } catch (err) {
    console.error('[potholes GET] error:', err);
    return res.status(500).json({ error: 'Failed to load potholes.' });
  }
});

// PATCH /api/potholes/:id/status (admin only)
router.patch('/:id/status', requireAuth, requireAdmin, (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const status = sanitizeText(req.body.status);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid pothole ID.' });
    }
    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        error: `Invalid status. Allowed values: ${ALLOWED_STATUSES.join(', ')}.`,
      });
    }

    const existing = db.get('SELECT id FROM potholes WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Pothole record not found.' });
    }

    db.run('UPDATE potholes SET status = ? WHERE id = ?', [status, id]);
    const updated = db.get(
      `SELECT p.*, c.name AS car_name, c.device_id AS device_id
       FROM potholes p
       LEFT JOIN cars c ON p.car_id = c.id
       WHERE p.id = ?`,
      [id]
    );

    return res.json({ message: 'Status updated.', pothole: updated });
  } catch (err) {
    console.error('[potholes PATCH] error:', err);
    return res.status(500).json({ error: 'Failed to update pothole status.' });
  }
});

// DELETE /api/potholes/:id (admin only)
router.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid pothole ID.' });
    }
    const existing = db.get('SELECT id FROM potholes WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Pothole record not found.' });
    }
    db.run('DELETE FROM potholes WHERE id = ?', [id]);
    return res.json({ message: 'Pothole deleted.', id });
  } catch (err) {
    console.error('[potholes DELETE] error:', err);
    return res.status(500).json({ error: 'Failed to delete pothole.' });
  }
});

module.exports = router;
