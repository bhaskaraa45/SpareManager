// lib/database.js
// SQLite database setup using better-sqlite3 (synchronous, lightweight, zero-config)

const Database = require('better-sqlite3')
const path = require('path')
const fs = require('fs')
require('dotenv').config()

const DB_PATH = process.env.DB_PATH || './db/sparemanager.sqlite'

// Ensure db directory exists
const dbDir = path.dirname(path.resolve(DB_PATH))
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true })

let _db = null

function getDb() {
  if (_db) return _db
  _db = new Database(path.resolve(DB_PATH))
  _db.pragma('journal_mode = WAL')   // Better concurrent read performance
  _db.pragma('foreign_keys = ON')    // Enforce FK constraints
  _db.pragma('synchronous = NORMAL') // Balance safety vs speed
  initSchema(_db)
  return _db
}

function initSchema(db) {
  db.exec(`
    -- Users table
    CREATE TABLE IF NOT EXISTS users (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      username         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
      password         TEXT    NOT NULL,
      role             TEXT    NOT NULL DEFAULT 'operator' CHECK(role IN ('admin','operator','viewer')),
      name             TEXT,
      email            TEXT    UNIQUE COLLATE NOCASE,
      otp_hash         TEXT,
      otp_expires_at   TEXT,
      created_at       TEXT    NOT NULL DEFAULT (datetime('now')),
      last_login       TEXT
    );

    -- Material Master
    CREATE TABLE IF NOT EXISTS master (
      part_no       TEXT    PRIMARY KEY COLLATE NOCASE,
      spare_type    TEXT,
      description   TEXT    NOT NULL,
      purpose       TEXT,
      make          TEXT,
      location      TEXT,
      unit_cost     REAL    NOT NULL DEFAULT 0,
      abc           TEXT    NOT NULL DEFAULT 'C' CHECK(abc IN ('A','B','C')),
      vde           TEXT    NOT NULL DEFAULT 'Desirable' CHECK(vde IN ('Vital','Essential','Desirable')),
      crit_index    TEXT,
      score_stockout INTEGER DEFAULT 0,
      score_lead     INTEGER DEFAULT 0,
      score_avail    INTEGER DEFAULT 0,
      total_score    INTEGER GENERATED ALWAYS AS (score_stockout + score_lead + score_avail) STORED,
      min_level     INTEGER NOT NULL DEFAULT 0,
      max_level     INTEGER NOT NULL DEFAULT 0,
      qty           INTEGER NOT NULL DEFAULT 0,
      created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at    TEXT    NOT NULL DEFAULT (datetime('now')),
      created_by    TEXT    NOT NULL DEFAULT 'system'
    );

    -- Transaction history (append-only audit log)
    CREATE TABLE IF NOT EXISTS transactions (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      part_no     TEXT    NOT NULL REFERENCES master(part_no) ON DELETE RESTRICT,
      type        TEXT    NOT NULL CHECK(type IN ('IN','OUT','INIT','ADJUST')),
      qty         INTEGER NOT NULL,
      balance     INTEGER NOT NULL,
      remarks     TEXT,
      created_by  TEXT    NOT NULL,
      created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    -- Indexes for fast lookups
    CREATE INDEX IF NOT EXISTS idx_transactions_part ON transactions(part_no);
    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(created_at);
    CREATE INDEX IF NOT EXISTS idx_master_vde  ON master(vde);
    CREATE INDEX IF NOT EXISTS idx_master_abc  ON master(abc);
    CREATE INDEX IF NOT EXISTS idx_master_low  ON master(qty, min_level);
  `)

  // ── Live migrations for existing databases ─────────────────
  // SQLite does not support ALTER TABLE ADD COLUMN IF NOT EXISTS,
  // so we try each column and ignore the error if it already exists.
  const migrations = [
    `ALTER TABLE users ADD COLUMN name           TEXT`,
    `ALTER TABLE users ADD COLUMN email          TEXT COLLATE NOCASE`,
    `ALTER TABLE users ADD COLUMN otp_hash       TEXT`,
    `ALTER TABLE users ADD COLUMN otp_expires_at TEXT`,
  ]
  for (const sql of migrations) {
    try { db.exec(sql) } catch { /* column already exists — ignore */ }
  }

  // Create unique index for email separately (since ALTER TABLE doesn't support UNIQUE)
  db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email) WHERE email IS NOT NULL`)
}

module.exports = { getDb }
