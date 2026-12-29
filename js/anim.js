// Reads the animations inside a Source engine model, and works out where every bone is at a moment.
// Layouts follow studio.h and bone_setup.cpp from Valve's public Source SDK 2013.
import * as THREE from 'three';

// Flags of a sequence. DELTA only adds to another one, such as aiming
const LOOPING = 1, SNAP = 2, DELTA = 4, POST = 16, LOCAL = 512, HIDDEN = 1024;
// Flags of a layer
const SMOOTH = 0x40, CROSSFADE = 0x80, NOBLEND = 0x200, INSIDE = 0x1000;
const NONE = new THREE.Quaternion();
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

// The place in the grid of a sequence. Every side of the grid belongs to a number such as body_pitch, and says where that starts and ends
function place(r, p, name, wide, tall) {
  const runs = /^(?!.*aimmatrix).*(run|walk|swim|move)/i.test(name), sides = [wide, tall].map((size, n) => {
    const of = r.i32(p + 76 + n * 4), at = r.i32(304) + of * 20, start = r.f32(p + 84 + n * 4), end = r.f32(p + 92 + n * 4);
    return { size, start, end, of: of >= 0 && of < r.i32(300) ? r.str(at + r.i32(at)).toLowerCase() : '' };
  });
  if (runs && !sides.some(s => s.of === 'move_x')) return [wide - 1, (tall - 1) >> 1];
  return sides.map(({ size, start, end, of }) => (size > 1 && of && start !== end ? Math.min(size - 1, Math.max(0, Math.round((((runs && of === 'move_x' ? 1 : 0) - start) / (end - start)) * (size - 1)))) : (size - 1) >> 1));
}

// All sequences of a model. ani holds the .ani file, when the model keeps its frames there.
// A sequence is an animation with a weight for every bone, and often other sequences in layers on top.
// It can blend a grid of animations. With ahead, that is the one that looks straight ahead and runs forward, and otherwise the first
export function readSequences(u8, ani, ahead) {
  const r = reader(u8), bones = [], anims = [], seqs = [];
  for (let n = 0, p = r.i32(160); n < r.i32(156); n++, p += 216) {
    const f3 = o => [0, 4, 8].map(c => r.f32(p + o + c));
    bones.push({ name: r.str(p + r.i32(p)).toLowerCase(), parent: r.i32(p + 4), pos: f3(32), quat: [44, 48, 52, 56].map(c => r.f32(p + c)), rot: f3(60), posScale: f3(72), rotScale: f3(84) });
  }
  const blocks = ani && reader(ani), blockTable = r.i32(356), blockCount = r.i32(352);
  for (let n = 0, at = r.i32(184); n < r.i32(180); n++, at += 100)
    anims.push({ frames: r.i32(at + 16), fps: r.f32(at + 8) || 30, adds: r.i32(at + 12) & DELTA, bones, source: { r, blocks, at, blockTable, blockCount }, cache: new Map() });
  for (let n = 0, p = r.i32(192); n < r.i32(188); n++, p += 212) {
    const name = r.str(p + r.i32(p + 4)), flags = r.i32(p + 12), wide = Math.max(1, r.i32(p + 68)), tall = Math.max(1, r.i32(p + 72));
    const [x, y] = ahead ? place(r, p, name, wide, tall) : [0, 0], layers = [];
    for (let k = 0, q = p + r.i32(p + 152); k < r.i32(p + 148); k++, q += 24) layers.push({ seq: r.i16(q), flags: r.i32(q + 4), times: [8, 12, 16, 20].map(o => r.f32(q + o) || 0) });
    const weights = r.i32(p + 156) ? bones.map((_, b) => r.f32(p + r.i32(p + 156) + b * 4)) : bones.map(() => 1);
    seqs.push({ name, activity: r.str(p + r.i32(p + 8)), flags, loops: !!(flags & LOOPING), snaps: !!(flags & SNAP), chance: Math.abs(r.i32(p + 20)), fade: [r.f32(p + 104), r.f32(p + 108)], anim: anims[r.i16(p + r.i32(p + 60) + (y * wide + x) * 2)], layers, weights, seqs, bones });
  }
  return seqs;
}

// If a model has the moves of hands in first person, such as ACT_MELEE_VM_IDLE. Weapons have none, or only a few of their own
export function isHands(u8) {
  const r = reader(u8);
  let count = 0;
  for (let n = 0, p = r.i32(192); n < r.i32(188); n++, p += 212) if (/^act_\w*vm_/i.test(r.str(p + r.i32(p + 8)))) count++;
  return count > 3;
}

