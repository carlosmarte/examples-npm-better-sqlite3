// 02-prepared-statements.mjs
// Demonstrate prepared statements with positional, named, and array binding,
// plus the .get / .all / .iterate / .pluck row-shape variants.

import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(here, '..', 'data');
mkdirSync(dataDir, { recursive: true });

const db = new Database(resolve(dataDir, 'prepared.db'));

db.exec(`
  DROP TABLE IF EXISTS products;
  CREATE TABLE products (
    sku    TEXT PRIMARY KEY,
    name   TEXT NOT NULL,
    price  REAL NOT NULL,
    stock  INTEGER NOT NULL DEFAULT 0
  );
`);

// 1. Positional parameters with ?
const insertPos = db.prepare('INSERT INTO products (sku, name, price, stock) VALUES (?, ?, ?, ?)');
insertPos.run('SKU-001', 'Widget',  9.99,  100);
insertPos.run('SKU-002', 'Gadget',  14.50, 25);

// 2. Named parameters with @name / :name / $name
const insertNamed = db.prepare(`
  INSERT INTO products (sku, name, price, stock)
  VALUES (@sku, @name, @price, @stock)
`);
insertNamed.run({ sku: 'SKU-003', name: 'Sprocket', price: 3.25,  stock: 500 });
insertNamed.run({ sku: 'SKU-004', name: 'Cog',      price: 12.00, stock: 0 });

console.log('── .all() (array of objects) ──');
console.table(db.prepare('SELECT * FROM products ORDER BY sku').all());

console.log('── .get() (single row) ──');
console.log(db.prepare('SELECT * FROM products WHERE sku = ?').get('SKU-003'));

console.log('── .pluck() (first column only) ──');
const skus = db.prepare('SELECT sku FROM products ORDER BY sku').pluck().all();
console.log(skus);

console.log('── .iterate() (streaming row-by-row) ──');
const stream = db.prepare('SELECT sku, name, price FROM products WHERE price < ? ORDER BY price');
for (const row of stream.iterate(10)) {
  console.log(`  ${row.sku.padEnd(8)} ${row.name.padEnd(10)} $${row.price.toFixed(2)}`);
}

console.log('── .raw() (array rows instead of objects) ──');
const rawRows = db.prepare('SELECT sku, price FROM products ORDER BY sku').raw().all();
console.log(rawRows);

console.log('── .expand() (qualified column names across joined tables) ──');
const expanded = db.prepare('SELECT sku, name FROM products WHERE sku = ?').expand().get('SKU-001');
console.log(expanded);

db.close();
