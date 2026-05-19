// 06-json-queries.mjs
// Store JSON as TEXT and query into it with the SQLite JSON1 functions
// (json_extract, json_each, json_array_length).

import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(here, '..', 'data');
mkdirSync(dataDir, { recursive: true });

const db = new Database(resolve(dataDir, 'json.db'));

db.exec(`
  DROP TABLE IF EXISTS docs;
  CREATE TABLE docs (
    id   INTEGER PRIMARY KEY,
    data TEXT NOT NULL CHECK (json_valid(data))
  );
`);

const insert = db.prepare('INSERT INTO docs (data) VALUES (json(?))');
const docs = [
  { user: 'ada',   role: 'admin',  tags: ['math', 'logic'],     active: true  },
  { user: 'alan',  role: 'editor', tags: ['logic', 'crypto'],   active: true  },
  { user: 'grace', role: 'admin',  tags: ['compilers'],         active: false },
  { user: 'linus', role: 'viewer', tags: ['kernel', 'systems'], active: true  },
];
for (const d of docs) insert.run(JSON.stringify(d));

console.log('── json_extract: pull scalar fields ──');
const summary = db.prepare(`
  SELECT id,
         json_extract(data, '$.user') AS user,
         json_extract(data, '$.role') AS role,
         json_extract(data, '$.active') AS active
  FROM   docs
  ORDER  BY id
`).all();
console.table(summary);

console.log('── filter on a json field ──');
const admins = db.prepare(`
  SELECT json_extract(data, '$.user') AS user
  FROM   docs
  WHERE  json_extract(data, '$.role') = 'admin'
`).all();
console.log(admins);

console.log('── json_array_length ──');
const tagCounts = db.prepare(`
  SELECT json_extract(data, '$.user') AS user,
         json_array_length(data, '$.tags') AS tag_count
  FROM   docs
  ORDER  BY tag_count DESC
`).all();
console.table(tagCounts);

console.log('── json_each: unnest an array ──');
const flatTags = db.prepare(`
  SELECT json_extract(d.data, '$.user') AS user,
         t.value                         AS tag
  FROM   docs d, json_each(d.data, '$.tags') t
  ORDER  BY user, tag
`).all();
console.table(flatTags);

console.log('── json_set: mutate a stored doc ──');
db.prepare(`
  UPDATE docs
  SET    data = json_set(data, '$.active', json('false'))
  WHERE  json_extract(data, '$.user') = 'alan'
`).run();
const after = db.prepare(`
  SELECT json_extract(data, '$.user') AS user,
         json_extract(data, '$.active') AS active
  FROM   docs WHERE json_extract(data, '$.user') = 'alan'
`).get();
console.log(after);

db.close();
