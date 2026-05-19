# examples-npm-better-sqlite3

Runnable samples for the [`better-sqlite3`](https://github.com/WiseLibs/better-sqlite3) npm package — a synchronous Node.js binding to SQLite.

## Layout

```
.
├── package.json            # npm scripts + better-sqlite3 dependency
├── test-installation.mjs   # smoke test: install + open + round-trip a row
├── run-all.mjs             # run every usecase script and report PASS/FAIL
├── data/                   # gitignored; *.db files land here at runtime
└── usecase/
    ├── 01-basic-crud.mjs           # Create / Read / Update / Delete
    ├── 02-prepared-statements.mjs  # positional, named, .all/.get/.iterate/.pluck/.raw/.expand
    ├── 03-transactions.mjs         # db.transaction(), rollback, nested savepoints
    ├── 04-joins-relations.mjs      # foreign keys, INNER + LEFT join, GROUP BY, ON DELETE CASCADE
    ├── 05-bulk-insert.mjs          # naive vs. transactioned insert perf comparison
    ├── 06-json-queries.mjs         # json_extract / json_each / json_array_length / json_set
    ├── 07-fts-search.mjs           # FTS5 virtual table, BM25, snippet(), highlight()
    └── 08-pragma-and-backup.mjs    # production pragmas + online backup API
```

## Quick start

```bash
npm install
npm run test:install       # verify install + connection
npm run usecase:all        # run every example
```

## Individual examples

| Script                          | Topic                                         |
| ------------------------------- | --------------------------------------------- |
| `npm run usecase:basic`         | CRUD against a file-backed database           |
| `npm run usecase:prepared`      | Prepared statements + row-shape variants      |
| `npm run usecase:transactions`  | Atomic multi-statement work + rollback        |
| `npm run usecase:joins`         | Two-table schema, FK cascade, joins, group-by |
| `npm run usecase:bulk`          | 10k-row insert: naive vs. one transaction     |
| `npm run usecase:json`          | JSON1 extension queries                       |
| `npm run usecase:fts`           | FTS5 full-text search + ranking + snippets    |
| `npm run usecase:pragma`        | Pragmas + online backup API                   |

## Cleanup

```bash
npm run clean              # remove generated *.db files under data/
```

## Notes

- `better-sqlite3` is a **native module**. `npm install` will pull a prebuilt binary for your Node version + platform when one is available, and otherwise fall back to `node-gyp rebuild`. The gyp fallback needs Python 3 and a C++ toolchain (Xcode CLT on macOS, build-essential on Linux, Visual Studio Build Tools on Windows).
- If `npm install` finishes without the binding (e.g. behind a proxy that blocks the prebuild download), force it with `npx prebuild-install` from inside `node_modules/better-sqlite3`, or do a full source build with `npm rebuild better-sqlite3 --build-from-source`.
- Every example writes to a separate file under `data/` so they can be run independently.
- Examples use `.mjs` (ESM). `better-sqlite3` is exposed as a default export.
