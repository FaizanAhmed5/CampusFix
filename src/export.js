// Exports the full database (schema + data) to database/export.sql
// Usage: npm run export-db
const fs = require('fs');
const path = require('path');
const { open } = require('./db');

const db = open();
const out = [];
out.push('-- Campus Complaint & Maintenance Management System — database export');
out.push(`-- Generated: ${new Date().toISOString()}`);
out.push('PRAGMA foreign_keys = OFF;', 'BEGIN TRANSACTION;', '');

const tables = ['users', 'categories', 'complaints', 'complaint_updates'];
const quote = (v) => (v === null || v === undefined ? 'NULL'
  : typeof v === 'number' || typeof v === 'bigint' ? String(v)
  : `'${String(v).replace(/'/g, "''")}'`);

for (const t of tables) {
  const { sql } = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name=?").get(t);
  out.push(`DROP TABLE IF EXISTS ${t};`, `${sql};`);
  const rows = db.prepare(`SELECT * FROM ${t}`).all();
  for (const r of rows) {
    const cols = Object.keys(r);
    out.push(`INSERT INTO ${t} (${cols.join(', ')}) VALUES (${cols.map((c) => quote(r[c])).join(', ')});`);
  }
  out.push('');
}
for (const { sql } of db.prepare("SELECT sql FROM sqlite_master WHERE type='index' AND sql IS NOT NULL").all()) {
  out.push(`${sql};`);
}
out.push('', 'COMMIT;', 'PRAGMA foreign_keys = ON;', '');

const file = path.join(__dirname, '..', 'database', 'export.sql');
fs.writeFileSync(file, out.join('\n'));
console.log(`Exported ${tables.length} tables to ${file}`);
db.close();
