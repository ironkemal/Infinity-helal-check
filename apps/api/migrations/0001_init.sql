-- Infinity Helal Check: ilk şema (Cloudflare D1 / SQLite)
-- Kararlar (verdicts tablosu) istek başına hesaplanır; D1'e yazılmaz.

-- Open Food Facts ham önbelleği (ODbL verisi, products'tan ayrı tutulur)
CREATE TABLE off_cache (
  barcode TEXT PRIMARY KEY,
  raw TEXT,                                  -- OFF yanıtı (JSON metin); not_found ise NULL
  status TEXT NOT NULL CHECK (status IN ('found', 'not_found')),
  fetched_at INTEGER NOT NULL,               -- unix saniye
  off_last_modified INTEGER                  -- OFF last_modified_t
);

-- Topluluk / yönetici onaylı ürünler
CREATE TABLE products (
  barcode TEXT PRIMARY KEY,
  name TEXT,
  brand TEXT,
  ingredients_text TEXT,
  lang TEXT,
  source TEXT NOT NULL CHECK (source IN ('community', 'admin')),
  verified_by TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE contributions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  barcode TEXT NOT NULL,
  ingredients_text TEXT NOT NULL,
  name TEXT,
  brand TEXT,
  lang TEXT,
  device_id TEXT,
  status TEXT NOT NULL DEFAULT 'bekliyor' CHECK (status IN ('bekliyor', 'onaylandi', 'reddedildi')),
  created_at INTEGER NOT NULL,
  reviewed_at INTEGER,
  reviewed_by TEXT
);

CREATE TABLE reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  barcode TEXT NOT NULL,
  expected TEXT NOT NULL,
  message TEXT,
  device_id TEXT,
  status TEXT NOT NULL DEFAULT 'acik' CHECK (status IN ('acik', 'kapali')),
  created_at INTEGER NOT NULL
);

CREATE TABLE devices (
  id TEXT PRIMARY KEY,
  key_hash TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  blocked INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX idx_contributions_status ON contributions (status);
CREATE INDEX idx_contributions_barcode ON contributions (barcode);
CREATE INDEX idx_reports_status ON reports (status);
