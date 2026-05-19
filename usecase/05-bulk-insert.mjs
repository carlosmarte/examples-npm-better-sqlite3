// 05-bulk-insert.mjs
// Compare naive row-by-row insert vs. transaction-wrapped batch insert.
// Demonstrates the classic better-sqlite3 perf win: wrap N inserts in a
// db.transaction() and run it once.

import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(here, '..', 'data');
mkdirSync(dataDir, { recursive: true });

const db = new Database(resolve(dataDir, 'bulk.db'));
db.pragma('journal_mode = WAL');
db.pragma('synchronous = NORMAL');

db.exec(`
  DROP TABLE IF EXISTS events;
  CREATE TABLE events (
    id      INTEGER PRIMARY KEY,
    ts      INTEGER NOT NULL,
    source  TEXT NOT NULL,
    payload TEXT NOT NULL
  );
`);

const N = 10_000;
const rows = Array.from({ length: N }, (_, i) => ({
  ts: Date.now() + i,
  source: i % 2 === 0 ? 'api' : 'cron',
  payload: JSON.stringify({ i, msg: 'hello' }),
}));

const insert = db.prepare('INSERT INTO events (ts, source, payload) VALUES (@ts, @source, @payload)');

// 1. Naive: one statement run per row.
console.log(`── inserting ${N} rows individually (no transaction) ──`);
const t0 = process.hrtime.bigint();
for (const r of rows) insert.run(r);
const naiveMs = Number(process.hrtime.bigint() - t0) / 1e6;
console.log(`  took ${naiveMs.toFixed(1)} ms`);

// Reset for the fair comparison
db.exec('DELETE FROM events');

// 2. Transactioned: all inserts in one transaction.
const insertMany = db.transaction((batch) => {
  for (const r of batch) insert.run(r);
});

console.log(`── inserting ${N} rows inside one transaction ──`);
const t1 = process.hrtime.bigint();
insertMany(rows);
const txMs = Number(process.hrtime.bigint() - t1) / 1e6;
console.log(`  took ${txMs.toFixed(1)} ms`);

const speedup = (naiveMs / txMs).toFixed(1);
console.log(`── speedup: ${speedup}× ──`);

// 3. Bulk read-back sanity check.
const { c } = db.prepare('SELECT COUNT(*) AS c FROM events').get();
console.log(`row count: ${c}`);

const sample = db.prepare('SELECT id, ts, source FROM events ORDER BY id LIMIT 3').all();
console.log('first 3 rows:', sample);

db.close();