// Those that move, or all of them. other is how the same body stands in another file, for a file without standing.
export function readAnimations(u8, ani, other, all) {
  const seqs = readSequences(u8, ani, true);
  const works = s => { try { return s.anim?.frames > 1 && (all || moves(s)); } catch { return false; } }; // false when frames are missing or damaged
  const stand = seqs.find(s => /ACT_MP_STAND_MELEE$/i.test(s.activity)) ?? seqs.find(s => !(s.flags & DELTA) && /^stand|^idle/i.test(s.name))
    ?? (other?.bones.length === seqs[0]?.bones.length && other.bones.every((b, n) => b.name === seqs[0].bones[n].name) ? other : undefined);
  const whole = seqs.filter(s => !(s.flags & DELTA)), shown = whole.filter(s => !(s.flags & HIDDEN) && works(s));
  // Attacks, reloads and gestures only add to another animation. They are shown on top of standing, crouching or whatever their name says.
  // Some weapons only have an attack of their own, and stand as the others
  const under = s => {
    const act = s.activity.toLowerCase(), way = /crouch|swim|airwalk/.exec(act)?.[0] ?? 'stand', of = /(primary|secondary|melee_allclass|melee|item\d|building|pda|passtime|loserstate)\d?/.exec(act);
    const wanted = /^act_kart/.test(act) ? ['act_kart_idle'] : !of ? [] : [/deployed/.test(act) && `act_mp_${way === 'crouch' ? 'crouch_' : ''}deployed_${of[1]}`, `act_mp_${way}_${of[0]}`, `act_mp_${way}_${of[1]}`, `act_mp_stand_${of[0]}`, `act_mp_stand_${of[1]}`];
    return wanted.map(a => a && whole.find(x => x.activity.toLowerCase() === a)).find(Boolean);
  };
  const adding = stand ? seqs.filter(s => s.flags & DELTA && !(s.flags & HIDDEN) && works(s)) : [];
  // The same goes for one that leaves bones alone. Those would stay in the resting pose, which is lying down in many models
  const on = s => (s !== stand && (s.flags & DELTA || s.weights.some(w => !(w > 0))) ? { ...s, under: under(s) ?? stand } : s);
  return shown.length || adding.length ? [...shown, ...adding].map(on) : whole.filter(works);
}

function moves(s) {
  const at = c => { const p = startPose(s.bones); play(s, c, p); return p; }, first = at(0);
  return [0.25, 0.5, 0.999].some(c => {
    const other = at(c);
    return first.some((b, n) => b.pos.distanceToSquared(other[n].pos) > 1e-4 || Math.abs(b.quat.dot(other[n].quat)) < 0.99999);
  });
}
const startPose = bones => bones.map(b => { const pos = new THREE.Vector3(...b.pos), quat = new THREE.Quaternion(...b.quat); return { pos, quat, basePos: pos.clone(), baseQuat: quat.clone() }; });

