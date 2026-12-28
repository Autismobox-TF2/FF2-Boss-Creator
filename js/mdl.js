// Reads Source engine models: .mdl (materials, bones, skins), .vvd (vertices) and .vtx (triangles).
// Only the most detailed version of the model (LOD 0) is read.
// Layouts follow studio.h and optimize.h from Valve's public Source SDK 2013.

const str = (u8, p) => {
  let e = p;
  while (e < u8.length && u8[e]) e++;
  return new TextDecoder('latin1').decode(u8.subarray(p, e));
};
const view = u8 => new DataView(u8.buffer, u8.byteOffset, u8.byteLength);

// The numbers of a loose part, see js/jiggle.js
const JIGGLE = 'length tipMass yawStiffness yawDamping pitchStiffness pitchDamping alongStiffness alongDamping angleLimit minYaw maxYaw yawFriction yawBounce minPitch maxPitch pitchFriction pitchBounce baseMass baseStiffness baseDamping baseMinLeft baseMaxLeft baseLeftFriction baseMinUp baseMaxUp baseUpFriction baseMinForward baseMaxForward baseForwardFriction boingImpactSpeed boingImpactAngle boingDampingRate boingFrequency boingAmplitude'.split(' ');

export function readMdl(u8) {
  const v = view(u8), i32 = p => v.getInt32(p, true), f32 = p => v.getFloat32(p, true);
  if (u8.length < 408 || str(u8.subarray(0, 4), 0) !== 'IDST') throw new Error('This is not a Source engine model');
  const version = i32(4);
  if (version < 44 || version > 49) throw new Error(`Model version ${version} is not one TF2 uses`);
  const m = {
    version, checksum: i32(8), name: str(u8.subarray(12, 76), 0).replace(/\\/g, '/'),
    hullMin: [104, 108, 112].map(f32), hullMax: [116, 120, 124].map(f32),
    bones: [], materials: [], materialPaths: [], skins: [], bodyParts: [], sequences: [], includes: [],
  };
  for (let n = 0, p = i32(160); n < i32(156); n++, p += 216) {
    const own = p + i32(p + 168), loose = i32(p + 164) === 5 && i32(p + 160) & 4 && own + 140 <= u8.length;
    const t = [...Array(12)].map((_, k) => f32(p + 96 + k * 4)); // model space to bone space
    m.bones.push({
      name: str(u8, p + i32(p)), parent: i32(p + 4),
      jiggle: loose ? { flags: i32(own), ...Object.fromEntries(JIGGLE.map((k, c) => [k, f32(own + 4 + c * 4)])) } : null,
      toBone: t, basePos: [32, 36, 40].map(c => f32(p + c)), baseQuat: [44, 48, 52, 56].map(c => f32(p + c)),
      pos: [0, 1, 2].map(c => -(t[c] * t[3] + t[4 + c] * t[7] + t[8 + c] * t[11])),
    });
  }
  for (let n = 0, p = i32(192); n < i32(188); n++, p += 212) m.sequences.push(str(u8, p + i32(p + 4)));
  for (let n = 0, p = i32(208); n < i32(204); n++, p += 64) m.materials.push(str(u8, p + i32(p)).replace(/\\/g, '/'));
  for (let n = 0, p = i32(216); n < i32(212); n++, p += 4) m.materialPaths.push(str(u8, i32(p)).replace(/\\/g, '/'));
  const refs = i32(220);
  for (let f = 0; f < i32(224); f++) m.skins.push([...Array(refs)].map((_, r) => v.getInt16(i32(228) + (f * refs + r) * 2, true)));
  for (let b = 0, p = i32(236); b < i32(232); b++, p += 16) {
    const part = { name: str(u8, p + i32(p)), models: [] };
    for (let k = 0, q = p + i32(p + 12); k < i32(p + 4); k++, q += 148) {
      const model = { name: str(u8.subarray(q, q + 64), 0), firstVertex: i32(q + 84) / 48, meshes: [], eyes: [] };
      for (let j = 0, r = q + i32(q + 76); j < i32(q + 72); j++, r += 116) model.meshes.push({ material: i32(r), firstVertex: i32(r + 12), eye: i32(r + 24) === 1 ? i32(r + 28) : -1 });
      for (let j = 0, r = q + i32(q + 104); j < i32(q + 100); j++, r += 172) {
        const f3 = o => [0, 4, 8].map(c => f32(r + o + c));
        model.eyes.push({ bone: i32(r + 4), center: f3(8), offset: f32(r + 20), up: f3(28), forward: f3(40), scale: f32(r + 60) });
      }
      part.models.push(model);
    }
    m.bodyParts.push(part);
  }
  // The game lets a boss look straight ahead from the attachment "eyes". The direction kept with an eye itself is often wrong
  const turn = (t, d) => [0, 4, 8].map(r => t[r] * d[0] + t[r + 1] * d[1] + t[r + 2] * d[2]), back = (t, d) => [0, 1, 2].map(c => t[c] * d[0] + t[4 + c] * d[1] + t[8 + c] * d[2]);
  for (let n = 0, p = i32(244); n < i32(240); n++, p += 92) {
    const bone = m.bones[i32(p + 8)];
    if (!bone || str(u8, p + i32(p)).toLowerCase() !== 'eyes') continue;
    const ahead = back(bone.toBone, [12, 28, 44].map(o => f32(p + o)));
    for (const eye of m.bodyParts.flatMap(b => b.models.flatMap(x => x.eyes))) if (m.bones[eye.bone]) {
      eye.forward = turn(m.bones[eye.bone].toBone, ahead);
      if (Math.abs(eye.forward.reduce((s, x, c) => s + x * eye.up[c], 0)) > 0.95) eye.up = [eye.forward[2], eye.forward[0], eye.forward[1]];
    }
  }
  for (let n = 0, p = i32(340); n < i32(336); n++, p += 8) m.includes.push(str(u8, p + i32(p + 4)));
  return m;
}

