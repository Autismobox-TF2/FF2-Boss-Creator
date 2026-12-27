// Gives a model the skeleton of a TF2 class.
// With a skeleton of its own, each limb moves to where the class has it, and its bones become the bones of the class.
// Without one, every vertex moves like the closest part of the class.
import * as THREE from 'three';

const V = (a, n = 0) => new THREE.Vector3(a[n * 3], a[n * 3 + 1], a[n * 3 + 2]);

// ---------- Names of bones ----------

const FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky'];
const JAPANESE = [['左', 'left '], ['右', 'right '], ['センター', 'hips'], ['下半身', 'pelvis'], ['上半身', 'spine'], ['首', 'neck'], ['頭', 'head'], ['肩', 'shoulder'], ['ひじ', 'elbow'], ['手首', 'hand'], ['足首', 'foot'], ['ひざ', 'knee'], ['腕', 'upperarm'], ['足', 'thigh'], ['つま先', 'toe']];

// The bone of the class for every bone of the model, by its name. Knows the names of Mixamo, Blender, Unreal, Unity, VRoid, 3ds Max, Source and MMD
export function mapBones(bones) {
  const kids = bones.map(() => []), out = bones.map(() => null);
  bones.forEach((b, n) => kids[b.parent]?.push(n));
  const words = bones.map(b => {
    let t = JAPANESE.reduce((s, [a, e]) => s.replaceAll(a, e), b.name);
    t = t.replace(/^.*[:|]/, '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_\-.\s]+/g, ' ').toLowerCase().replace(/([a-z])(\d)/g, '$1 $2');
    return ` ${t} `.replace(/ (valve ?biped|bip ?\d*|biped|mixamorig ?\d*|j|def|org|c|jnt|joint|bone|armature|character ?\d*) (?=\S)/g, ' ').replace(/ (valve ?biped|bip ?\d*|def|org|c|j) (?=\S)/g, ' ');
  });
  const side = words.map(w => (/ (l|left|lft) |^ left|left $/.test(w) ? 'L' : / (r|right|rgt) |^ right|right $/.test(w) ? 'R' : ''));
  const has = (re, s) => words.some((w, n) => re.test(w) && (!s || side[n]));
  const upLeg = has(/thigh|up ?leg|upper ?leg/, true), upArm = has(/upper ?arm|(^| )arm /, true);
  const spine = [];
  words.forEach((w, n) => {
    if (/twist|roll| ik|pole|helper|target|weapon|prop|nub|end $|breast|skirt|hair|cape|tail|jiggle|ctrl|control/.test(w)) return;
    const s = side[n], put = name => { if (!out.includes(name)) out[n] = name; };
    if (!s) {
      if (/pelvis|hips?( |$)/.test(w)) put('bip_pelvis');
      else if (/head/.test(w) && !/top/.test(w)) put('bip_head');
      else if (/neck/.test(w)) put('bip_neck');
      else if (/spine|chest|torso|abdomen|waist|stomach|ribs/.test(w)) spine.push(n);
      return;
    }
    const finger = FINGERS.findIndex(f => w.includes(f)), little = /little/.test(w) ? 4 : finger, valve = / finger (\d)(\d)?/.exec(w);
    if (little >= 0 || valve) return; // below, by where they are in the hand
    if (/toe|ball/.test(w)) put(`bip_toe_${s}`);
    else if (/foot|ankle/.test(w)) put(`bip_foot_${s}`);
    else if (/thigh|up ?leg|upper ?leg|hip/.test(w)) put(`bip_hip_${s}`);
    else if (/calf|shin|knee|low(er)? ?leg/.test(w)) put(`bip_knee_${s}`);
    else if (/leg/.test(w)) put(upLeg ? `bip_knee_${s}` : `bip_hip_${s}`);
    else if (/hand|wrist/.test(w)) put(`bip_hand_${s}`);
    else if (/fore ?arm|low(er)? ?arm|elbow/.test(w)) put(`bip_lowerArm_${s}`);
    else if (/shoulder/.test(w)) put(upArm ? `bip_collar_${s}` : `bip_upperArm_${s}`);
    else if (/clavicle|collar/.test(w)) put(`bip_collar_${s}`);
    else if (/arm/.test(w)) put(`bip_upperArm_${s}`);
  });
  // Blender's Rigify calls everything from the hips to the head a spine
  const depth = n => { let d = 0; for (let p = bones[n].parent; p >= 0; p = bones[p].parent) d++; return d; };
  spine.sort((a, b) => depth(a) - depth(b));
  if (!out.includes('bip_pelvis') && spine.length) out[spine.shift()] = 'bip_pelvis';
  if (!out.includes('bip_head') && spine.length > 3) out[spine.pop()] = 'bip_head';
  if (!out.includes('bip_neck') && spine.length > 4) out[spine.pop()] = 'bip_neck';
  spine.forEach((n, k) => { out[n] = `bip_spine_${spine.length === 1 ? 1 : Math.round(k * 3 / (spine.length - 1))}`; });
  // Fingers, from the hand outward
  words.forEach((w, n) => {
    const valve = / finger (\d)/.exec(w), f = valve ? +valve[1] : /little/.test(w) ? 4 : FINGERS.findIndex(x => w.includes(x)), s = side[n];
    if (f < 0 || f > 4 || !s || /twist| ik|meta|nub|end $/.test(w)) return;
    let step = 0;
    for (let p = bones[n].parent; p >= 0 && !out[p]?.startsWith('bip_hand'); p = bones[p].parent) if (new RegExp(valve ? ` finger ${valve[1]}` : f === 4 ? 'little|pinky' : FINGERS[f]).test(words[p]) && !/meta/.test(words[p])) step++;
    if (step < 3) out[n] = `bip_${FINGERS[f]}_${step}_${s}`;
  });
  return out;
}
export const isPerson = map => ['bip_pelvis', 'bip_head', 'bip_hip_L', 'bip_hip_R', 'bip_knee_L', 'bip_knee_R', 'bip_upperArm_L', 'bip_upperArm_R', 'bip_lowerArm_L', 'bip_lowerArm_R'].every(n => map.includes(n));

// ---------- Which way is up ----------

// turn is how often the person turned it by a quarter around each axis
export function stand(shape, turn, map) {
  const m = new THREE.Matrix4(), at = n => V(shape.bones[map.indexOf(n)].pos);
  if (map && isPerson(map)) {
    const snap = v => { const a = v.toArray(), k = a.map(Math.abs).indexOf(Math.max(...a.map(Math.abs))); return new THREE.Vector3(...a.map((x, n) => (n === k ? Math.sign(x) : 0))); };
    const up = snap(at('bip_head').sub(at('bip_pelvis'))), left = snap(at('bip_hip_L').sub(at('bip_hip_R')).projectOnPlane(up));
    m.makeBasis(left, up, new THREE.Vector3().crossVectors(left, up)).transpose();
  }
  const q = Math.PI / 2, e = new THREE.Matrix4();
  for (const [axis, k] of [['X', turn[0]], ['Y', turn[1]], ['Z', turn[2]]]) if (k) m.premultiply(e[`makeRotation${axis}`](k * q));
  return m;
}
function moved(shape, matrix) {
  const position = Float32Array.from(shape.position), normal = Float32Array.from(shape.normal), v = new THREE.Vector3();
  for (let n = 0; n < position.length; n += 3) {
    v.set(position[n], position[n + 1], position[n + 2]).applyMatrix4(matrix).toArray(position, n);
    v.set(normal[n], normal[n + 1], normal[n + 2]).transformDirection(matrix).toArray(normal, n);
  }
  return { ...shape, position, normal, bones: shape.bones.map(b => ({ ...b, pos: V(b.pos).applyMatrix4(matrix).toArray() })) };
}
export function bounds(position, used) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  const add = n => { for (let c = 0; c < 3; c++) { const x = position[n * 3 + c]; if (x < min[c]) min[c] = x; if (x > max[c]) max[c] = x; } };
  if (used) for (const p of used) p.index.forEach(add); else for (let n = 0; n < position.length / 3; n++) add(n);
  return { min, max };
}

