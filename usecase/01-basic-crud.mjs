// 01-basic-crud.mjs
// Open a file-backed database and exercise the four CRUD verbs.

import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(here, '..', 'data');
mkdirSync(dataDir, { recursive: true });

const db = new Database(resolve(dataDir, 'crud.db'));
db.pragma('journal_mode = WAL');

db.exec(`
  DROP TABLE IF EXISTS users;
  CREATE TABLE users (
    id    INTEGER PRIMARY KEY,
    name  TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    age   INTEGER
  );
`);

console.log('── CREATE ──');
const create = db.prepare('INSERT INTO users (name, email, age) VALUES (?, ?, ?)');
const a = create.run('Ada Lovelace', 'ada@example.com', 36);
const b = create.run('Alan Turing', 'alan@example.com', 41);
const c = create.run('Grace Hopper', 'grace@example.com', 85);
console.log(`inserted ids: ${a.lastInsertRowid}, ${b.lastInsertRowid}, ${c.lastInsertRowid}`);

console.log('── READ ──');
const all = db.prepare('SELECT id, name, email, age FROM users ORDER BY id').all();
console.table(all);

const one = db.prepare('SELECT * FROM users WHERE email = ?').get('alan@example.com');
console.log('lookup by email:', one);

console.log('── UPDATE ──');
const update = db.prepare('UPDATE users SET age = ? WHERE email = ?');
const u = update.run(37, 'ada@example.com');
console.log(`updated rows: ${u.changes}`);

console.log('── DELETE ──');
const del = db.prepare('DELETE FROM users WHERE email = ?');
const d = del.run('grace@example.com');
console.log(`deleted rows: ${d.changes}`);

console.log('── final state ──');
console.table(db.prepare('SELECT * FROM users ORDER BY id').all());

db.close();