// Many player models are stored lying down, because the game's animations stand them up.
// This finds which way is up and which way is left from the skeleton. Returns null when they already stand.
export function findPosture(bones) {
  const at = re => bones.filter(b => re.test(b.name)).sort((a, b) => a.name.length - b.name.length)[0]?.pos;
  const head = at(/(^|[_ .])head/i), pelvis = at(/pelvis|hips|bip_spine_0/i);
  const left = at(/(hip|thigh|upperarm)[_ .]?l$|[_ .]l[_ .]?(hip|thigh|upperarm)/i), right = at(/(hip|thigh|upperarm)[_ .]?r$|[_ .]r[_ .]?(hip|thigh|upperarm)/i);
  if (!head || !pelvis || !left || !right) return null;
  const minus = (a, b) => a.map((x, n) => x - b[n]), dot = (a, b) => a.reduce((s, x, n) => s + x * b[n], 0);
  const unit = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
  const snap = a => { const n = a.map(Math.abs).indexOf(Math.max(...a.map(Math.abs))); return a.map((x, i) => (i === n ? Math.sign(x) : 0)); };
  const up = snap(unit(minus(head, pelvis))), side = minus(left, right), l = snap(unit(side.map((x, n) => x - dot(side, up) * up[n])));
  if (!dot(up, up) || !dot(l, l) || dot(up, l) || (up[2] === 1 && l[1] === 1)) return null;
  const forward = [l[1] * up[2] - l[2] * up[1], l[2] * up[0] - l[0] * up[2], l[0] * up[1] - l[1] * up[0]];
  return { forward, left: l, up };
}

