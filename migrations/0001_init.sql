-- رویدادهای سایت: بازدید صفحه و کلیک روی دکمه‌ی همدردی
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL CHECK (type IN ('visit', 'sympathy')),
  ip TEXT NOT NULL,
  created_at TEXT NOT NULL,     -- ISO UTC، مثال: 2026-12-27T00:15:00.000Z
  tehran_time TEXT NOT NULL,    -- YYYY-MM-DD HH:mm:ss به وقت تهران (+03:30)
  tehran_date TEXT NOT NULL,    -- YYYY-MM-DD به وقت تهران
  country TEXT,
  city TEXT,
  region TEXT,
  asn INTEGER,
  colo TEXT,
  user_agent TEXT,
  path TEXT,
  referrer TEXT,
  visitor_id TEXT,
  is_bot INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_events_type_created ON events (type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_created ON events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_tehran_date ON events (tehran_date);
CREATE INDEX IF NOT EXISTS idx_events_ip ON events (ip);
CREATE INDEX IF NOT EXISTS idx_events_visitor ON events (visitor_id);
