// run-all.mjs
// Sequentially run every usecase script, surfacing PASS/FAIL per script.

import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const useDir = resolve(here, 'usecase');

const scripts = readdirSync(useDir)
  .filter((f) => f.endsWith('.mjs'))
  .sort();

function run(script) {
  return new Promise((resolveRun) => {
    const child = spawn(process.execPath, [resolve(useDir, script)], {
      stdio: 'inherit',
    });
    child.on('exit', (code) => resolveRun(code ?? 1));
  });
}

const results = [];
for (const script of scripts) {
  console.log(`\n══════════ ${script} ══════════`);
  const code = await run(script);
  results.push({ script, code });
}

console.log('\n══════════ summary ══════════');
let failed = 0;
for (const { script, code } of results) {
  const tag = code === 0 ? 'PASS' : `FAIL (exit ${code})`;
  if (code !== 0) failed++;
  console.log(`  ${tag.padEnd(16)} ${script}`);
}

process.exit(failed === 0 ? 0 : 1);