// ---------- As a thing: a weapon, or a model for an ability ----------

// size is the longest side for a weapon and the height for the rest. grip is the part of the length below the hand
export function fitThing(shape, { turn, size, weapon }) {
  let s = moved(shape, stand(shape, turn));
  let { min, max } = bounds(s.position, s.parts);
  const sides = max.map((x, c) => x - min[c]);
  if (weapon) {
    // The longest side goes up from the hand, and the flattest side to the side
    const order = [0, 1, 2].sort((a, b) => sides[b] - sides[a]), row = k => [0, 1, 2].map(c => +(c === k));
    const [long, wide] = order, m = new THREE.Matrix4(), y = new THREE.Vector3(...row(long)), z = new THREE.Vector3(...row(wide));
    if (!turn.some(Boolean)) { m.makeBasis(new THREE.Vector3().crossVectors(y, z), y, z).transpose(); s = moved(s, m); ({ min, max } = bounds(s.position, s.parts)); }
  }
  const high = max[1] - min[1] || 1, k = size / (weapon ? Math.max(...max.map((x, c) => x - min[c])) : high), mid = c => (min[c] + max[c]) / 2;
  const place = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(-mid(0), weapon ? -min[1] - high * 0.18 : -min[1], -mid(2)));
  // Weapons are stored with the handle along Y. Everything else has Z up and looks along X
  if (!weapon) place.premultiply(new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1));
  s = moved(s, place);
  const count = s.position.length / 3;
  return { ...s, index: new Uint8Array(count * 3), weight: Float32Array.from({ length: count * 3 }, (_, n) => +!(n % 3)) };
}

