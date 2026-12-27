// Writes the files that TF2 reads: .mdl, .vvd, .dx90.vtx, .vtf and .vmt.
// Layouts follow studio.h, optimize.h and vtf.h from Valve's public Source SDK 2013.

const LIMIT = 65000; // vertices in one model, the most is 65,536
const BONES = 50; // bones that one part of a mesh can use, the most is 53

class Out {
  constructor(size = 1 << 16) { this.u8 = new Uint8Array(size); this.v = new DataView(this.u8.buffer); this.length = 0; }
  room(n) {
    if (this.length + n <= this.u8.length) return;
    const old = this.u8;
    this.u8 = new Uint8Array(Math.max(old.length * 2, this.length + n));
    this.u8.set(old);
    this.v = new DataView(this.u8.buffer);
  }
  add(n, align = 4) { this.length = Math.ceil(this.length / align) * align; this.room(n); this.length += n; return this.length - n; } // room for n bytes, returns where
  put(bytes, align) { const p = this.add(bytes.length, align); this.u8.set(bytes, p); return p; }
  text(t) { return this.put(new TextEncoder().encode(`${t}\0`), 1); }
  i32(p, ...values) { values.forEach((x, n) => this.v.setInt32(p + n * 4, x, true)); }
  f32(p, ...values) { values.forEach((x, n) => this.v.setFloat32(p + n * 4, x, true)); }
  u16(p, ...values) { values.forEach((x, n) => this.v.setUint16(p + n * 2, x, true)); }
  done() { return this.u8.slice(0, this.length); }
}

// ---------- Fewer vertices ----------

// Vertices that are the same become one, and the vertices of a material come one after another
// round: neighbouring triangles share their vertices, which makes a model without soft edges round
function weld(shape, parts, round) {
  const out = { position: [], normal: [], uv: [], index: [], weight: [], parts: [] }, buffer = new Float32Array(14), key = new Int32Array(buffer.length);
  for (const p of parts) {
    const seen = new Map(), index = new Uint32Array(p.index.length), first = out.position.length / 3;
    let count = 0;
    for (let t = 0; t < index.length; t++) {
      const n = p.index[t];
      for (let c = 0; c < 3; c++) {
        key[c] = Math.round(shape.position[n * 3 + c] * 500); key[3 + c] = round ? 0 : Math.round(shape.normal[n * 3 + c] * 50);
        key[6 + c] = shape.index[n * 3 + c]; key[9 + c] = Math.round(shape.weight[n * 3 + c] * 50);
      }
      key[12] = Math.round(shape.uv[n * 2] * 4096); key[13] = Math.round(shape.uv[n * 2 + 1] * 4096);
      const q = key.join();
      let at = seen.get(q);
      if (at === undefined) {
        at = count++;
        seen.set(q, at);
        for (let c = 0; c < 3; c++) { out.position.push(shape.position[n * 3 + c]); out.normal.push(shape.normal[n * 3 + c]); out.index.push(shape.index[n * 3 + c]); out.weight.push(shape.weight[n * 3 + c]); }
        out.uv.push(shape.uv[n * 2], shape.uv[n * 2 + 1]);
      } else if (round) for (let c = 0; c < 3; c++) out.normal[(first + at) * 3 + c] += shape.normal[n * 3 + c];
      index[t] = at;
    }
    // Triangles without a surface are left out
    const kept = [];
    for (let t = 0; t < index.length; t += 3) if (index[t] !== index[t + 1] && index[t + 1] !== index[t + 2] && index[t] !== index[t + 2]) kept.push(index[t], index[t + 1], index[t + 2]);
    if (kept.length) out.parts.push({ material: p.material, first, count, index: Uint32Array.from(kept) });
    else for (const [k, size] of [['position', 3], ['normal', 3], ['index', 3], ['weight', 3], ['uv', 2]]) out[k].length = first * size;
  }
  if (round) for (let n = 0; n < out.normal.length; n += 3) { const l = Math.hypot(out.normal[n], out.normal[n + 1], out.normal[n + 2]) || 1; for (let c = 0; c < 3; c++) out.normal[n + c] /= l; }
  return out;
}

