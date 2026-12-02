CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  grade INTEGER NOT NULL DEFAULT 1,
  role TEXT NOT NULL DEFAULT 'student',
  license_status TEXT NOT NULL DEFAULT 'free',
  license_expires_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS license_keys (
  code TEXT PRIMARY KEY,
  plan_days INTEGER NOT NULL DEFAULT 365,
  max_uses INTEGER NOT NULL DEFAULT 1,
  used_count INTEGER NOT NULL DEFAULT 0,
  used_by_user_id INTEGER,
  used_at TEXT,
  note TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_progress (
  user_id INTEGER PRIMARY KEY,
  payload_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payment_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  bank_code TEXT NOT NULL DEFAULT '',
  account_no TEXT NOT NULL DEFAULT '',
  account_name TEXT NOT NULL DEFAULT '',
  price_day INTEGER NOT NULL DEFAULT 10000,
  price_month INTEGER NOT NULL DEFAULT 29000,
  price_semester INTEGER NOT NULL DEFAULT 49000,
  price_year INTEGER NOT NULL DEFAULT 99000,
  price_lifetime INTEGER NOT NULL DEFAULT 199000,
  support_zalo TEXT NOT NULL DEFAULT '',
  webhook_secret TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payment_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_code TEXT UNIQUE NOT NULL,
  user_id INTEGER NOT NULL,
  plan_key TEXT NOT NULL,
  plan_days INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  tx_ref TEXT,
  paid_at TEXT,
  created_at TEXT NOT NULL
);
