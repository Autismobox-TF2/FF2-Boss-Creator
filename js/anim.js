// Reads the animations inside a Source engine model, and works out where every bone is at a moment.
// Layouts follow studio.h and bone_setup.cpp from Valve's public Source SDK 2013.
import * as THREE from 'three';

const DELTA = 4; // Animations that only add to another one, such as aiming. On their own they look broken
const RAWPOS = 1, RAWROT = 2, ANIMPOS = 4, ANIMROT = 8, ADDS = 16, RAWROT2 = 32;

const reader = u8 => {
  const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  return {
    i32: p => v.getInt32(p, true), i16: p => v.getInt16(p, true), u16: p => v.getUint16(p, true), u32: p => v.getUint32(p, true), f32: p => v.getFloat32(p, true), u8: p => v.getUint8(p),
    str: p => { let e = p; while (e < u8.length && u8[e]) e++; return new TextDecoder('latin1').decode(u8.subarray(p, e)); },
  };
};

// Where each bone is when the vertices are exactly as they are stored
export function restMatrices(bones) {
  return bones.map(b => new THREE.Matrix4().set(...b.toBone, 0, 0, 0, 1).invert());
}

// All animations of a model that move. ani holds the .ani file, when the model keeps its frames there
export function readAnimations(u8, ani) {
  const r = reader(u8), bones = [], out = [];
  for (let n = 0, p = r.i32(160); n < r.i32(156); n++, p += 216) {
    const f3 = o => [0, 4, 8].map(c => r.f32(p + o + c));
    bones.push({ name: r.str(p + r.i32(p)).toLowerCase(), pos: f3(32), quat: [44, 48, 52, 56].map(c => r.f32(p + c)), rot: f3(60), posScale: f3(72), rotScale: f3(84) });
  }
  const blocks = ani && reader(ani), blockTable = r.i32(356), blockCount = r.i32(352), count = r.i32(180);
  for (let n = 0, p = r.i32(192); n < r.i32(188); n++, p += 212) {
    if (r.i32(p + 12) & DELTA) continue;
    const name = r.str(p + r.i32(p + 4)), wide = Math.max(1, r.i32(p + 68)), tall = Math.max(1, r.i32(p + 72));
    // A sequence can blend up to 3 x 3 directions. Running forward is on the right, the middle is standing still
    const x = /run|walk|swim|move/i.test(name) ? wide - 1 : (wide - 1) >> 1, y = (tall - 1) >> 1;
    const anim = r.i16(p + r.i32(p + 60) + (y * wide + x) * 2);
    if (anim < 0 || anim >= count) continue;
    const at = r.i32(184) + anim * 100, frames = r.i32(at + 16);
    if (frames < 2 || r.i32(at + 12) & DELTA) continue;
    const a = { name, activity: r.str(p + r.i32(p + 8)), frames, fps: r.f32(at + 8) || 30, bones, source: { r, blocks, at, blockTable, blockCount } };
    try { if (moves(a)) out.push(a); } catch { /* the frames are missing or damaged */ }
  }
  return out;
}

function moves(a) {
  const first = readFrame(a, 0);
  return [a.frames >> 2, a.frames >> 1, a.frames - 1].some(f => {
    if (!f) return false;
    const other = readFrame(a, f);
    return first.some((b, n) => b.pos.distanceToSquared(other[n].pos) > 1e-4 || Math.abs(b.quat.dot(other[n].quat)) < 0.99999);
  });
}

// Finds the numbers of one frame: [reader, position], or null when there are none
function frameData({ source: { r, blocks, at, blockTable, blockCount }, frames }, frame) {
  let block = r.i32(at + 52), index = r.i32(at + 56);
  const length = r.i32(at + 84);
  if (length) {
    // Long animations are cut in sections. The last frame has a section of its own
    const last = frames > length && frame === frames - 1, section = last ? Math.floor(frames / length) + 1 : Math.floor(frame / length);
    const s = at + r.i32(at + 80) + section * 8;
    block = r.i32(s);
    index = r.i32(s + 4);
    frame = last ? 0 : frame - section * length;
  }
  if (!block) return [r, at + index, frame];
  if (block < 0 || block >= blockCount || !blocks) throw new Error('The .ani file is missing');
  return [blocks, r.i32(blockTable + block * 8) + index, frame];
}

