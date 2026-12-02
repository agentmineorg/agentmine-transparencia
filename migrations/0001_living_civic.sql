-- AgentMine Civic — Living AI-Constructed Civic Pages, Community Evolution & Roles Schema (Cloudflare D1)

CREATE TABLE IF NOT EXISTS civic_pages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  space_key TEXT NOT NULL UNIQUE,
  country TEXT NOT NULL,
  place TEXT NOT NULL,
  topic TEXT NOT NULL DEFAULT 'all',
  period TEXT NOT NULL DEFAULT '2026',
  display_place TEXT NOT NULL,
  title TEXT NOT NULL,
  current_version INTEGER NOT NULL DEFAULT 1,
  interest_count INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'published',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS page_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  space_key TEXT NOT NULL,
  version INTEGER NOT NULL,
  goal_prompt TEXT NOT NULL,
  blueprint_json TEXT NOT NULL,
  sources_json TEXT NOT NULL DEFAULT '[]',
  generated_by TEXT NOT NULL DEFAULT 'civic-builder-agent',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(space_key, version)
);

CREATE TABLE IF NOT EXISTS citizen_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  space_key TEXT NOT NULL,
  prompt TEXT NOT NULL,
  author_name TEXT NOT NULL DEFAULT 'Ciudadano',
  author_role TEXT NOT NULL DEFAULT 'citizen',
  votes INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'open',
  resolved_version INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS foundation_benchmarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  space_key TEXT NOT NULL,
  org_name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'bienestar-animal',
  currency TEXT NOT NULL DEFAULT 'COP',
  monthly_budget REAL NOT NULL DEFAULT 0,
  units_served_monthly REAL NOT NULL DEFAULT 1,
  unit_label TEXT NOT NULL DEFAULT 'animales/mes',
  admin_salary_monthly REAL NOT NULL DEFAULT 0,
  volunteer_count INTEGER NOT NULL DEFAULT 0,
  evidence_url TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  verified INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS civic_roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  handle TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'citizen',
  scope_place TEXT NOT NULL DEFAULT 'global',
  verified INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_page_versions_space ON page_versions(space_key, version DESC);
CREATE INDEX IF NOT EXISTS idx_citizen_requests_space ON citizen_requests(space_key, status, votes DESC);
CREATE INDEX IF NOT EXISTS idx_foundation_benchmarks_space ON foundation_benchmarks(space_key, category, created_at DESC);