// ---------- As a player ----------

const NEXT = { bip_pelvis: 'bip_spine_0', bip_spine_0: 'bip_spine_1', bip_spine_1: 'bip_spine_2', bip_spine_2: 'bip_spine_3', bip_spine_3: 'bip_neck', bip_neck: 'bip_head' };
for (const s of 'LR') Object.assign(NEXT, { [`bip_collar_${s}`]: `bip_upperArm_${s}`, [`bip_upperArm_${s}`]: `bip_lowerArm_${s}`, [`bip_lowerArm_${s}`]: `bip_hand_${s}`, [`bip_hip_${s}`]: `bip_knee_${s}`, [`bip_knee_${s}`]: `bip_foot_${s}`, [`bip_foot_${s}`]: `bip_toe_${s}`, ...Object.fromEntries(FINGERS.flatMap(f => [0, 1].map(k => [`bip_${f}_${k}_${s}`, `bip_${f}_${k + 1}_${s}`]))) });

// cls is the class model from mdl.js: { mdl, vvd }. The model becomes as tall as the class, so that its hitboxes fit
export function fitPlayer(shape, cls, { turn }) {
  const names = mapBones(shape.bones), person = !!shape.skin && isPerson(names);
  const s = moved(shape, stand(shape, turn, person ? names : null)), { min, max } = bounds(s.position, s.parts);
  // With a skeleton, a tall hat or horns don't make the rest smaller
  const k = person ? cls.mdl.bones.find(b => b.name === 'bip_head').pos[1] / (s.bones[names.indexOf('bip_head')].pos[1] - min[1]) : bounds(cls.vvd.position).max[1] / (max[1] - min[1] || 1);
  return { ...s, ...(person ? byBones(s, names, cls, k, min) : byShape(s, cls, k, min, max)), person };
}

