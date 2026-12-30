/**
 * offer-qr.js — local QR Model 2 byte encoding for ASCII shop URLs.
 * Three sizes, correction level L, mask 0. No remote image service sees a draft.
 * Each group lists the number of blocks and data bytes per block.
 */
const sizes = [
  { version: 6, centers: [6, 34], groups: [[2, 68]], parity: 18 },
  { version: 10, centers: [6, 28, 50], groups: [[2, 68], [2, 69]], parity: 18 },
  { version: 20, centers: [6, 34, 62, 90], groups: [[3, 107], [5, 108]], parity: 28 },
];

function multiply(a, b) {
  let result = 0;
  while (b) {
    if (b & 1) result ^= a;
    a = (a << 1) ^ (a & 128 ? 0x11d : 0);
    b >>>= 1;
  }
  return result;
}

function interleave(data, lengths, parity) {
  let divisor = [1], root = 1;
  for (let i = 0; i < parity; i++) {
    const next = [...divisor, 0];
    divisor.forEach((c, j) => { next[j + 1] ^= multiply(c, root); });
    divisor = next;
    root = multiply(root, 2);
  }
  const blocks = lengths.map((length) => data.splice(0, length));
  const checks = blocks.map((block) => {
    const remainder = [...block, ...Array(parity).fill(0)];
    for (let i = 0; i < block.length; i++) {
      const leading = remainder[i];
      divisor.forEach((c, j) => { remainder[i + j] ^= multiply(c, leading); });
    }
    return remainder.slice(block.length);
  });
  const words = [];
  for (const group of [blocks, checks]) {
    for (let i = 0; i < group.at(-1).length; i++) {
      for (const block of group) if (i < block.length) words.push(block[i]);
    }
  }
  return words;
}

export function offerQr(url) {
  const bytes = new TextEncoder().encode(url);
  const spec = sizes.find(({ version, groups }) =>
    bytes.length + (version < 10 ? 2 : 3) <= groups.reduce((n, [count, size]) => n + count * size, 0));
  if (!spec) throw new RangeError('Shorten the bundle to fit a QR code.');
  const { version, centers, groups, parity } = spec;
  const lengths = groups.flatMap(([count, size]) => Array(count).fill(size));
  const capacity = lengths.reduce((a, b) => a + b);
  const bits = (n, length) => n.toString(2).padStart(length, '0');
  const stream = '0100' + bits(bytes.length, version < 10 ? 8 : 16)
    + Array.from(bytes, (b) => bits(b, 8)).join('') + '0000';
  const data = stream.match(/.{8}/g).map((word) => parseInt(word, 2));
  for (let i = 0; data.length < capacity; i++) data.push(i % 2 ? 17 : 236);
  const words = interleave(data, lengths, parity);
  const n = 17 + 4 * version;
  const grid = Array.from({ length: n }, () => Array(n).fill(null));
  const square = (x, y, radius, dark) => {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (grid[y + dy]?.[x + dx] !== undefined) grid[y + dy][x + dx] = dark(Math.max(Math.abs(dx), Math.abs(dy)));
      }
    }
  };
  for (let i = 0; i < n; i++) grid[6][i] = grid[i][6] = i % 2 === 0;
  for (const [x, y] of [[3, 3], [n - 4, 3], [3, n - 4]]) square(x, y, 4, (r) => r === 3 || r < 2);
  for (const x of centers) for (const y of centers) {
    if (x === 6 && (y === 6 || y === n - 7) || y === 6 && x === n - 7) continue;
    square(x, y, 2, (r) => r !== 1);
  }
  // Format and version information, in both mirrored locations.
  const format = 0x77c4;
  for (let i = 0; i < 15; i++) {
    const dark = Boolean(format & (1 << i));
    if (i < 8) grid[8][n - 1 - i] = dark;
    else grid[n - 15 + i][8] = dark;
    if (i < 8) grid[i < 6 ? i : i + 1][8] = dark;
    else grid[8][i === 8 ? 7 : 14 - i] = dark;
  }
  grid[n - 8][8] = true;
  if (version >= 7) {
    const code = version === 10 ? 0x0a4d3 : 0x149a6;
    for (let i = 0; i < 18; i++) {
      const a = n - 11 + i % 3, b = Math.floor(i / 3);
      grid[a][b] = grid[b][a] = Boolean(code & (1 << i));
    }
  }
  let bit = 0, up = true;
  for (let right = n - 1; right > 0; right -= 2) {
    if (right === 6) right--;
    for (let i = 0; i < n; i++) {
      const y = up ? n - i - 1 : i;
      for (const x of [right, right - 1]) {
        if (grid[y][x] !== null) continue;
        const dark = Boolean(words[bit >> 3] & (128 >> (bit % 8)));
        grid[y][x] = dark !== ((x + y) % 2 === 0);
        bit++;
      }
    }
    up = !up;
  }
  return grid;
}
