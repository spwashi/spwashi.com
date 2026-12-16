// Local study files never leave the device. The bounded palette sample is only
// used in the studio; public --sref addresses are a separate explicit input.
export function extractPalette(rgba) {
  const bins = new Map();
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    if (rgba[i + 3] < 128) continue;
    const r = rgba[i] >> 4, g = rgba[i + 1] >> 4, b = rgba[i + 2] >> 4;
    const key = (r << 8) | (g << 4) | b;
    bins.set(key, (bins.get(key) ?? 0) + 1);
  }
  const colors = [...bins].sort((a, b) => b[1] - a[1]).slice(0, 32).map(([key]) => [((key >> 8) & 15) * 17, ((key >> 4) & 15) * 17, (key & 15) * 17]);
  if (!colors.length) return [];
  colors.sort((a, b) => (0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]) - (0.2126 * b[0] + 0.7152 * b[1] + 0.0722 * b[2]));
  return [0, 1, 2, 3].map((i) => colors[Math.round(i * (colors.length - 1) / 3)]).map((rgb) => `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`);
}

function database() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("texture-studies", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("studies", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function transaction(mode, action) {
  const db = await database();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("studies", mode);
      const request = action(tx.objectStore("studies"));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}
export const listStudies = () => transaction("readonly", (store) => store.getAll());
export const saveStudy = (study) => transaction("readwrite", (store) => store.put(study));
export const deleteStudy = (id) => transaction("readwrite", (store) => store.delete(id));

export async function prepareStudy(file) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 12 * 1024 * 1024) throw new Error("Choose a PNG, JPEG or WebP under 12 MB.");
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 64; canvas.height = 64;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Image sampling is unavailable in this browser.");
    ctx.drawImage(bitmap, 0, 0, 64, 64);
    return { id: crypto.randomUUID(), name: file.name.slice(0, 100) || "Pasted image", blob: file, palette: extractPalette(ctx.getImageData(0, 0, 64, 64).data) };
  } finally { bitmap.close(); }
}

// A small uncompressed ZIP: the image derivatives are already compressed.
export function zipFiles(files) {
  const encoder = new TextEncoder();
  const locals = [], central = [];
  let offset = 0;
  const u16 = (view, at, value) => view.setUint16(at, value, true);
  const u32 = (view, at, value) => view.setUint32(at, value >>> 0, true);
  const crc = (bytes) => {
    let n = 0xffffffff;
    for (const byte of bytes) {
      n ^= byte;
      for (let i = 0; i < 8; i += 1) n = (n >>> 1) ^ (0xedb88320 & -(n & 1));
    }
    return (n ^ 0xffffffff) >>> 0;
  };
  for (const { name, bytes } of files) {
    const filename = encoder.encode(name), checksum = crc(bytes);
    const local = new Uint8Array(30 + filename.length);
    const l = new DataView(local.buffer);
    u32(l, 0, 0x04034b50); u16(l, 4, 20); u16(l, 6, 0x0800); u32(l, 14, checksum);
    u32(l, 18, bytes.length); u32(l, 22, bytes.length); u16(l, 26, filename.length); local.set(filename, 30);
    const dir = new Uint8Array(46 + filename.length);
    const d = new DataView(dir.buffer);
    u32(d, 0, 0x02014b50); u16(d, 4, 20); u16(d, 6, 20); u16(d, 8, 0x0800);
    u32(d, 16, checksum); u32(d, 20, bytes.length); u32(d, 24, bytes.length); u16(d, 28, filename.length); u32(d, 42, offset); dir.set(filename, 46);
    locals.push(local, bytes); central.push(dir); offset += local.length + bytes.length;
  }
  const size = central.reduce((n, part) => n + part.length, 0);
  const end = new Uint8Array(22), view = new DataView(end.buffer);
  u32(view, 0, 0x06054b50); u16(view, 8, files.length); u16(view, 10, files.length); u32(view, 12, size); u32(view, 16, offset);
  return new Blob([...locals, ...central, end], { type: "application/zip" });
}

export async function exportStudy(study) {
  const bitmap = await createImageBitmap(study.blob, { imageOrientation: "from-image" });
  const name = study.name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "study";
  try {
    const derivative = async (limit, type, quality) => {
      const scale = Math.min(1, limit / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Image conversion is unavailable.");
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, quality));
      if (!blob || blob.type !== type) throw new Error(`This browser cannot export ${type}.`);
      return new Uint8Array(await blob.arrayBuffer());
    };
    const metadata = new TextEncoder().encode(JSON.stringify({ name: study.name, palette: study.palette }, null, 2));
    return { name: `${name}-study.zip`, blob: zipFiles([
      { name: `${name}-style.jpg`, bytes: await derivative(1280, "image/jpeg", 0.84) },
      { name: `${name}-preview.webp`, bytes: await derivative(320, "image/webp", 0.78) },
      { name: `${name}-metadata.json`, bytes: metadata },
    ]) };
  } finally { bitmap.close(); }
}
