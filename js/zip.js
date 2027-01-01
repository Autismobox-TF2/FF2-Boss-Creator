// Reads and writes .zip files with the browser's own compression.

const table = new Uint32Array(256).map((_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = table[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
// Without a Blob in between. With those, Chromium can stop halfway a zip with many files and never say so
async function pump(bytes, stream) {
  const writer = stream.writable.getWriter(), sent = writer.write(bytes).then(() => writer.close());
  sent.catch(() => {}); // a damaged file fails while reading too
  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}

// files: [{ path, data: Uint8Array | string }]
export async function writeZip(files) {
  const enc = new TextEncoder();
  const parts = [], central = [];
  let offset = 0;
  const now = new Date();
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  for (const f of files) {
    const raw = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
    let body = await pump(raw, new CompressionStream('deflate-raw'));
    let method = 8;
    if (body.length >= raw.length) { body = raw; method = 0; }
    const name = enc.encode(f.path);
    const head = new DataView(new ArrayBuffer(26));
    [[20, 2], [0x800, 2], [method, 2], [time, 2], [date, 2], [crc32(raw), 4], [body.length, 4], [raw.length, 4], [name.length, 2], [0, 2]]
      .reduce((p, [v, size]) => (size === 2 ? head.setUint16(p, v, true) : head.setUint32(p, v, true), p + size), 0);
    parts.push(new Uint8Array([0x50, 0x4b, 3, 4]), head.buffer, name, body);
    const tail = new DataView(new ArrayBuffer(14));
    tail.setUint32(10, offset, true);
    central.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0]), head.buffer, tail.buffer, name);
    offset += 30 + name.length + body.length;
  }
  const size = central.reduce((n, p) => n + p.byteLength, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, end.buffer], { type: 'application/zip' });
}

export async function readZip(buffer) {
  const v = new DataView(buffer), u8 = new Uint8Array(buffer), dec = new TextDecoder();
  let e = buffer.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('This is not a zip file, or it is damaged');
  const out = [];
  let p = v.getUint32(e + 16, true);
  for (let n = v.getUint16(e + 10, true); n > 0; n--) {
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true);
    const nameLen = v.getUint16(p + 28, true), local = v.getUint32(p + 42, true);
    const path = dec.decode(u8.subarray(p + 46, p + 46 + nameLen));
    if (!path.endsWith('/')) {
      const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
      const body = u8.slice(start, start + size);
      if (method !== 0 && method !== 8) throw new Error(`${path} is packed in a way browsers can't open`);
      out.push({ path, data: method ? await pump(body, new DecompressionStream('deflate-raw')) : body });
    }
    p += 46 + nameLen + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return out;
}
