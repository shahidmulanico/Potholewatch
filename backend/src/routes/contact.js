const express = require('express');
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { contactLimiter } = require('../middleware/rateLimit');
const { isValidEmail, isNonEmptyString, sanitizeText } = require('../utils/validators');

const router = express.Router();

// POST /api/contact — public contact form
router.post('/', contactLimiter, (req, res) => {
  try {
    const name = sanitizeText(req.body.name);
    const email = sanitizeText(req.body.email).toLowerCase();
    const subject = sanitizeText(req.body.subject);
    const message = sanitizeText(req.body.message);

    if (!isNonEmptyString(name, 2, 100)) {
      return res.status(400).json({ error: 'Please enter your name (2-100 characters).' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!isNonEmptyString(subject, 3, 150)) {
      return res.status(400).json({ error: 'Please enter a subject (3-150 characters).' });
    }
    if (!isNonEmptyString(message, 10, 2000)) {
      return res.status(400).json({ error: 'Please write a message of at least 10 characters.' });
    }

    const result = db.run(
      'INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)',
      [name, email, subject, message]
    );

    return res.status(201).json({
      message: 'Thank you for reaching out! Your message has been received by the PotholeWatch India team.',
      id: result.lastInsertRowid,
    });
  } catch (err) {
    console.error('[contact POST] error:', err);
    return res.status(500).json({ error: 'Failed to submit contact message.' });
  }
});

// GET /api/contact — admin only
router.get('/', requireAuth, requireAdmin, (req, res) => {
  try {
    const messages = db.all(
      'SELECT id, name, email, subject, message, created_at FROM contact_messages ORDER BY created_at DESC, id DESC'
    );
    return res.json({ messages });
  } catch (err) {
    console.error('[contact GET] error:', err);
    return res.status(500).json({ error: 'Failed to load contact messages.' });
  }
});

module.exports = router;
