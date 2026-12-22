import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.resolve('data', 'dawn.db');
const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS issues (
    key TEXT PRIMARY KEY,
    rule TEXT,
    severity TEXT,
    component TEXT,
    line INTEGER,
    message TEXT,
    status TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS agent_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    run_id TEXT,
    agent_name TEXT,
    status TEXT,
    issue_count INTEGER,
    quality_gate_result TEXT,
    duration_ms INTEGER,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agent_name TEXT,
    action TEXT,
    status TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS maintenance_plans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    scout_run_id TEXT,
    issue_key TEXT,
    decision TEXT,
    reasoning TEXT,
    suggested_fix TEXT,
    priority TEXT,
    requires_human_approval INTEGER,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

export default db;