function byBones(s, names, cls, k, min) {
  const to = new Map(cls.mdl.bones.map((b, n) => [b.name, { n, pos: new THREE.Vector3(...b.pos) }]));
  const place = b => V(b.pos).sub(new THREE.Vector3(0, min[1], 0)).multiplyScalar(k);
  const from = new Map();
  names.forEach((name, n) => { if (name && to.has(name)) from.set(name, place(s.bones[n])); });
  // The next joint that both have
  const after = name => { let n = NEXT[name]; while (n && !from.has(n)) n = NEXT[n]; return n && to.has(n) ? n : undefined; };
  const chain = name => { for (let b = cls.mdl.bones[cls.mdl.bones[to.get(name).n].parent]; b; b = cls.mdl.bones[b.parent]) if (from.has(b.name)) return b.name; };
  const turned = new Map(), change = new Map();
  const axes = (at, s, a) => { // a hand has a direction and a side
    const m = at.get(`bip_middle_0_${s}`), i = at.get(`bip_index_0_${s}`), p = at.get(`bip_pinky_0_${s}`) ?? at.get(`bip_ring_0_${s}`), pos = v => v.pos ?? v;
    if (!m || !i || !p) return null;
    const y = pos(m).clone().sub(a).normalize(), z = pos(i).clone().sub(pos(p)).projectOnPlane(y).normalize();
    return new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z);
  };
  const work = name => {
    if (turned.has(name)) return;
    const up = chain(name);
    if (up) work(up);
    const a = from.get(name), b = to.get(name).pos, next = after(name), q = (up ? turned.get(up) : new THREE.Quaternion()).clone(), trunk = /pelvis|spine|neck|head/.test(name);
    if (trunk) q.identity();
    let length = 1, dir = new THREE.Vector3(0, 1, 0);
    const hand = /^bip_hand_(.)$/.exec(name)?.[1], A = hand && axes(from, hand, a), B = hand && axes(to, hand, b);
    if (A && B) q.setFromRotationMatrix(B.multiply(A.transpose()));
    else if (next) {
      dir = from.get(next).clone().sub(a);
      const want = to.get(next).pos.clone().sub(b), l = dir.length();
      if (l > 0.8 && !/foot/.test(name)) length = want.length() / l;
      if (!trunk && l > 0.01) q.premultiply(new THREE.Quaternion().setFromUnitVectors(dir.clone().applyQuaternion(q).normalize(), want.normalize()));
      dir.normalize();
      if (trunk) { dir.set(0, 1, 0); length = Math.max(0.3, Math.min(3, (to.get(next).pos.y - b.y) / Math.max(0.5, from.get(next).y - a.y))); }
    }
    turned.set(name, q);
    // Longer or shorter along the bone, and then turned to where the class has it
    const stretch = new THREE.Matrix4().identity(), d = dir.toArray();
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) stretch.elements[c * 4 + r] += (length - 1) * d[r] * d[c];
    change.set(name, new THREE.Matrix4().makeTranslation(...b).multiply(new THREE.Matrix4().makeRotationFromQuaternion(q)).multiply(stretch).multiply(new THREE.Matrix4().makeTranslation(-a.x, -a.y, -a.z)));
  };
  [...from.keys()].forEach(work);
  const known = s.bones.map((_, n) => { for (let b = n; b >= 0; b = s.bones[b].parent) if (change.has(names[b])) return names[b]; return 'bip_pelvis'; });
  const first = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(0, -min[1], 0));
  const mats = known.map(n => new THREE.Matrix4().multiplyMatrices(change.get(n), first)), bone = known.map(n => to.get(n).n);

  const count = s.position.length / 3, position = new Float32Array(count * 3), normal = new Float32Array(count * 3), index = new Uint8Array(count * 3), weight = new Float32Array(count * 3);
  const m = new THREE.Matrix4(), v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (let n = 0; n < count; n++) {
    m.elements.fill(0);
    const sum = new Map();
    for (let c = 0; c < 4; c++) {
      const w = s.skin.weight[n * 4 + c], b = s.skin.index[n * 4 + c];
      if (!w) continue;
      for (let e = 0; e < 16; e++) m.elements[e] += mats[b].elements[e] * w;
      sum.set(bone[b], (sum.get(bone[b]) ?? 0) + w);
    }
    if (!sum.size) { m.copy(mats[0]); sum.set(bone[0], 1); }
    v.set(s.position[n * 3], s.position[n * 3 + 1], s.position[n * 3 + 2]).applyMatrix4(m).toArray(position, n * 3);
    v.set(s.normal[n * 3], s.normal[n * 3 + 1], s.normal[n * 3 + 2]).applyMatrix3(nm.getNormalMatrix(m)).normalize().toArray(normal, n * 3);
    strongest(sum, index, weight, n);
  }
  // Feet on the ground
  const low = bounds(position, s.parts).min[1];
  for (let n = 1; n < position.length; n += 3) position[n] -= low;
  return { position, normal, index, weight };
}

// TF2 has at most three bones for a vertex
function strongest(sum, index, weight, n) {
  const best = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 3), total = best.reduce((t, x) => t + x[1], 0) || 1;
  best.forEach(([b, w], c) => { index[n * 3 + c] = b; weight[n * 3 + c] = w / total; });
}

