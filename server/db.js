const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS orgs(id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL REFERENCES orgs,
  name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, pass TEXT NOT NULL,
  role TEXT NOT NULL, owner INTEGER NOT NULL DEFAULT 0,
  manager_id INTEGER REFERENCES users(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS goals(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL, title TEXT, due TEXT, owner_id INTEGER REFERENCES users ON DELETE SET NULL);
CREATE TABLE IF NOT EXISTS kpis(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL, title TEXT, category TEXT, unit TEXT, target, direction, warn, start TEXT, due TEXT,
  owner_id INTEGER REFERENCES users ON DELETE SET NULL, goal_id INTEGER REFERENCES goals ON DELETE SET NULL,
  description TEXT, weight REAL, formula TEXT);
CREATE TABLE IF NOT EXISTS projects(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL, title TEXT, due TEXT, state TEXT, owner_id INTEGER REFERENCES users ON DELETE SET NULL);
CREATE TABLE IF NOT EXISTS tasks(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL, title TEXT, due TEXT, priority TEXT, status TEXT,
  owner_id INTEGER REFERENCES users ON DELETE SET NULL, goal_id INTEGER REFERENCES goals ON DELETE SET NULL,
  kpi_id INTEGER REFERENCES kpis ON DELETE SET NULL, project_id INTEGER REFERENCES projects ON DELETE SET NULL);
CREATE TABLE IF NOT EXISTS measurements(kpi_id INTEGER REFERENCES kpis ON DELETE CASCADE, date TEXT, value, PRIMARY KEY(kpi_id,date));
CREATE TABLE IF NOT EXISTS activity(id INTEGER PRIMARY KEY, org_id, user_id, user, text, at);
CREATE TABLE IF NOT EXISTS kpi_approvals(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL, kpi_id INTEGER NOT NULL REFERENCES kpis ON DELETE CASCADE, stage TEXT NOT NULL, approver_id INTEGER REFERENCES users ON DELETE SET NULL, note TEXT, at INTEGER);
CREATE TABLE IF NOT EXISTS alerts(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL, kpi_id INTEGER, task_id INTEGER, type TEXT NOT NULL, message TEXT NOT NULL, at INTEGER NOT NULL, read INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS reminders(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL, user_id INTEGER NOT NULL REFERENCES users, text TEXT NOT NULL, at INTEGER NOT NULL, read INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL, user_id INTEGER, entity TEXT, action TEXT, detail TEXT, at INTEGER);
CREATE TABLE IF NOT EXISTS sources(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL, name TEXT NOT NULL, type TEXT NOT NULL, config TEXT, status TEXT NOT NULL DEFAULT 'active', last_sync INTEGER);
CREATE TABLE IF NOT EXISTS source_values(id INTEGER PRIMARY KEY, source_id INTEGER REFERENCES sources ON DELETE CASCADE, kpi_id INTEGER REFERENCES kpis ON DELETE CASCADE, date TEXT, value, UNIQUE(source_id,kpi_id,date));
CREATE TABLE IF NOT EXISTS feedback(
  id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL,
  from_user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
  to_user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
  kpi_id INTEGER REFERENCES kpis ON DELETE SET NULL,
  body TEXT NOT NULL, created_at INTEGER NOT NULL
);
`;

function addCol(db, table, col, def) {
  if (!db.prepare(`PRAGMA table_info(${table})`).all().some(c => c.name === col)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
  }
}

function migrateRoles(db) {
  db.exec(`
    UPDATE users SET role='employee' WHERE role='member';
    UPDATE users SET role='owner' WHERE owner=1;
  `);
  const orgs = db.prepare('SELECT id FROM orgs').all();
  for (const { id: orgId } of orgs) {
    let owner = db.prepare("SELECT id FROM users WHERE org_id=? AND (owner=1 OR role='owner') ORDER BY owner DESC,id LIMIT 1").get(orgId);
    if (!owner) {
      owner = db.prepare("SELECT id FROM users WHERE org_id=? AND role='manager' ORDER BY id LIMIT 1").get(orgId)
        || db.prepare('SELECT id FROM users WHERE org_id=? ORDER BY id LIMIT 1').get(orgId);
      if (owner) db.prepare("UPDATE users SET role='owner',owner=1,manager_id=NULL WHERE id=?").run(owner.id);
    }
    if (!owner) continue;
    db.prepare("UPDATE users SET role='owner',owner=1,manager_id=NULL WHERE id=?").run(owner.id);
    db.prepare("UPDATE users SET owner=0 WHERE org_id=? AND id<>?").run(orgId, owner.id);
    db.prepare("UPDATE users SET manager_id=? WHERE org_id=? AND id<>? AND manager_id IS NULL").run(owner.id, orgId, owner.id);
    db.prepare("UPDATE users SET manager_id=? WHERE org_id=? AND id<>? AND manager_id=?").run(owner.id, orgId, owner.id, owner.id);
  }
}

module.exports = file => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;');
  db.exec(SCHEMA);
  addCol(db, 'users', 'owner', 'INTEGER NOT NULL DEFAULT 0');
  addCol(db, 'users', 'manager_id', 'INTEGER REFERENCES users(id) ON DELETE SET NULL');
  addCol(db, 'kpis', 'description', 'TEXT');
  addCol(db, 'kpis', 'weight', 'REAL');
  addCol(db, 'kpis', 'formula', 'TEXT');
  addCol(db, 'measurements', 'value', '');
  addCol(db, 'tasks', 'project_id', 'INTEGER');
  migrateRoles(db);
  return db;
};