const newQuat = new THREE.Quaternion(), partQuat = new THREE.Quaternion(), newPos = new THREE.Vector3();
// Puts a sequence on top of a pose. cycle goes from 0 to 1
function play(s, cycle, pose, strength = 1, depth = 0) {
  if (s.flags & LOCAL && depth < 4) {
    // Its own layers go in before it is put on top
    const own = pose.map(p => ({ pos: p.basePos.clone(), quat: p.baseQuat.clone(), basePos: p.basePos, baseQuat: p.baseQuat }));
    single({ ...s, weights: s.weights.map(w => (w > 0 ? 1 : 0)) }, cycle, own, 1);
    layer(s, cycle, own, strength, depth, true);
    pose.forEach((p, i) => { const w = s.weights[i] * strength; if (w > 0) mix(s, p, own[i].pos, own[i].quat, w); });
  } else single(s, cycle, pose, strength);
  if (depth < 4) layer(s, cycle, pose, strength, depth, false);
}
function mix(s, p, pos, quat, w) {
  if (s.flags & DELTA) {
    p.pos.addScaledVector(pos, w);
    partQuat.slerpQuaternions(NONE, quat, w); // not into newQuat, which can be quat itself
    if (s.flags & POST) p.quat.multiply(partQuat); else p.quat.premultiply(partQuat);
  } else { p.pos.lerp(pos, w); p.quat.slerp(quat, w); }
}
function single(s, cycle, pose, strength) {
  const { anim } = s;
  if (!anim || !s.weights.some(w => w > 0)) return;
  const t = cycle * Math.max(0, anim.frames - 1), n = Math.min(Math.floor(t), Math.max(0, anim.frames - 2)), a = frameOf(anim, n), b = frameOf(anim, Math.min(n + 1, anim.frames - 1));
  pose.forEach((p, i) => {
    const w = s.weights[i] * strength;
    if (!(w > 0)) return;
    if (a[i].set) { newPos.lerpVectors(a[i].pos, b[i].pos, t - n); newQuat.slerpQuaternions(a[i].quat, b[i].quat, t - n); } else if (anim.adds) return; else { newPos.copy(p.basePos); newQuat.copy(p.baseQuat); }
    mix(s, p, newPos, newQuat, w);
  });
}
function layer(s, cycle, pose, strength, depth, inside) {
  for (const { seq, flags, times: [start, peak, tail, end] } of s.layers) {
    if (!s.seqs[seq] || !!(flags & INSIDE) !== inside) continue;
    let inner = cycle, w = strength;
    if (start !== end) {
      if (cycle < start || cycle >= end) continue;
      let part = 1;
      if (cycle < peak && start !== peak) part = (cycle - start) / (peak - start);
      else if (cycle > tail && end !== tail) part = (end - cycle) / (end - tail);
      if (flags & SMOOTH) part = part * part * (3 - 2 * part);
      w = flags & CROSSFADE && cycle > tail ? (part * strength) / (1 - strength + part * strength) : flags & NOBLEND ? part : part * strength;
      inner = (cycle - start) / (end - start);
    }
    play(s.seqs[seq], inner, pose, w, depth + 1);
  }
}
function frameOf(anim, n) {
  const { cache } = anim;
  if (!cache.has(n)) { if (cache.size > 3) cache.clear(); cache.set(n, readFrame(anim, n)); }
  return cache.get(n);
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

export const lengthOf = s => Math.max(1, s.anim.frames - 1) / s.anim.fps; // in seconds

// Puts the bones of a model where a few sequences bring them. The sequences can come from another model, so their bones are
// found by name. from is any sequence of that model
export function poser(from, bones) {
  const own = new Map(bones.map((b, n) => [b.name.toLowerCase(), n]));
  const where = bones.map(b => from.bones.findIndex(x => x.name === b.name.toLowerCase()));
  const start = from.bones.map(b => { const n = own.get(b.name); return n === undefined ? b : { pos: bones[n].basePos, quat: bones[n].baseQuat }; });
  const base = bones.map(b => ({ pos: new THREE.Vector3(...b.basePos), quat: new THREE.Quaternion(...b.baseQuat) }));
  // In a few animations of TF2, the Scout's dog tags fly far away
  const tags = bones.map(b => /dogtag/i.test(b.name));
  const pose = startPose(start), one = new THREE.Vector3(1, 1, 1), local = new THREE.Matrix4();
  // list has [sequence, cycle from 0 to 1, strength], the lowest first
  return (list, matrices) => {
    for (const p of pose) { p.pos.copy(p.basePos); p.quat.copy(p.baseQuat); }
    for (const [seq, cycle, strength] of list) play(seq, cycle, pose, strength);
    bones.forEach((bone, i) => {
      let { pos, quat } = pose[where[i]] ?? base[i];
      if (tags[i] && pos.lengthSq() > 400) pos = pose[where[i]]?.basePos ?? base[i].pos;
      local.compose(pos, quat, one);
      if (bone.parent < 0) matrices[i].copy(local);
      else matrices[i].multiplyMatrices(matrices[bone.parent], local);
    });
  };
}
// Returns a function that puts the bones where one animation has them after some seconds
export function player(seq, bones) {
  const put = poser(seq, bones), at = (s, seconds) => (seconds / lengthOf(s)) % 1;
  const run = (seconds, matrices) => put([...(seq.under ? [[seq.under, at(seq.under, seconds), 1]] : []), [seq, at(seq, seconds), 1]], matrices);
  run.seconds = lengthOf(seq);
  return run;
}

// The animation to start with: standing, if there is one
export const firstChoice = list => [/^stand|act_mp_stand/i, /idle/i].map(t => list.find(a => !/taunt|menu/i.test(a.name) && (t.test(a.name) || t.test(a.activity)))).find(Boolean);
