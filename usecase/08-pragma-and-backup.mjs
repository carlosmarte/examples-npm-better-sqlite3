// 08-pragma-and-backup.mjs
// Practical pragma tuning + the online backup API.

import Database from 'better-sqlite3';
import { mkdirSync, statSync, existsSync, unlinkSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(here, '..', 'data');
mkdirSync(dataDir, { recursive: true });

const dbPath     = resolve(dataDir, 'pragma.db');
const backupPath = resolve(dataDir, `backup-${Date.now()}.db`);

const db = new Database(dbPath);

// 1. Common production pragmas.
console.log('── applying pragmas ──');
const pragmas = {
  journal_mode: 'WAL',     // concurrent readers + one writer
  synchronous:  'NORMAL',  // safe with WAL, much faster than FULL
  foreign_keys: 'ON',      // SQLite turns these off by default — opt in
  temp_store:   'MEMORY',  // keep temp btrees in RAM
  busy_timeout: 5000,      // wait up to 5s on a locked db before erroring
  cache_size:   -64_000,   // negative = KiB; here ~64 MiB
};
for (const [k, v] of Object.entries(pragmas)) {
  const result = db.pragma(`${k} = ${v}`, { simple: true });
  console.log(`  ${k.padEnd(15)} → ${result}`);
}

// 2. Read pragmas back to confirm.
console.log('── current settings ──');
for (const k of Object.keys(pragmas)) {
  console.log(`  ${k.padEnd(15)} = ${db.pragma(k, { simple: true })}`);
}

// 3. Seed some data so the backup has something to copy.
db.exec(`
  DROP TABLE IF EXISTS items;
  CREATE TABLE items (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
`);
const insertMany = db.transaction((names) => {
  const stmt = db.prepare('INSERT INTO items (name) VALUES (?)');
  for (const n of names) stmt.run(n);
});
insertMany(['alpha', 'bravo', 'charlie', 'delta', 'echo']);

const { c } = db.prepare('SELECT COUNT(*) AS c FROM items').get();
console.log(`── seeded ${c} rows ──`);

// 4. Online backup. db.backup() returns a Promise that resolves with progress.
console.log(`── backing up to ${backupPath.split('/').slice(-2).join('/')} ──`);
if (existsSync(backupPath)) unlinkSync(backupPath);

await db.backup(backupPath, {
  progress({ totalPages, remainingPages }) {
    if (totalPages > 0) {
      const done = totalPages - remainingPages;
      console.log(`  progress: ${done}/${totalPages} pages`);
    }
    return 100; // copy 100 pages per step
  },
});

const bytes = statSync(backupPath).size;
console.log(`  backup size: ${bytes} bytes`);

// 5. Verify by opening the backup read-only and counting rows.
const restored = new Database(backupPath, { readonly: true });
const restoredCount = restored.prepare('SELECT COUNT(*) AS c FROM items').get().c;
console.log(`  restored row count: ${restoredCount}`);
restored.close();

// 6. Cleanup
db.close();
console.log('── done ──');
