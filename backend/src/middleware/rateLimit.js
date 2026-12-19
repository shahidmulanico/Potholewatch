const rateLimit = require('express-rate-limit');

// General API read/write limiter
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests from this IP. Please try again later.' },
});

// Stricter limiter for auth endpoints to deter brute-force attacks
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login or registration attempts. Please wait a few minutes.' },
});

// Limiter for public contact form
const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many contact messages submitted. Please try again later.' },
});

// API-key upload limiter: keyed by API key so robot batches upload smoothly
const robotUploadLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 120, // generous for ESP32 batch uploads & testing
  keyGenerator: (req) => {
    const apiKey = (req.headers['x-api-key'] || '').toString().trim();
    return apiKey ? `key:${apiKey}` : `ip:${req.ip}`;
  },
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Upload rate limit reached for this car API key. Please retry shortly.' },
});

module.exports = {
  generalLimiter,
  authLimiter,
  contactLimiter,
  robotUploadLimiter,
};
