// End-to-end checks for main.ts, run the way the harness runs it:
// node main.ts with MAKEFUN_INPUT_DIR and MAKEFUN_OUTPUT_DIR pointing at
// fresh directories. Run with: node test.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const main = join(here, 'main.ts');

const deep = (k) => '('.repeat(k) + ')'.repeat(k);

const cases = [
  ['brief-1', '([{}])()[]\n', 'true\n'],
  ['brief-2', '([)]\n(\n', 'false\nfalse\n'],
  ['empty-line', '\n', 'true\n'],
  ['two-empty-lines', '\n\n', 'true\ntrue\n'],
  ['trailing-empty-line', '()\n\n', 'true\ntrue\n'],
  ['spaces', '   \n', 'true\n'],
  ['crossed', '([)]\n', 'false\n'],
  ['extra-close', '())\n', 'false\n'],
  ['extra-open', '(()\n', 'false\n'],
  ['close-first', ')(\n', 'false\n'],
  ['mixed-kinds', '}{\n', 'false\n'],
  ['in-quotes', 'f(x[1], {"a": 2})\n', 'true\n'],
  ['broken-in-quotes', 'f(x[1), {"a": 2}]\n', 'false\n'],
  ['comment', '// ([)]\n', 'false\n'],
  ['lookalikes', '（）【】\n', 'true\n'],
  ['lookalike-plus-real', '（[\n', 'false\n'],
  ['vertical-tab', 'a\u000bb(c)\n', 'true\n'],
  ['line-separator', '(a\u2028b)\n', 'true\n'],
  ['nul', '(\u0000)\n', 'true\n'],
  ['bom', '\uFEFF()\n', 'true\n'],
  ['words', 'true false ( true )\n', 'true\n'],
  ['deep-ok', deep(10800) + '\n', 'true\n'],
  ['deep-fault', '('.repeat(10800) + ')'.repeat(10799) + '\n', 'false\n'],
  ['many-lines', '()\n'.repeat(1000), 'true\n'.repeat(1000)],
];

let failed = 0;
for (const [name, input, expect] of cases) {
  const root = mkdtempSync(join(tmpdir(), 'brackets-'));
  const inDir = join(root, 'in');
  const outDir = join(root, 'out');
  mkdirSync(inDir);
  writeFileSync(join(inDir, name + '.in'), input);
  try {
    execFileSync(process.execPath, [main], {
      env: { ...process.env, MAKEFUN_INPUT_DIR: inDir, MAKEFUN_OUTPUT_DIR: outDir },
      stdio: 'pipe',
    });
    const got = readFileSync(join(outDir, name + '.out'), 'utf8');
    if (got !== expect) {
      failed++;
      console.log('FAIL ' + name + ': got ' + JSON.stringify(got) + ' want ' + JSON.stringify(expect));
    } else {
      console.log('ok   ' + name);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}
if (failed > 0) {
  console.log(failed + ' case(s) failed');
  process.exit(1);
}
console.log('all ' + cases.length + ' cases passed');
