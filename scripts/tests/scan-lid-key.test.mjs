import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const KEY = fileURLToPath(new URL('../../.agents/skills/image-optimize/scripts/key-scan-lid.sh', import.meta.url));
const noMagick = spawnSync('magick', ['-version']).status !== 0 && 'ImageMagick is not installed here';

test('the lid key lists every gap in the paper and keeps the marker it is handed', { skip: noMagick }, () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'lid-key-'));
  try {
    const scan = path.join(dir, 'scan.png');
    // Paper on the scanner lid, with a block of marker on it and a hole through it.
    execFileSync('magick', ['-size', '260x180', 'xc:rgb(47,49,55)', '-fill', 'rgb(234,231,231)', '-draw', 'rectangle 30,30 230,150',
      '-fill', 'rgb(57,55,59)', '-draw', 'rectangle 50,60 90,100', '-fill', 'rgb(47,49,55)', '-draw', 'rectangle 150,60 200,100', scan]);
    const cut = (keep) => {
      const out = path.join(dir, 'out.png');
      execFileSync('sh', [KEY, scan, out], { env: { ...process.env, KEEP_INK: keep } });
      const at = (x, y) => Number(execFileSync('magick', [out, '-alpha', 'extract', '-format', `%[fx:p{${x},${y}}]`, 'info:'], { encoding: 'utf8' }));
      return { marker: at(70, 80), hole: at(175, 80), lid: at(8, 90), paper: at(120, 80), gaps: readFileSync(`${out}.gaps`, 'utf8').trim().split('\n') };
    };
    const first = cut('');
    assert.deepEqual([first.marker, first.hole, first.lid, first.paper], [0, 0, 0, 1], 'broad marker clears like a hole');
    assert.equal(first.gaps.length, 2, 'and both are listed for the eye');
    const marker = first.gaps.map((line) => line.split(' ')[0]).find((box) => /\+5\d\+/.test(box));
    const second = cut(marker);
    assert.deepEqual([second.marker, second.hole, second.lid, second.paper], [1, 0, 0, 1], 'the marker comes back and the hole stays open');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
