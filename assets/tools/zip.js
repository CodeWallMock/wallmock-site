// Writes a ZIP (files stored as they are) and notes 300 DPI inside JPEG and PNG files. Everything stays in the browser's memory.
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
export function crc32(bytes) { let c = 0xffffffff; for (let i = 0; i < bytes.length; i++) c = TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

const text = new TextEncoder();
/** [{ name, data: Uint8Array }] -> the parts of a ZIP, ready for new Blob(parts). */
export function zip(files, when = new Date()) {
  const time = (when.getHours() << 11) | (when.getMinutes() << 5) | (when.getSeconds() >> 1), date = ((when.getFullYear() - 1980) << 9) | ((when.getMonth() + 1) << 5) | when.getDate();
  const parts = [], central = []; let at = 0, size = 0; const names = new Set();
  for (const f of files) {
    if (names.has(f.name)) throw new Error("two files with one name"); names.add(f.name);
    const name = text.encode(f.name), crc = crc32(f.data), n = f.data.length;
    const h = (sig, extra) => { const v = new DataView(new ArrayBuffer(sig === 0x04034b50 ? 30 : 46)); let o = 0; const w2 = (x) => { v.setUint16(o, x, true); o += 2; }, w4 = (x) => { v.setUint32(o, x, true); o += 4; }; w4(sig); if (extra) w2(20); w2(20); w2(0x0800); w2(0); w2(time); w2(date); w4(crc); w4(n); w4(n); w2(name.length); w2(0); if (extra) { w2(0); w2(0); w2(0); w4(0); w4(at); } return new Uint8Array(v.buffer); };
    parts.push(h(0x04034b50), name, f.data); const c = h(0x02014b50, true); central.push(c, name); size += c.length + name.length; at += 30 + name.length + n;
  }
  const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
  return [...parts, ...central, new Uint8Array(e.buffer)];
}

/** Notes a print resolution inside a JPEG or PNG. No pixel changes; a file of another kind comes back as it is. */
export function withDpi(b, dpi = 300) {
  if (b[0] === 0xff && b[1] === 0xd8) {
    if (b[2] === 0xff && b[3] === 0xe0 && b[6] === 0x4a && b[7] === 0x46) { const o = b.slice(); o[13] = 1; o[14] = o[16] = dpi >> 8; o[15] = o[17] = dpi & 255; return o; }
    const app0 = [0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 1, dpi >> 8, dpi & 255, dpi >> 8, dpi & 255, 0, 0], o = new Uint8Array(b.length + app0.length);
    o.set(b.subarray(0, 2)); o.set(app0, 2); o.set(b.subarray(2), 2 + app0.length); return o;
  }
  if (b[0] === 0x89 && b[1] === 0x50) {
    const v = new DataView(new ArrayBuffer(21)), ppm = Math.round(dpi / 0.0254); v.setUint32(0, 9); [0x70, 0x48, 0x59, 0x73].forEach((c, i) => v.setUint8(4 + i, c)); v.setUint32(8, ppm); v.setUint32(12, ppm); v.setUint8(16, 1);
    const chunk = new Uint8Array(v.buffer); v.setUint32(17, crc32(chunk.subarray(4, 17)));
    const keep = [b.subarray(0, 33)]; let n = 33; // signature and IHDR, then the new note, then everything else except an older note
    keep.push(chunk);
    while (n < b.length) { const len = new DataView(b.buffer, b.byteOffset + n, 8).getUint32(0), kind = String.fromCharCode(...b.subarray(n + 4, n + 8)); if (kind === "IDAT") { keep.push(b.subarray(n)); break; } if (kind !== "pHYs") keep.push(b.subarray(n, n + 12 + len)); n += 12 + len; }
    const o = new Uint8Array(keep.reduce((s, k) => s + k.length, 0)); let at = 0; for (const k of keep) { o.set(k, at); at += k.length; } return o;
  }
  return b;
}