// Animated numbers are stored as runs: some real values, then the last one repeated
function runValue(r, p, frame) {
  while (r.u8(p + 1) <= frame) {
    if (!r.u8(p + 1)) return 0;
    frame -= r.u8(p + 1);
    p += (r.u8(p) + 1) * 2;
  }
  return r.i16(p + (Math.min(frame, r.u8(p) - 1) + 1) * 2);
}
function half(n) {
  const e = (n >> 10) & 31, m = n & 1023, s = n >> 15 ? -1 : 1;
  return s * (e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -14 * (m / 1024));
}
const euler = new THREE.Euler();

// { pos, quat } of every bone, compared to its parent
function readFrame(a, wanted) {
  const pose = a.bones.map(b => ({ pos: new THREE.Vector3(...b.pos), quat: new THREE.Quaternion(...b.quat), set: false }));
  let [r, p, frame] = frameData(a, wanted);
  for (let n = 0; n <= a.bones.length; n++) {
    const bone = r.u8(p), flags = r.u8(p + 1), next = r.i16(p + 2), b = a.bones[bone];
    if (bone === 255 || !b) break;
    const { pos, quat } = pose[bone], adds = flags & ADDS;
    pose[bone].set = true;
    let q = p + 4;
    const curve = (at, c) => { const o = r.i16(at + c * 2); return o ? runValue(r, at + o, frame) : 0; };
    if (flags & RAWROT) {
      const z = r.u16(q + 4), v = [(r.u16(q) - 32768) / 32768, (r.u16(q + 2) - 32768) / 32768, ((z & 32767) - 16384) / 16384];
      quat.set(...v, Math.sqrt(Math.max(0, 1 - v[0] ** 2 - v[1] ** 2 - v[2] ** 2)) * (z >> 15 ? -1 : 1));
      q += 6;
    } else if (flags & RAWROT2) {
      const lo = r.u32(q), hi = r.u32(q + 4), one = n => (n - 1048576) / 1048576.5;
      const v = [one(lo & 0x1fffff), one((lo >>> 21) | ((hi & 0x3ff) << 11)), one((hi >>> 10) & 0x1fffff)];
      quat.set(...v, Math.sqrt(Math.max(0, 1 - v[0] ** 2 - v[1] ** 2 - v[2] ** 2)) * (hi >>> 31 ? -1 : 1));
      q += 8;
    } else if (flags & ANIMROT) {
      const v = [0, 1, 2].map(c => curve(q, c) * b.rotScale[c] + (adds ? 0 : b.rot[c]));
      quat.setFromEuler(euler.set(...v, 'ZYX'));
      q += 6;
    } else if (adds) quat.identity();
    if (flags & RAWPOS) pos.set(half(r.u16(q)), half(r.u16(q + 2)), half(r.u16(q + 4)));
    else if (flags & ANIMPOS) pos.set(...[0, 1, 2].map(c => curve(q, c) * b.posScale[c] + (adds ? 0 : b.pos[c])));
    else if (adds) pos.set(0, 0, 0);
    if (!next) break;
    p += next;
  }
  return pose;
}

// Returns a function that puts the bones of a model where they are after some seconds.
// The animation can come from another model, so its bones are found by name
export function player(anim, bones) {
  const from = bones.map(b => anim.bones.findIndex(x => x.name === b.name.toLowerCase()));
  const base = bones.map(b => ({ pos: new THREE.Vector3(...b.basePos), quat: new THREE.Quaternion(...b.baseQuat) }));
  const cache = new Map(), one = new THREE.Vector3(1, 1, 1), pos = new THREE.Vector3(), quat = new THREE.Quaternion(), local = new THREE.Matrix4();
  const frame = n => {
    if (!cache.has(n)) { if (cache.size > 3) cache.clear(); cache.set(n, readFrame(anim, n)); }
    return cache.get(n);
  };
  return (seconds, matrices) => {
    const t = (seconds * anim.fps) % (anim.frames - 1), n = Math.floor(t), a = frame(n), b = frame(n + 1);
    bones.forEach((bone, i) => {
      const f = from[i];
      if (f >= 0 && a[f].set) { pos.lerpVectors(a[f].pos, b[f].pos, t - n); quat.slerpQuaternions(a[f].quat, b[f].quat, t - n); } else { pos.copy(base[i].pos); quat.copy(base[i].quat); }
      local.compose(pos, quat, one);
      if (bone.parent < 0) matrices[i].copy(local);
      else matrices[i].multiplyMatrices(matrices[bone.parent], local);
    });
  };
}

// The animation to start with: standing, if there is one
export const firstChoice = list => [/^stand|act_mp_stand/i, /idle/i].map(t => list.find(a => !/taunt|menu/i.test(a.name) && (t.test(a.name) || t.test(a.activity)))).find(Boolean);
