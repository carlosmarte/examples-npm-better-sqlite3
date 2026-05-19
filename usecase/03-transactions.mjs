// 03-transactions.mjs
// Demonstrate db.transaction() — atomic multi-statement work, including
// rollback on thrown errors and nested savepoints.

import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(here, '..', 'data');
mkdirSync(dataDir, { recursive: true });

const db = new Database(resolve(dataDir, 'transactions.db'));

db.exec(`
  DROP TABLE IF EXISTS accounts;
  CREATE TABLE accounts (
    id      INTEGER PRIMARY KEY,
    owner   TEXT NOT NULL,
    balance INTEGER NOT NULL CHECK (balance >= 0)
  );
  INSERT INTO accounts (owner, balance) VALUES ('alice', 1000), ('bob', 500);
`);

const debit  = db.prepare('UPDATE accounts SET balance = balance - ? WHERE owner = ?');
const credit = db.prepare('UPDATE accounts SET balance = balance + ? WHERE owner = ?');

// 1. Wrap a sequence of mutations in a single transaction.
const transfer = db.transaction((from, to, amount) => {
  debit.run(amount, from);
  credit.run(amount, to);
});

console.log('── before transfer ──');
console.table(db.prepare('SELECT * FROM accounts').all());

transfer('alice', 'bob', 200);

console.log('── after $200 alice → bob ──');
console.table(db.prepare('SELECT * FROM accounts').all());

// 2. Rollback: the CHECK constraint will reject a negative balance.
//    The transaction wrapper re-throws AND rolls back everything inside.
console.log('── attempting overdraft (should rollback) ──');
try {
  transfer('alice', 'bob', 10_000);
} catch (err) {
  console.log(`  caught: ${err.code} — ${err.message}`);
}

console.log('── after failed overdraft (unchanged) ──');
console.table(db.prepare('SELECT * FROM accounts').all());

// 3. Nested transactions become SAVEPOINTs. Inner failures don't abort the outer
//    transaction if you catch them.
const monthlyJob = db.transaction(() => {
  credit.run(50, 'alice'); // interest

  try {
    transfer('bob', 'alice', 99_999); // will fail → inner SAVEPOINT rolls back
  } catch {
    // swallow; outer transaction continues
  }

  credit.run(25, 'bob'); // bonus
});

monthlyJob();

console.log('── after monthly job (interest + bonus applied, overdraft skipped) ──');
console.table(db.prepare('SELECT * FROM accounts').all());

// 4. .deferred / .immediate / .exclusive variants pre-set the lock mode.
const reportSafely = db.transaction(() => {
  return db.prepare('SELECT SUM(balance) AS total FROM accounts').get();
});
console.log('── deferred read transaction ──');
console.log(reportSafely.deferred());

db.close();