export function readVvd(u8) {
  const v = view(u8), i32 = p => v.getInt32(p, true);
  if (u8.length < 64 || str(u8.subarray(0, 4), 0) !== 'IDSV') throw new Error('The .vvd file is damaged');
  const start = i32(56), fixups = i32(48), ranges = [];
  if (fixups) for (let n = 0, p = i32(52); n < fixups; n++, p += 12) ranges.push([i32(p + 4), i32(p + 8)]);
  else ranges.push([0, i32(16)]);
  const count = ranges.reduce((n, r) => n + r[1], 0);
  const position = new Float32Array(count * 3), normal = new Float32Array(count * 3), uv = new Float32Array(count * 2);
  const bones = new Uint8Array(count * 4), weights = new Float32Array(count * 4);
  let o = 0;
  for (const [first, amount] of ranges) for (let n = 0; n < amount; n++, o++) {
    const p = start + (first + n) * 48;
    for (let c = 0; c < 3; c++) {
      position[o * 3 + c] = v.getFloat32(p + 16 + c * 4, true);
      normal[o * 3 + c] = v.getFloat32(p + 28 + c * 4, true);
    }
    for (let c = 0; c < Math.min(3, u8[p + 15]); c++) { bones[o * 4 + c] = u8[p + 12 + c]; weights[o * 4 + c] = v.getFloat32(p + c * 4, true); }
    if (!u8[p + 15]) weights[o * 4] = 1;
    uv[o * 2] = v.getFloat32(p + 40, true);
    uv[o * 2 + 1] = v.getFloat32(p + 44, true);
  }
  return { checksum: i32(8), count, position, normal, uv, bones, weights };
}

// Returns triangles[bodyPart][model][mesh] = vertex numbers within that mesh, three per triangle
export function readVtx(u8) {
  const v = view(u8), i32 = p => v.getInt32(p, true), u16 = p => v.getUint16(p, true);
  if (u8.length < 36 || i32(0) !== 7) throw new Error('The .vtx file is damaged');
  const list = (count, p, size, read) => [...Array(count)].map((_, n) => read(p + n * size));
  const parts = list(i32(28), i32(32), 8, p => list(i32(p), p + i32(p + 4), 8, q => {
    if (!i32(q)) return [];
    const lod = q + i32(q + 4);
    return list(i32(lod), lod + i32(lod + 4), 9, mesh => {
      const out = [];
      for (let g = 0, s = mesh + i32(mesh + 4); g < i32(mesh); g++, s += 25) {
        const verts = s + i32(s + 4), indices = s + i32(s + 12);
        const at = n => u16(verts + u16(indices + n * 2) * 9 + 4);
        for (let k = 0, t = s + i32(s + 20); k < i32(s + 16); k++, t += 27) {
          const amount = i32(t), first = i32(t + 4);
          if (u8[t + 18] & 2) {
            for (let n = 0; n + 2 < amount; n++) out.push(at(first + n), at(first + n + 1 + (n & 1)), at(first + n + 2 - (n & 1)));
          } else for (let n = 0; n < amount; n++) out.push(at(first + n));
        }
      }
      return out;
    });
  }));
  return { checksum: i32(16), parts };
}

// Puts the three files together: one list of vertices, and one mesh per material
export function buildModel(...files) {
  try { return build(...files); } catch (e) {
    throw e instanceof RangeError ? new Error('One of the model files is cut off or damaged. Try downloading it again') : e;
  }
}
function build(mdlBytes, vvdBytes, vtxBytes) {
  const mdl = readMdl(mdlBytes), vvd = readVvd(vvdBytes), vtx = readVtx(vtxBytes);
  const meshes = [];
  mdl.bodyParts.forEach((part, b) => part.models.forEach((model, k) => model.meshes.forEach((mesh, j) => {
    const tris = vtx.parts[b]?.[k]?.[j];
    if (!tris?.length) return;
    const base = model.firstVertex + mesh.firstVertex, index = new Uint32Array(tris.length);
    for (let n = 0; n < tris.length; n++) {
      index[n] = base + tris[n];
      if (index[n] >= vvd.count) throw new Error('The model files do not belong together');
    }
    meshes.push({ part: b, model: k, material: mesh.material, index, eye: model.eyes[mesh.eye] });
  })));
  return { mdl, vvd, meshes, mismatch: mdl.checksum !== vvd.checksum || mdl.checksum !== vtx.checksum };
}
