const crypto = require('crypto');

const ALLOWED_STATUSES = ['Reported', 'In progress', 'Fixed'];
const ALLOWED_ROLES = ['user', 'admin'];

function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && email.trim().length <= 160;
}

function isNonEmptyString(value, minLen = 1, maxLen = 500) {
  return (
    typeof value === 'string' &&
    value.trim().length >= minLen &&
    value.trim().length <= maxLen
  );
}

function isValidLatitude(lat) {
  const n = Number(lat);
  return Number.isFinite(n) && n >= -90 && n <= 90;
}

function isValidLongitude(lng) {
  const n = Number(lng);
  return Number.isFinite(n) && n >= -180 && n <= 180;
}

function isValidUrl(url) {
  if (!url) return true;
  if (typeof url !== 'string' || url.length > 2000) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function parseTimestamp(ts) {
  if (!ts) return new Date().toISOString();
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

function generateApiKey() {
  return 'pw_' + crypto.randomBytes(24).toString('hex');
}

function sanitizeText(str) {
  return typeof str === 'string' ? str.trim() : '';
}

module.exports = {
  ALLOWED_STATUSES,
  ALLOWED_ROLES,
  isValidEmail,
  isNonEmptyString,
  isValidLatitude,
  isValidLongitude,
  isValidUrl,
  parseTimestamp,
  generateApiKey,
  sanitizeText,
};