// The class with its arms up by some degrees, as the matrices that move the bones there
function armsUp(cls, degrees) {
  const { bones } = cls.mdl, at = n => bones.findIndex(b => b.name === n), out = bones.map(() => new THREE.Matrix4());
  if (degrees) for (const [s, sign] of [['L', 1], ['R', -1]]) {
    const top = at(`bip_upperArm_${s}`), a = new THREE.Vector3(...bones[top].pos), straight = [`bip_lowerArm_${s}`, `bip_hand_${s}`];
    const dir = angle => new THREE.Vector3(sign * Math.cos(angle), Math.sin(angle), 0), goal = dir((degrees - 90) * Math.PI / 180);
    let place = a.clone(), last = new THREE.Matrix4(), from = top;
    for (const next of [...straight, null]) {
      const start = new THREE.Vector3(...bones[from].pos), end = next ? new THREE.Vector3(...bones[at(next)].pos) : null;
      const m = end ? new THREE.Matrix4().makeTranslation(...place).multiply(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(end.clone().sub(start).normalize(), goal))).multiply(new THREE.Matrix4().makeTranslation(-start.x, -start.y, -start.z)) : last;
      for (let b = 0; b < bones.length; b++) { let p = b; while (p >= 0 && p !== from) p = bones[p].parent; if (p === from) out[b].copy(m); }
      if (end) { place = end.clone().applyMatrix4(m); last = m; from = at(next); }
    }
  }
  return out;
}

function grid(position, cell) {
  const map = new Map(), key = (x, y, z) => `${x},${y},${z}`, g = x => Math.floor(x / cell);
  for (let n = 0; n < position.length / 3; n++) { const q = key(g(position[n * 3]), g(position[n * 3 + 1]), g(position[n * 3 + 2])); if (!map.has(q)) map.set(q, []); map.get(q).push(n); }
  // The closest few, from the cells around it outward
  const { min, max } = bounds(position), into = (v, c) => Math.max(min[c], Math.min(max[c], v));
  return (px, py, pz, many) => {
    const best = [], x = into(px, 0), y = into(py, 1), z = into(pz, 2); // from far away, the search starts at the edge
    for (let r = 0; r < 40; r++) {
      if (best.length >= many && best[many - 1][0] <= ((r - 1) * cell) ** 2) break;
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let l = -r; l <= r; l++) {
        if (Math.max(Math.abs(i), Math.abs(j), Math.abs(l)) !== r) continue;
        for (const n of map.get(key(g(x) + i, g(y) + j, g(z) + l)) ?? []) {
          const d = (position[n * 3] - x) ** 2 + (position[n * 3 + 1] - y) ** 2 + (position[n * 3 + 2] - z) ** 2;
          if (best.length < many || d < best.at(-1)[0]) { best.push([d, n]); best.sort((a, b) => a[0] - b[0]); if (best.length > many) best.pop(); }
        }
      }
    }
    const far = (px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2;
    return best.map(([d, n]) => [d + far, n]);
  };
}

