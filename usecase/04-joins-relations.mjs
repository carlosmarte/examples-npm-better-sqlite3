// 04-joins-relations.mjs
// Multi-table schema with a foreign key, INNER + LEFT joins, and an
// aggregate group-by query.

import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(here, '..', 'data');
mkdirSync(dataDir, { recursive: true });

const db = new Database(resolve(dataDir, 'relations.db'));
db.pragma('foreign_keys = ON');

db.exec(`
  DROP TABLE IF EXISTS posts;
  DROP TABLE IF EXISTS authors;

  CREATE TABLE authors (
    id   INTEGER PRIMARY KEY,
    name TEXT NOT NULL
  );

  CREATE TABLE posts (
    id        INTEGER PRIMARY KEY,
    author_id INTEGER NOT NULL REFERENCES authors(id) ON DELETE CASCADE,
    title     TEXT NOT NULL,
    likes     INTEGER NOT NULL DEFAULT 0
  );
`);

const seed = db.transaction(() => {
  const insAuthor = db.prepare('INSERT INTO authors (name) VALUES (?)');
  const ada   = insAuthor.run('Ada').lastInsertRowid;
  const alan  = insAuthor.run('Alan').lastInsertRowid;
  const grace = insAuthor.run('Grace').lastInsertRowid;

  const insPost = db.prepare('INSERT INTO posts (author_id, title, likes) VALUES (?, ?, ?)');
  insPost.run(ada,  'On the Analytical Engine', 42);
  insPost.run(ada,  'Note G',                    17);
  insPost.run(alan, 'Computing Machinery',       99);
  // Grace has no posts -> shows up only in LEFT JOIN
});
seed();

console.log('── INNER JOIN ──');
const innerRows = db.prepare(`
  SELECT a.name AS author, p.title, p.likes
  FROM   posts p
  JOIN   authors a ON a.id = p.author_id
  ORDER  BY p.likes DESC
`).all();
console.table(innerRows);

console.log('── LEFT JOIN (Grace included with NULL post) ──');
const leftRows = db.prepare(`
  SELECT a.name AS author, p.title
  FROM   authors a
  LEFT JOIN posts p ON p.author_id = a.id
  ORDER  BY a.name, p.title
`).all();
console.table(leftRows);

console.log('── GROUP BY + aggregate ──');
const agg = db.prepare(`
  SELECT a.name      AS author,
         COUNT(p.id) AS post_count,
         COALESCE(SUM(p.likes), 0) AS total_likes
  FROM   authors a
  LEFT JOIN posts p ON p.author_id = a.id
  GROUP  BY a.id
  ORDER  BY total_likes DESC
`).all();
console.table(agg);

console.log('── ON DELETE CASCADE ──');
db.prepare('DELETE FROM authors WHERE name = ?').run('Ada');
console.log('remaining posts after deleting Ada:');
console.table(db.prepare('SELECT * FROM posts').all());

db.close();
