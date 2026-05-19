// test-installation.mjs
// Smoke test: verifies that better-sqlite3 is installed correctly,
// can open an in-memory database, run pragmas, and round-trip a row.

import Database from 'better-sqlite3';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const pkg = require('better-sqlite3/package.json');

console.log('─── better-sqlite3 installation test ───');
console.log(`better-sqlite3 version : ${pkg.version}`);
console.log(`node version           : ${process.version}`);
console.log(`platform               : ${process.platform} (${process.arch})`);

// 1. Open an in-memory database
const db = new Database(':memory:');
console.log(`open ':memory:'        : ok`);

// 2. Check SQLite engine version via pragma
const sqliteVersion = db.prepare('SELECT sqlite_version() AS v').get().v;
console.log(`sqlite engine version  : ${sqliteVersion}`);

// 3. Round-trip a row
db.exec(`CREATE TABLE ping (id INTEGER PRIMARY KEY, msg TEXT NOT NULL)`);
const insert = db.prepare('INSERT INTO ping (msg) VALUES (?)');
const info = insert.run('hello better-sqlite3');
console.log(`insert lastInsertRowid : ${info.lastInsertRowid}`);
console.log(`insert changes         : ${info.changes}`);

const row = db.prepare('SELECT id, msg FROM ping WHERE id = ?').get(info.lastInsertRowid);
console.log(`round-trip row         : ${JSON.stringify(row)}`);

// 4. Confirm WAL mode pragma works (even though :memory: stays memory)
const journalMode = db.pragma('journal_mode = WAL', { simple: true });
console.log(`pragma journal_mode    : ${journalMode}`);

db.close();
console.log(`close                  : ok`);
console.log('─── PASS ───');