function byShape(s, cls, k, min, max) {
  const { vvd } = cls, mid = c => (min[c] + max[c]) / 2, count = s.position.length / 3;
  const position = new Float32Array(count * 3);
  for (let n = 0; n < count; n++) for (let c = 0; c < 3; c++) position[n * 3 + c] = (s.position[n * 3 + c] - (c === 1 ? min[1] : mid(c))) * k;
  const v = new THREE.Vector3();
  const pose = mats => { const out = new Float32Array(vvd.position.length), m = new THREE.Matrix4(); for (let n = 0; n < vvd.count; n++) { m.elements.fill(0); for (let c = 0; c < 4; c++) { const w = vvd.weights[n * 4 + c]; if (w) for (let e = 0; e < 16; e++) m.elements[e] += mats[vvd.bones[n * 4 + c]].elements[e] * w; } v.set(vvd.position[n * 3], vvd.position[n * 3 + 1], vvd.position[n * 3 + 2]).applyMatrix4(m).toArray(out, n * 3); } return out; };
  // Arms down, halfway or straight out: whatever is closest to the model
  let best;
  const step = Math.max(1, Math.floor(count / 900));
  for (const degrees of [0, 45, 65, 90]) {
    const mats = armsUp(cls, degrees), near = grid(pose(mats), 4);
    let off = 0;
    for (let n = 0; n < count; n += step) off += Math.sqrt(near(...position.subarray(n * 3, n * 3 + 3), 1)[0]?.[0] ?? 1e4);
    // and the other way around, so that arms without anything near them count too
    const posed = pose(mats), few = Math.max(1, Math.floor(count / 4000));
    for (let n = 0; n < vvd.count; n += 12) {
      let least = Infinity;
      for (let i = 0; i < count; i += few) least = Math.min(least, (position[i * 3] - posed[n * 3]) ** 2 + (position[i * 3 + 1] - posed[n * 3 + 1]) ** 2 + (position[i * 3 + 2] - posed[n * 3 + 2]) ** 2);
      off += Math.sqrt(least) * (count / step) / (vvd.count / 12);
    }
    if (!best || off < best.off) best = { off, mats, near };
  }
  const index = new Uint8Array(count * 3), weight = new Float32Array(count * 3), sums = [];
  // Something that isn't shaped like a person, such as a big head, would be pulled apart. It stays in one piece
  if (best.off / Math.ceil(count / step) / 2 > 5) {
    const hips = cls.mdl.bones.findIndex(b => b.name === 'bip_pelvis');
    for (let n = 0; n < count; n++) { index[n * 3] = hips; weight[n * 3] = 1; }
    return { position, normal: Float32Array.from(s.normal), index, weight, whole: true };
  }
  for (let n = 0; n < count; n++) {
    const sum = new Map();
    for (const [d, i] of best.near(...position.subarray(n * 3, n * 3 + 3), 6)) for (let c = 0; c < 4; c++) { const w = vvd.weights[i * 4 + c]; if (w) sum.set(vvd.bones[i * 4 + c], (sum.get(vvd.bones[i * 4 + c]) ?? 0) + w / (Math.sqrt(d) + 0.4)); }
    const total = [...sum.values()].reduce((a, b) => a + b, 0) || 1;
    for (const [b, w] of sum) sum.set(b, w / total);
    sums.push(sum);
  }
  smooth(s, position, sums);
  // Back to the pose of the class
  const m = new THREE.Matrix4(), back = best.mats.map(x => x.clone().invert()), normal = new Float32Array(count * 3), nm = new THREE.Matrix3();
  for (let n = 0; n < count; n++) {
    strongest(sums[n], index, weight, n);
    m.elements.fill(0);
    for (let c = 0; c < 3; c++) if (weight[n * 3 + c]) for (let e = 0; e < 16; e++) m.elements[e] += back[index[n * 3 + c]].elements[e] * weight[n * 3 + c];
    v.fromArray(position, n * 3).applyMatrix4(m).toArray(position, n * 3);
    v.set(s.normal[n * 3], s.normal[n * 3 + 1], s.normal[n * 3 + 2]).applyMatrix3(nm.setFromMatrix4(m)).normalize().toArray(normal, n * 3);
  }
  return { position, normal, index, weight };
}

// Spreads the weights a little over the surface, so that there are no hard edges between bones
function smooth(s, position, sums) {
  const place = new Map(), same = new Int32Array(sums.length);
  for (let n = 0; n < sums.length; n++) { const q = `${position[n * 3].toFixed(2)},${position[n * 3 + 1].toFixed(2)},${position[n * 3 + 2].toFixed(2)}`; if (!place.has(q)) place.set(q, n); same[n] = place.get(q); }
  const near = new Map();
  const link = (a, b) => { if (!near.has(a)) near.set(a, new Set()); near.get(a).add(b); };
  for (const p of s.parts) for (let t = 0; t < p.index.length; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const x = same[p.index[t + a]], y = same[p.index[t + b]]; if (x !== y) { link(x, y); link(y, x); } }
  for (let round = 0; round < 3; round++) {
    const next = new Map();
    for (const [n, around] of near) {
      const sum = new Map([...sums[n]].map(([b, w]) => [b, w * 0.5]));
      for (const o of around) for (const [b, w] of sums[o]) sum.set(b, (sum.get(b) ?? 0) + w * 0.5 / around.size);
      next.set(n, sum);
    }
    for (const [n, sum] of next) sums[n] = sum;
  }
  for (let n = 0; n < sums.length; n++) sums[n] = sums[same[n]];
}
