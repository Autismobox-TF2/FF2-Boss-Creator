// Reads Valve textures (.vtf) into plain RGBA pixels.

// format number: [bits per pixel, reader]. DXT formats are handled apart.
const px = {
  0: [32, (s, p) => [s[p], s[p + 1], s[p + 2], s[p + 3]]], // RGBA8888
  1: [32, (s, p) => [s[p + 3], s[p + 2], s[p + 1], s[p]]], // ABGR8888
  2: [24, (s, p) => [s[p], s[p + 1], s[p + 2], 255]], // RGB888
  3: [24, (s, p) => [s[p + 2], s[p + 1], s[p], 255]], // BGR888
  5: [8, (s, p) => [s[p], s[p], s[p], 255]], // I8
  6: [16, (s, p) => [s[p], s[p], s[p], s[p + 1]]], // IA88
  8: [8, (s, p) => [255, 255, 255, s[p]]], // A8
  11: [32, (s, p) => [s[p + 1], s[p + 2], s[p + 3], s[p]]], // ARGB8888
  12: [32, (s, p) => [s[p + 2], s[p + 1], s[p], s[p + 3]]], // BGRA8888
  16: [32, (s, p) => [s[p + 2], s[p + 1], s[p], 255]], // BGRX8888
  4: [16, (s, p) => { const c = s[p] | (s[p + 1] << 8); return [(c & 31) * 8.23, ((c >> 5) & 63) * 4.05, (c >> 11) * 8.23, 255]; }], // RGB565
  17: [16, (s, p) => { const c = s[p] | (s[p + 1] << 8); return [(c >> 11) * 8.23, ((c >> 5) & 63) * 4.05, (c & 31) * 8.23, 255]; }], // BGR565
  19: [16, (s, p) => [(s[p + 1] & 15) * 17, (s[p] >> 4) * 17, (s[p] & 15) * 17, (s[p + 1] >> 4) * 17]], // BGRA4444
};
const dxt = { 13: 8, 20: 8, 14: 16, 15: 16 }; // bytes per 4x4 block

function size(format, w, h) {
  if (dxt[format]) return Math.max(1, (w + 3) >> 2) * Math.max(1, (h + 3) >> 2) * dxt[format];
  return (w * h * (format === 24 ? 64 : px[format]?.[0])) >> 3;
}

function decodeDxt(src, start, w, h, format) {
  const out = new Uint8ClampedArray(w * h * 4), c = new Uint8ClampedArray(16), a = new Uint8ClampedArray(8);
  const step = dxt[format];
  let p = start;
  for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4, p += step) {
    const q = step === 16 ? p + 8 : p;
    const c0 = src[q] | (src[q + 1] << 8), c1 = src[q + 2] | (src[q + 3] << 8);
    for (const [n, v] of [[0, c0], [4, c1]]) {
      c[n] = (v >> 11) * 8.23; c[n + 1] = ((v >> 5) & 63) * 4.05; c[n + 2] = (v & 31) * 8.23; c[n + 3] = 255;
    }
    const four = c0 > c1 || step === 16;
    for (let n = 0; n < 3; n++) {
      c[8 + n] = four ? (2 * c[n] + c[4 + n]) / 3 : (c[n] + c[4 + n]) / 2;
      c[12 + n] = four ? (c[n] + 2 * c[4 + n]) / 3 : 0;
    }
    c[11] = 255; c[15] = four || format === 13 ? 255 : 0;
    if (format === 15) {
      const [a0, a1] = [src[p], src[p + 1]];
      a[0] = a0; a[1] = a1;
      for (let n = 1; n < 7; n++) a[n + 1] = a0 > a1 ? ((7 - n) * a0 + n * a1) / 7 : n < 5 ? ((5 - n) * a0 + n * a1) / 5 : n === 5 ? 0 : 255;
    }
    for (let n = 0; n < 16; n++) {
      const dx = x + (n & 3), dy = y + (n >> 2);
      if (dx >= w || dy >= h) continue;
      const o = (dy * w + dx) * 4, k = ((src[q + 4 + (n >> 2)] >> ((n & 3) * 2)) & 3) * 4;
      out[o] = c[k]; out[o + 1] = c[k + 1]; out[o + 2] = c[k + 2]; out[o + 3] = c[k + 3];
      if (format === 14) out[o + 3] = ((src[p + (n >> 1)] >> ((n & 1) * 4)) & 15) * 17;
      if (format === 15) {
        const bit = n * 3, at = p + 2 + (bit >> 3);
        out[o + 3] = a[((src[at] | ((bit >> 3) < 5 ? src[at + 1] << 8 : 0)) >> (bit & 7)) & 7];
      }
    }
  }
  return out;
}

const half = h => {
  const e = (h >> 10) & 31, f = h & 1023;
  return e ? 2 ** (e - 15) * (1 + f / 1024) : (f / 1024) * 2 ** -14;
};

// maxSize picks a smaller stored copy of a big texture, which is much faster to show
export function readVtf(u8, maxSize = 1024) {
  const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (u8.length < 64 || v.getUint32(0, true) !== 0x00465456) throw new Error('This is not a .vtf texture');
  const minor = v.getUint32(8, true), header = v.getUint32(12, true);
  const width = v.getUint16(16, true), height = v.getUint16(18, true), flags = v.getUint32(20, true);
  const frames = Math.max(1, v.getUint16(24, true)), format = v.getInt32(52, true), mips = Math.max(1, u8[56]);
  if (!dxt[format] && !px[format] && format !== 24) throw new Error(`Texture format ${format} is not supported`);
  const faces = flags & 0x4000 ? (minor < 5 && v.getUint16(26, true) !== 0xffff ? 7 : 6) : 1;

  let p = header;
  const lowFormat = v.getInt32(57, true);
  if (lowFormat >= 0 && u8[61] && u8[62]) p += size(lowFormat, u8[61], u8[62]);
  if (minor >= 3) for (let n = 0, r = 80; n < v.getUint32(68, true); n++, r += 8)
    if (u8[r] === 0x30 && !u8[r + 1] && !u8[r + 2]) p = v.getUint32(r + 4, true);

  let mip = 0;
  while (mip < mips - 1 && Math.max(width, height) >> mip > maxSize) mip++;
  for (let m = mips - 1; m > mip; m--) p += size(format, Math.max(1, width >> m), Math.max(1, height >> m)) * frames * faces;
  const w = Math.max(1, width >> mip), h = Math.max(1, height >> mip);
  if (p + size(format, w, h) > u8.length) throw new Error('The .vtf texture is cut off');

  let data;
  if (dxt[format]) data = decodeDxt(u8, p, w, h, format);
  else {
    data = new Uint8ClampedArray(w * h * 4);
    if (format === 24) for (let n = 0; n < w * h * 4; n++) data[n] = 255 * Math.min(1, half(v.getUint16(p + n * 2, true)));
    else {
      const [bits, read] = px[format];
      for (let n = 0; n < w * h; n++) data.set(read(u8, p + (n * bits) / 8), n * 4);
    }
  }
  return { width, height, w, h, format, data };
}
