// Reads the PNGs raster.js writes, for the raster tests.
//
// A committed tile is compared by its image, not its bytes: the pixels and
// every chunk but IDAT must match, and IDAT is compared after inflating. A
// different zlib (a newer Node) deflates the same rows to different bytes,
// and deepEqual on two large differing Buffers spends minutes writing its
// diff, which stalled check:workers.
import { inflateSync } from "node:zlib";

function chunks(png) {
  const out = [];
  for (let offset = 8; offset < png.length;) {
    const length = png.readUInt32BE(offset);
    out.push({ type: png.toString("ascii", offset + 4, offset + 8), data: png.subarray(offset + 8, offset + 8 + length) });
    offset += length + 12;
  }
  return out;
}

/** The filtered rows a PNG's IDAT chunks inflate to. */
export function pngRows(png) {
  return inflateSync(Buffer.concat(chunks(png).filter((chunk) => chunk.type === "IDAT").map((chunk) => chunk.data)));
}

/** True when two PNGs hold the same image and the same chunks around it. */
export function sameImage(a, b) {
  const around = (png) => Buffer.concat(chunks(png).filter((chunk) => chunk.type !== "IDAT").flatMap((chunk) => [Buffer.from(chunk.type), chunk.data]));
  return around(a).equals(around(b)) && pngRows(a).equals(pngRows(b));
}

/** A reader for one 4-bit palette index at (x, y) in a square tile. */
export function indexes(png, tile) {
  const rows = pngRows(png);
  const stride = 1 + tile / 2;
  return (x, y) => {
    const byte = rows[y * stride + 1 + Math.floor(x / 2)];
    return x % 2 ? byte & 15 : byte >> 4;
  };
}