export async function slim(shape) {
  // One mesh for every material
  const before = shape.parts.reduce((n, p) => n + p.index.length / 3, 0);
  let made = weld(shape, shape.parts), share = 1;
  if (made.position.length / 3 > Math.max(LIMIT, before * 1.5)) made = weld(shape, shape.parts, true);
  if (made.position.length / 3 > LIMIT) {
    const { MeshoptSimplifier: M } = await import('../../vendor/libs/meshopt_simplifier.js');
    await M.ready;
    const full = made;
    for (let tries = 0; made.position.length / 3 > LIMIT && tries < 12; tries++) {
      share *= Math.min(0.9, LIMIT / (made.position.length / 3) * 0.97);
      const parts = full.parts.map(p => {
        const slice = (list, size) => Float32Array.from(list.slice(p.first * size, (p.first + p.count) * size)), goal = Math.max(3, Math.floor(p.index.length * share / 3) * 3);
        let [index] = M.simplifyWithAttributes(p.index, slice(full.position, 3), 3, slice(full.uv, 2), 2, [0.5, 0.5], null, goal, 0.05 + tries * 0.05);
        if (index.length > goal * 1.3) [index] = M.simplifySloppy(p.index, slice(full.position, 3), 3, null, goal, 0.5);
        return { material: p.material, index: index.map(n => n + p.first) };
      });
      made = weld(full, parts);
    }
    if (made.position.length / 3 > LIMIT) throw new Error('This model has too many vertices for TF2, and they could not be reduced');
  }
  return { ...made, before, after: made.parts.reduce((n, p) => n + p.index.length / 3, 0) };
}

// ---------- Model ----------

