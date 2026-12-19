const express = require('express');
const db = require('../db');
const { ALL_STATES } = require('../geo');

const router = express.Router();

// GET /api/stats
router.get('/stats', (req, res) => {
  try {
    const totalRow = db.get('SELECT COUNT(*) AS count FROM potholes');
    const carsRow = db.get('SELECT COUNT(*) AS count FROM cars');
    const usersRow = db.get('SELECT COUNT(*) AS count FROM users');

    const statusRows = db.all(
      'SELECT status, COUNT(*) AS count FROM potholes GROUP BY status'
    );
    const stateRows = db.all(
      `SELECT
         state,
         COUNT(*) AS total,
         SUM(CASE WHEN status = 'Reported' THEN 1 ELSE 0 END) AS reported,
         SUM(CASE WHEN status = 'In progress' THEN 1 ELSE 0 END) AS in_progress,
         SUM(CASE WHEN status = 'Fixed' THEN 1 ELSE 0 END) AS fixed
       FROM potholes
       GROUP BY state
       ORDER BY total DESC`
    );

    const statusCounts = { Reported: 0, 'In progress': 0, Fixed: 0 };
    for (const row of statusRows) {
      statusCounts[row.status] = row.count;
    }

    const totalPotholes = totalRow?.count || 0;
    const carsConnected = carsRow?.count || 0;
    const fixedCount = statusCounts.Fixed || 0;
    const percentFixed =
      totalPotholes > 0 ? Math.round((fixedCount / totalPotholes) * 1000) / 10 : 0;
    const statesCovered = stateRows.filter((s) => s.state && s.state !== 'Unknown').length;

    return res.json({
      totalPotholes,
      carsConnected,
      totalUsers: usersRow?.count || 0,
      statesCovered,
      percentFixed,
      statusCounts,
      perState: stateRows,
    });
  } catch (err) {
    console.error('[stats GET] error:', err);
    return res.status(500).json({ error: 'Failed to load statistics.' });
  }
});

// GET /api/states
router.get('/states', (req, res) => {
  try {
    const rows = db.all(
      `SELECT
         state,
         COUNT(*) AS total,
         SUM(CASE WHEN status = 'Reported' THEN 1 ELSE 0 END) AS reported,
         SUM(CASE WHEN status = 'In progress' THEN 1 ELSE 0 END) AS in_progress,
         SUM(CASE WHEN status = 'Fixed' THEN 1 ELSE 0 END) AS fixed,
         MAX(recorded_at) AS last_reported_at
       FROM potholes
       GROUP BY state`
    );

    const map = new Map();
    for (const r of rows) {
      map.set(r.state, r);
    }

    const states = ALL_STATES.map((name) => {
      const r = map.get(name);
      const total = r ? r.total : 0;
      const fixed = r ? r.fixed : 0;
      return {
        name,
        total,
        reported: r ? r.reported : 0,
        inProgress: r ? r.in_progress : 0,
        fixed,
        percentFixed: total > 0 ? Math.round((fixed / total) * 100) : 0,
        lastReportedAt: r ? r.last_reported_at : null,
      };
    });

    // Include "Unknown" bucket only if records exist there
    const unknown = map.get('Unknown');
    if (unknown && unknown.total > 0) {
      states.push({
        name: 'Unknown',
        total: unknown.total,
        reported: unknown.reported,
        inProgress: unknown.in_progress,
        fixed: unknown.fixed,
        percentFixed: Math.round((unknown.fixed / unknown.total) * 100),
        lastReportedAt: unknown.last_reported_at,
      });
    }

    return res.json({ states });
  } catch (err) {
    console.error('[states GET] error:', err);
    return res.status(500).json({ error: 'Failed to load state list.' });
  }
});

module.exports = router;
