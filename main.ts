'use strict';
// Balanced brackets checker for the make.fun bounty
// "First to pass: balanced brackets checker".
//
// Reads the single <id>.in file of the input directory and writes <id>.out
// to the output directory: one lowercase word per input line, true when the
// line's brackets are balanced and properly nested, false otherwise.
// Only the six characters ( ) [ ] { } count; every other byte is ignored.
// Lines end at LF and nowhere else. Node 22+, standard library only.

const fs = require('node:fs');
const path = require('node:path');

const LF = 0x0a;

function isOpen(b) {
  return b === 0x28 || b === 0x5b || b === 0x7b; // ( [ {
}

function isClose(b) {
  return b === 0x29 || b === 0x5d || b === 0x7d; // ) ] }
}

// ( and ) differ by 1; [ and ] and { and } differ by 2. No crossed pair
// of an opener and a closer ever differs by 1 or 2, so this is exact.
function matches(open, close) {
  const d = close - open;
  return d === 1 || d === 2;
}

// One pass over the raw bytes. Brackets are ASCII, so a multi-byte UTF-8
// character can never be mistaken for one, and no decoding is needed.
function solve(buf) {
  const out = [];
  const stack = [];
  let ok = true;
  const n = buf.length;
  for (let i = 0; i < n; i++) {
    const b = buf[i];
    if (b === LF) {
      out.push(ok && stack.length === 0 ? 'true' : 'false');
      stack.length = 0;
      ok = true;
    } else if (ok) {
      if (isOpen(b)) {
        stack.push(b);
      } else if (isClose(b)) {
        const open = stack.pop();
        if (open === undefined || !matches(open, b)) ok = false;
      }
    }
  }
  // Defensive: a final line that lacks its LF still gets its verdict.
  if (n > 0 && buf[n - 1] !== LF) {
    out.push(ok && stack.length === 0 ? 'true' : 'false');
  }
  return out.length === 0 ? '' : out.join('\n') + '\n';
}

function main() {
  const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  const name = fs
    .readdirSync(inputDir)
    .filter((f) => f.endsWith('.in'))
    .sort()[0];
  if (name === undefined) throw new Error('no .in file in ' + inputDir);
  const id = name.slice(0, -'.in'.length);
  const buf = fs.readFileSync(path.join(inputDir, name));
  const text = solve(buf);
  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(path.join(outputDir, id + '.out'), text);
}

main();
