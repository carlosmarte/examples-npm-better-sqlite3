// 07-fts-search.mjs
// Full-text search with FTS5 virtual tables, including BM25 ranking and
// snippet highlighting.

import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(here, '..', 'data');
mkdirSync(dataDir, { recursive: true });

const db = new Database(resolve(dataDir, 'fts.db'));

// FTS5 virtual table. The `content=''` form is a "contentless" table — fine
// for small examples; for production prefer an external-content table that
// mirrors a real source table.
db.exec(`
  DROP TABLE IF EXISTS articles;
  CREATE VIRTUAL TABLE articles USING fts5(title, body, tokenize = 'porter');
`);

const insert = db.prepare('INSERT INTO articles (title, body) VALUES (?, ?)');
insert.run('SQLite intro',   'SQLite is a self-contained, embedded relational database engine.');
insert.run('Why prepared',   'Prepared statements compile SQL once and bind parameters safely.');
insert.run('better-sqlite3', 'better-sqlite3 is a synchronous Node binding to SQLite with great performance.');
insert.run('FTS5 ranking',   'FTS5 ranks results with the BM25 algorithm by default and supports custom weights.');
insert.run('Backups',        'Use the online backup API to snapshot a live database without blocking writers.');

console.log('── basic MATCH query ──');
const hits = db.prepare(`
  SELECT rowid, title
  FROM   articles
  WHERE  articles MATCH ?
  ORDER  BY rank
`).all('sqlite');
console.table(hits);

console.log('── phrase + boolean operators ──');
const boolHits = db.prepare(`
  SELECT title
  FROM   articles
  WHERE  articles MATCH ?
  ORDER  BY rank
`).all('prepared AND statements');
console.table(boolHits);

console.log('── BM25 ranking score (lower = better) ──');
const ranked = db.prepare(`
  SELECT title, bm25(articles) AS score
  FROM   articles
  WHERE  articles MATCH ?
  ORDER  BY score
`).all('sqlite');
console.table(ranked);

console.log('── snippet() with highlight markers ──');
const snippets = db.prepare(`
  SELECT title,
         snippet(articles, 1, '«', '»', '…', 8) AS preview
  FROM   articles
  WHERE  articles MATCH ?
  ORDER  BY rank
`).all('database OR statements');
console.table(snippets);

console.log('── highlight() over the full column ──');
const highlights = db.prepare(`
  SELECT title,
         highlight(articles, 1, '<b>', '</b>') AS body_html
  FROM   articles
  WHERE  articles MATCH ?
  LIMIT  2
`).all('backup OR ranks');
console.table(highlights);

db.close();
