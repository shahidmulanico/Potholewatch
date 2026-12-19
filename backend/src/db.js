const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');
const config = require('./config');

/**
 * SQLite database layer using sql.js (pure WASM, zero native C++ build issues).
 * Structured cleanly with parameterized queries so it can be swapped for PostgreSQL
 * (`pg`) in production by updating only this module.
 */

let dbInstance = null;
let saveQueue = false;

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cars (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  device_id TEXT NOT NULL,
  api_key TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS potholes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  car_id INTEGER,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  state TEXT NOT NULL DEFAULT 'Unknown',
  status TEXT NOT NULL DEFAULT 'Reported' CHECK (status IN ('Reported', 'In progress', 'Fixed')),
  photo_url TEXT,
  recorded_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (car_id) REFERENCES cars(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_potholes_state ON potholes(state);
CREATE INDEX IF NOT EXISTS idx_potholes_status ON potholes(status);
CREATE INDEX IF NOT EXISTS idx_potholes_coords ON potholes(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_potholes_car ON potholes(car_id);
CREATE INDEX IF NOT EXISTS idx_cars_user ON cars(user_id);
CREATE INDEX IF NOT EXISTS idx_cars_apikey ON cars(api_key);
`;

function persist() {
  if (!dbInstance) return;
  const dir = path.dirname(config.databasePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const data = dbInstance.export();
  const buffer = Buffer.from(data);
  const tmpPath = `${config.databasePath}.tmp`;
  fs.writeFileSync(tmpPath, buffer);
  fs.renameSync(tmpPath, config.databasePath);
}

async function initDatabase() {
  if (dbInstance) return dbInstance;
  const SQL = await initSqlJs();
  const dir = path.dirname(config.databasePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (fs.existsSync(config.databasePath)) {
    const fileBuffer = fs.readFileSync(config.databasePath);
    dbInstance = new SQL.Database(fileBuffer);
  } else {
    dbInstance = new SQL.Database();
  }

  dbInstance.run('PRAGMA foreign_keys = ON;');
  dbInstance.run(SCHEMA_SQL);
  persist();
  return dbInstance;
}

function getDb() {
  if (!dbInstance) {
    throw new Error('Database has not been initialized. Call initDatabase() first.');
  }
  return dbInstance;
}

function all(sql, params = []) {
  const db = getDb();
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    return rows;
  } finally {
    stmt.free();
  }
}

function get(sql, params = []) {
  const rows = all(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

function run(sql, params = [], options = { persist: true }) {
  const db = getDb();
  db.run(sql, params);
  const lastIdRow = db.exec('SELECT last_insert_rowid() AS id');
  const changesRow = db.exec('SELECT changes() AS changes');
  const lastInsertRowid = lastIdRow[0]?.values?.[0]?.[0] ?? null;
  const changes = changesRow[0]?.values?.[0]?.[0] ?? 0;
  if (options.persist !== false && !saveQueue) {
    persist();
  }
  return { lastInsertRowid, changes };
}

function transaction(fn) {
  const db = getDb();
  saveQueue = true;
  db.run('BEGIN TRANSACTION;');
  try {
    const result = fn();
    db.run('COMMIT;');
    saveQueue = false;
    persist();
    return result;
  } catch (err) {
    db.run('ROLLBACK;');
    saveQueue = false;
    throw err;
  }
}

module.exports = {
  initDatabase,
  getDb,
  all,
  get,
  run,
  transaction,
  persist,
};
