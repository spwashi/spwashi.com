import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { closeSync, openSync, readSync } from 'node:fs';

/* A bulk text edit on 2026-12-16 opened 23 pictures as UTF-8 and saved them
   again. Every byte it could not read became U+FFFD and the files died where
   nobody was looking. Three of those marks in the first 8 KB is the scar. */

const BINARY = /\.(?:avif|webp|png|jpe?g|gif|ico|woff2?|mp4|webm|mp3|pdf|wasm)$/i;
const SCAR = Buffer.from([0xef, 0xbf, 0xbd]);
const head = Buffer.alloc(8192);

function scars(file) {
  let handle;
  try { handle = openSync(file, 'r'); } catch { return 0; }
  const length = readSync(handle, head, 0, head.length, 0);
  closeSync(handle);
  let count = 0;
  for (let at = head.indexOf(SCAR); at !== -1 && at < length; at = head.indexOf(SCAR, at + 3)) count += 1;
  return count;
}

test('no picture, font or film has been saved as text', () => {
  const files = execFileSync('git', ['ls-files', '-z'], { maxBuffer: 1 << 28 }).toString().split('\0').filter((file) => BINARY.test(file));
  assert.ok(files.length > 1000);
  assert.deepEqual(files.filter((file) => scars(file) >= 3), [], 'restore it: git log -- <file>, then git show <commit before>:<file>');
});