// skeleton: a .mdl without a shape, from tf2/skeletons. path: models/.../name.mdl. materials: names, dir: where they are
export function writeModel(skeleton, shape, { path, materials, dir }) {
  const count = shape.position.length / 3, checksum = (Math.random() * 0x7fffffff) | 0, used = new Set();
  for (let n = 0; n < shape.index.length; n++) if (shape.weight[n]) used.add(shape.index[n]);
  const base = path.replace(/^models\//, ''), min = [Infinity, Infinity, Infinity], max = min.map(() => -Infinity);
  for (let n = 0; n < count * 3; n++) { min[n % 3] = Math.min(min[n % 3], shape.position[n]); max[n % 3] = Math.max(max[n % 3], shape.position[n]); }

  const o = new Out(skeleton.length + 65536);
  o.put(skeleton);
  const at = p => o.v.getInt32(p, true), radius = Math.hypot(...min.map((x, c) => Math.max(Math.abs(x), Math.abs(max[c]))));
  o.i32(8, checksum);
  o.u8.fill(0, 12, 76);
  o.u8.set(new TextEncoder().encode(base).subarray(0, 63), 12);
  // The bones that vertices use, and the ones they hang on
  const bones = at(160);
  for (const b of used) for (let n = b; n >= 0; n = at(bones + n * 216 + 4)) o.i32(bones + n * 216 + 160, at(bones + n * 216 + 160) | 0x3fc00);
  if (at(156) === 1) { // a thing has one hitbox, around all of it
    o.f32(at(176) + at(at(176) + 8) + 8, ...min, ...max);
    o.f32(104, ...min, ...max);
  }

  const parts = o.add(16), model = o.add(148);
  o.i32(232, 1, parts);
  o.i32(parts + 4, 1, 1, model - parts);
  o.u8.set(new TextEncoder().encode(base.replace(/^.*\//, '').replace(/\.mdl$/, '')).subarray(0, 63), model);
  const meshes = o.add(116 * shape.parts.length);
  o.f32(model + 68, radius);
  o.i32(model + 72, shape.parts.length, meshes - model, count, 0, 0);
  shape.parts.forEach((p, n) => {
    const q = meshes + n * 116;
    o.i32(q, p.material, model - q, p.count, p.first);
    o.i32(q + 32, n);
    o.f32(q + 36, ...min.map((x, c) => (x + max[c]) / 2));
    o.i32(q + 52, ...Array(8).fill(p.count));
  });
  const textures = o.add(64 * materials.length), dirs = o.add(4), skin = o.add(2 * materials.length);
  o.i32(204, materials.length, textures, 1, dirs, materials.length, 1, skin);
  materials.forEach((_, n) => o.u16(skin + n * 2, n));
  o.i32(parts, o.text('body') - parts);
  materials.forEach((name, n) => o.i32(textures + n * 64, o.text(name) - textures - n * 64));
  o.i32(dirs, o.text(`${dir.replace(/\//g, '\\')}\\`));
  o.add(0);
  o.i32(76, o.length);
  return { mdl: o.done(), vvd: writeVvd(shape, count, checksum), vtx: writeVtx(shape, checksum) };
}

function tangents(shape, count) {
  const s = new Float32Array(count * 3), t = new Float32Array(count * 3), out = new Float32Array(count * 4);
  const { position: p, uv, normal } = shape;
  for (const part of shape.parts) for (let n = 0; n < part.index.length; n += 3) {
    const [a, b, c] = [0, 1, 2].map(k => part.first + part.index[n + k]);
    const u1 = uv[b * 2] - uv[a * 2], v1 = uv[b * 2 + 1] - uv[a * 2 + 1], u2 = uv[c * 2] - uv[a * 2], v2 = uv[c * 2 + 1] - uv[a * 2 + 1], r = u1 * v2 - u2 * v1;
    if (Math.abs(r) < 1e-12) continue;
    for (let k = 0; k < 3; k++) {
      const e1 = p[b * 3 + k] - p[a * 3 + k], e2 = p[c * 3 + k] - p[a * 3 + k], x = (e1 * v2 - e2 * v1) / r, y = (e2 * u1 - e1 * u2) / r;
      for (const i of [a, b, c]) { s[i * 3 + k] += x; t[i * 3 + k] += y; }
    }
  }
  for (let n = 0; n < count; n++) {
    const N = [0, 1, 2].map(k => normal[n * 3 + k]), S = [0, 1, 2].map(k => s[n * 3 + k]), d = N[0] * S[0] + N[1] * S[1] + N[2] * S[2];
    let T = S.map((x, k) => x - N[k] * d), l = Math.hypot(...T);
    if (l < 1e-9) { T = Math.abs(N[0]) < 0.9 ? [1 - N[0] * N[0], -N[0] * N[1], -N[0] * N[2]] : [-N[1] * N[0], 1 - N[1] * N[1], -N[1] * N[2]]; l = Math.hypot(...T) || 1; }
    const cross = [N[1] * T[2] - N[2] * T[1], N[2] * T[0] - N[0] * T[2], N[0] * T[1] - N[1] * T[0]];
    out.set([T[0] / l, T[1] / l, T[2] / l, cross[0] * t[n * 3] + cross[1] * t[n * 3 + 1] + cross[2] * t[n * 3 + 2] < 0 ? -1 : 1], n * 4);
  }
  return out;
}

function writeVvd(shape, count, checksum) {
  const o = new Out(64 + count * 64), side = tangents(shape, count);
  o.add(64 + count * 64);
  o.u8.set([73, 68, 83, 86]); // IDSV
  o.i32(4, 4, checksum, 1, ...Array(8).fill(count), 0, 64, 64, 64 + count * 48);
  for (let n = 0; n < count; n++) {
    const p = 64 + n * 48, w = [0, 1, 2].map(c => shape.weight[n * 3 + c]), amount = Math.max(1, w.filter(Boolean).length);
    o.f32(p, ...w);
    for (let c = 0; c < amount; c++) o.u8[p + 12 + c] = shape.index[n * 3 + c];
    o.u8[p + 15] = amount;
    o.f32(p + 16, ...[0, 1, 2].map(c => shape.position[n * 3 + c]), ...[0, 1, 2].map(c => shape.normal[n * 3 + c]), shape.uv[n * 2], shape.uv[n * 2 + 1]);
    o.f32(64 + count * 48 + n * 16, ...side.subarray(n * 4, n * 4 + 4));
  }
  return o.done();
}

// The graphics card holds 53 bones at a time, so a mesh that uses more is cut into groups
function groupsOf(shape, part) {
  const groups = [];
  for (let t = 0; t < part.index.length; t += 3) {
    const tri = [part.index[t], part.index[t + 1], part.index[t + 2]], bones = new Set();
    for (const n of tri) for (let c = 0; c < 3; c++) if (shape.weight[(part.first + n) * 3 + c]) bones.add(shape.index[(part.first + n) * 3 + c]);
    let g = groups.find(x => { let more = 0; for (const b of bones) if (!x.bones.has(b)) more++; return x.bones.size + more <= BONES && x.verts.size < 65000; });
    if (!g) groups.push(g = { bones: new Map(), verts: new Map(), index: [] });
    for (const b of bones) if (!g.bones.has(b)) g.bones.set(b, g.bones.size);
    for (const n of tri) { if (!g.verts.has(n)) g.verts.set(n, g.verts.size); g.index.push(g.verts.get(n)); }
  }
  return groups;
}

function writeVtx(shape, checksum) {
  const o = new Out(1 << 20), all = shape.parts.map(p => ({ first: p.first, groups: groupsOf(shape, p) }));
  o.add(36);
  o.i32(0, 7, 24);
  o.u16(8, 53, 9);
  o.i32(12, 3, checksum, 1);
  const swaps = o.add(8), parts = o.add(8, 1), model = o.add(8, 1), lod = o.add(12, 1), meshes = o.add(9 * all.length, 1);
  o.i32(24, swaps, 1, parts);
  o.i32(parts, 1, model - parts);
  o.i32(model, 1, lod - model);
  o.i32(lod, all.length, meshes - lod);
  all.forEach(({ first, groups }, m) => {
    const mesh = meshes + m * 9, at = o.add(25 * groups.length, 1);
    o.i32(mesh, groups.length, at - mesh);
    groups.forEach((g, n) => {
      const s = at + n * 25, strip = o.add(27, 1), change = o.add(8 * g.bones.size, 1), verts = o.add(9 * g.verts.size, 1), index = o.add(2 * g.index.length, 1);
      let most = 1;
      for (const [v, k] of g.verts) {
        const p = verts + k * 9;
        let c = 0;
        for (; c < 3 && shape.weight[(first + v) * 3 + c]; c++) o.u8[p + 6 + c] = g.bones.get(shape.index[(first + v) * 3 + c]);
        most = Math.max(most, c);
        o.u8.set([0, 1, 2, Math.max(1, c)], p);
        o.u16(p + 4, v);
      }
      // Source draws triangles clockwise
      for (let k = 0; k < g.index.length; k += 3) o.u16(index + k * 2, g.index[k], g.index[k + 2], g.index[k + 1]);
      for (const [b, k] of g.bones) o.i32(change + k * 8, k, b);
      o.i32(s, g.verts.size, verts - s, g.index.length, index - s, 1, strip - s);
      o.u8[s + 24] = 2; // the graphics card moves the vertices
      o.i32(strip, g.index.length, 0, g.verts.size, 0);
      o.v.setInt16(strip + 16, most, true);
      o.u8[strip + 18] = 1; // a list of triangles
      o.i32(strip + 19, g.bones.size, change - strip);
    });
  });
  return o.done();
}

// ---------- Textures ----------

const to565 = (r, g, b) => ((r * 31 / 255 + 0.5) << 11) | ((g * 63 / 255 + 0.5) << 5) | (b * 31 / 255 + 0.5);
// Blocks of 4 by 4 pixels with two colors each and two in between. DXT5 also has 8 bytes for how see-through they are
function dxt(data, w, h, alpha) {
  const step = alpha ? 16 : 8, out = new Uint8Array(Math.max(1, w >> 2) * Math.max(1, h >> 2) * step), px = new Float32Array(64);
  let p = 0;
  for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4, p += step) {
    const mean = [0, 0, 0];
    for (let k = 0; k < 16; k++) { const q = (Math.min(y + (k >> 2), h - 1) * w + Math.min(x + (k & 3), w - 1)) * 4; for (let c = 0; c < 4; c++) { px[k * 4 + c] = data[q + c]; if (c < 3) mean[c] += data[q + c] / 16; } }
    // The two colors lie at the ends of the line along which the block varies the most
    let axis = [1, 1, 1];
    const cov = [0, 0, 0, 0, 0, 0];
    for (let k = 0; k < 16; k++) { const r = px[k * 4] - mean[0], g = px[k * 4 + 1] - mean[1], b = px[k * 4 + 2] - mean[2]; cov[0] += r * r; cov[1] += r * g; cov[2] += r * b; cov[3] += g * g; cov[4] += g * b; cov[5] += b * b; }
    for (let i = 0; i < 4; i++) { const [r, g, b] = axis; axis = [cov[0] * r + cov[1] * g + cov[2] * b, cov[1] * r + cov[3] * g + cov[4] * b, cov[2] * r + cov[4] * g + cov[5] * b]; const l = Math.max(...axis.map(Math.abs)) || 1; axis = axis.map(a => a / l); }
    const len = axis[0] ** 2 + axis[1] ** 2 + axis[2] ** 2 || 1;
    let lo = Infinity, hi = -Infinity;
    for (let k = 0; k < 16; k++) { const d = ((px[k * 4] - mean[0]) * axis[0] + (px[k * 4 + 1] - mean[1]) * axis[1] + (px[k * 4 + 2] - mean[2]) * axis[2]) / len; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const inset = (hi - lo) / 32, end = d => axis.map((a, c) => Math.max(0, Math.min(255, mean[c] + a * d)));
    let c0 = to565(...end(hi - inset)), c1 = to565(...end(lo + inset));
    if (c0 < c1) [c0, c1] = [c1, c0];
    const q = p + step - 8, rgb = c => [(c >> 11) * 255 / 31, ((c >> 5) & 63) * 255 / 63, (c & 31) * 255 / 31], a = rgb(c0), b = rgb(c1);
    const four = [a, b, a.map((v, c) => (2 * v + b[c]) / 3), a.map((v, c) => (v + 2 * b[c]) / 3)];
    out[q] = c0; out[q + 1] = c0 >> 8; out[q + 2] = c1; out[q + 3] = c1 >> 8;
    if (c0 !== c1) for (let k = 0; k < 16; k++) {
      let best = 0, off = Infinity;
      for (let i = 0; i < 4; i++) { const d = (px[k * 4] - four[i][0]) ** 2 + (px[k * 4 + 1] - four[i][1]) ** 2 + (px[k * 4 + 2] - four[i][2]) ** 2; if (d < off) { off = d; best = i; } }
      out[q + 4 + (k >> 2)] |= best << ((k & 3) * 2);
    }
    if (alpha) {
      let a0 = 0, a1 = 255;
      for (let k = 0; k < 16; k++) { a0 = Math.max(a0, px[k * 4 + 3]); a1 = Math.min(a1, px[k * 4 + 3]); }
      out[p] = a0; out[p + 1] = a1;
      if (a0 > a1) for (let k = 0; k < 16; k++) {
        const s = Math.round((a0 - px[k * 4 + 3]) / (a0 - a1) * 7), code = s === 0 ? 0 : s === 7 ? 1 : s + 1, bit = k * 3;
        for (let i = 0; i < 3; i++) if (code >> i & 1) out[p + 2 + ((bit + i) >> 3)] |= 1 << ((bit + i) & 7);
      }
    }
  }
  return out;
}
function half({ w, h, data }) {
  const W = Math.max(1, w >> 1), H = Math.max(1, h >> 1), out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 4; c++) {
    const at = (i, j) => data[(Math.min(h - 1, y * 2 + j) * w + Math.min(w - 1, x * 2 + i)) * 4 + c];
    out[(y * W + x) * 4 + c] = (at(0, 0) + at(1, 0) + at(0, 1) + at(1, 1)) / 4;
  }
  return { w: W, h: H, data: out };
}
export function writeVtf(picture, alpha) {
  const sizes = [picture];
  while (!picture.sharp && (sizes[0].w > 1 || sizes[0].h > 1)) sizes.unshift(half(sizes[0]));
  const small = sizes.findLast(s => s.w <= 16 && s.h <= 16 && s.w >= 4 && s.h >= 4), low = small ? dxt(small.data, small.w, small.h, false) : new Uint8Array(), o = new Out(80 + picture.w * picture.h * 1.5), mean = [0, 0, 0];
  for (let p = 0; p < picture.data.length; p += 4) for (let c = 0; c < 3; c++) mean[c] += picture.data[p + c];
  o.add(80);
  o.u8.set([86, 84, 70, 0]);
  o.i32(4, 7, 2, 80);
  o.u16(16, picture.w, picture.h);
  o.i32(20, (alpha ? 0x2000 : 0) | (picture.sharp ? 0x1 | 0x100 : 0)); // plain colors are not blended with their neighbours, and have no smaller versions
  o.u16(24, 1, 0);
  o.f32(32, ...mean.map(x => (x / (picture.w * picture.h * 255)) ** 2.2));
  o.f32(48, 1);
  o.i32(52, alpha ? 15 : 13);
  o.u8[56] = sizes.length;
  o.i32(57, small ? 13 : -1);
  o.u8.set([small?.w ?? 0, small?.h ?? 0], 61);
  o.u16(63, 1);
  o.put(low, 1);
  for (const s of sizes) o.put(dxt(s.data, s.w, s.h, alpha), 1);
  return o.done();
}
export const writeVmt = (texture, m) => new TextEncoder().encode(`"VertexLitGeneric"
{
	"$basetexture"	"${texture}"
	"$halflambert"	"1"
${m.seeThrough === 'cut' ? '\t"$alphatest"\t"1"\n' : m.seeThrough === 'soft' ? '\t"$translucent"\t"1"\n' : ''}${m.bothSides ? '\t"$nocull"\t"1"\n' : ''}}
`);
