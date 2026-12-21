const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs'), path = require('node:path');
module.exports = file => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;
  CREATE TABLE IF NOT EXISTS orgs(id INTEGER PRIMARY KEY, name TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL REFERENCES orgs, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, pass TEXT NOT NULL, role TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, expires INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS goals(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL, title TEXT, due TEXT, owner_id INTEGER REFERENCES users ON DELETE SET NULL);
  CREATE TABLE IF NOT EXISTS kpis(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL, title TEXT, category TEXT, unit TEXT, target REAL, direction TEXT, warn REAL, start TEXT, due TEXT,
    owner_id INTEGER REFERENCES users ON DELETE SET NULL, goal_id INTEGER REFERENCES goals ON DELETE SET NULL);
  CREATE TABLE IF NOT EXISTS measurements(kpi_id INTEGER REFERENCES kpis ON DELETE CASCADE, date TEXT, value REAL, PRIMARY KEY(kpi_id,date));
  CREATE TABLE IF NOT EXISTS tasks(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL, title TEXT, due TEXT, priority TEXT, status TEXT,
    owner_id INTEGER REFERENCES users ON DELETE SET NULL, goal_id INTEGER REFERENCES goals ON DELETE SET NULL, kpi_id INTEGER REFERENCES kpis ON DELETE SET NULL);`);
  db.exec('CREATE TABLE IF NOT EXISTS projects(id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL, title TEXT, due TEXT, state TEXT, owner_id INTEGER REFERENCES users ON DELETE SET NULL)');
  if (!db.prepare('PRAGMA table_info(tasks)').all().some(c => c.name === 'project_id')) db.exec('ALTER TABLE tasks ADD project_id INTEGER REFERENCES projects ON DELETE SET NULL');
  db.exec('CREATE TABLE IF NOT EXISTS activity(id INTEGER PRIMARY KEY, org_id INTEGER, user_id INTEGER, user TEXT, text TEXT, at INTEGER)');
  return db;
};
