// The loose parts of a weapon, such as a chain or a tassel, that swing after the rest.
// Follows jigglebones.cpp from Valve's public Source SDK 2013. A bone has a tip that hangs on springs, a base that
// hangs on springs, or it squeezes together after a bump. The page can be slower than the game, so long pictures go in parts.
import * as THREE from 'three';

const FLEXIBLE = 1, RIGID = 2, YAW = 4, PITCH = 8, ANGLE = 0x10, LENGTH = 0x20, BASE = 0x40, BOING = 0x80;
const PART = 0.02;
const { abs, acos, atan2, cos, hypot, sin, min, max, PI } = Math;

// bones are those of the model. follow says which bones go along with the hands, and those never swing.
// Returns nothing for a model without loose parts
export function jiggler(bones, follow) {
  const loose = bones.map((b, n) => b.jiggle && follow[n] < 0 && {
    ...b.jiggle, ready: false,
    tip: new THREE.Vector3(), tipSpeed: new THREE.Vector3(),
    base: new THREE.Vector3(), baseSpeed: new THREE.Vector3(), rub: new THREE.Vector3(), // rub slows it down at its limits
    was: new THREE.Vector3(), way: new THREE.Vector3(), fast: 0, bump: new THREE.Vector3(), bumped: 0, // for the squeeze: how it moved, and which way and how long ago it bumped
  });
  if (!loose.some(Boolean)) return null;
  let seconds = 0, flipped = false, fresh = true, going = false;
  const world = new THREE.Matrix4(), back = new THREE.Matrix4(), bent = new THREE.Matrix4();
  // Where the bone would be if it were stiff: its place, its three directions and its tip
  const at = new THREE.Vector3(), left = new THREE.Vector3(), up = new THREE.Vector3(), ahead = new THREE.Vector3(), goal = new THREE.Vector3();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), push = new THREE.Vector3(), l = new THREE.Vector3(), u = new THREE.Vector3(), f = new THREE.Vector3(), old = new THREE.Vector3();
  const parts = (v, to) => to.set(left.dot(v), up.dot(v), ahead.dot(v));
  const join = (v, to) => { const { x, y, z } = v; return to.set(0, 0, 0).addScaledVector(left, x).addScaledVector(up, y).addScaledVector(ahead, z); };

  // Keeps the tip between two angles to the side (axis x) or up and down (axis y)
  function limit(j, axis, low, high) {
    parts(a.subVectors(j.tip, at), b);
    const angle = atan2(b[axis], b.z), to = min(high, max(low, angle));
    if (angle === to) return;
    const s = sin(to), c = cos(to), along = b[axis] * s + b.z * c;
    b[axis] = along * s;
    b.z = along * c;
    join(b, j.tip).add(at);
    j.tipSpeed.set(0, 0, 0);
  }
  function swing(j, time) {
    push.set(0, -j.tipMass, 0);
    if (j.flags & FLEXIBLE) {
      const off = parts(a.subVectors(goal, j.tip), a), speed = parts(j.tipSpeed, b);
      a.set(j.yawStiffness * off.x - j.yawDamping * speed.x, j.pitchStiffness * off.y - j.pitchDamping * speed.y, j.flags & LENGTH ? 0 : j.alongStiffness * off.z - j.alongDamping * speed.z);
      push.add(join(a, b));
    }
    j.tipSpeed.addScaledVector(push, time);
    j.tip.addScaledVector(j.tipSpeed, time);
    if (j.flags & YAW) limit(j, 'x', j.minYaw, j.maxYaw);
    if (j.flags & PITCH) limit(j, 'y', j.minPitch, j.maxPitch);
    f.subVectors(j.tip, at).normalize();
    if (j.flags & ANGLE) {
      const dot = min(1, max(-1, f.dot(ahead))), angle = dot < 0 ? 2 * PI - acos(dot) : acos(dot);
      if (angle > j.angleLimit) {
        a.subVectors(goal, j.tip).normalize();
        j.tip.copy(goal).addScaledVector(a, -j.length * sin(j.angleLimit));
        f.subVectors(j.tip, at).normalize();
      }
    }
    if (j.flags & LENGTH) {
      j.tip.copy(at).addScaledVector(f, j.length);
      j.tipSpeed.addScaledVector(f, -j.tipSpeed.dot(f));
    }
  }
  function slide(j, time) {
    push.subVectors(at, j.base).multiplyScalar(j.baseStiffness).addScaledVector(j.baseSpeed, -j.baseDamping).add(j.rub);
    push.y -= j.baseMass;
    old.copy(j.base);
    j.baseSpeed.addScaledVector(push, time);
    j.base.addScaledVector(j.baseSpeed, time);
    j.rub.set(0, 0, 0);
    const off = parts(a.subVectors(j.base, at), a), speed = parts(j.baseSpeed, b);
    for (const [axis, low, high, friction] of [['x', j.baseMinLeft, j.baseMaxLeft, j.baseLeftFriction], ['y', j.baseMinUp, j.baseMaxUp, j.baseUpFriction], ['z', j.baseMinForward, j.baseMaxForward, j.baseForwardFriction]]) {
      const to = off[axis] < low ? low : off[axis] > high ? high : off[axis];
      if (to === off[axis]) continue;
      off[axis] = to;
      join(f.copy(speed).setComponent('xyz'.indexOf(axis), 0), l);
      j.rub.addScaledVector(l, -friction);
    }
    join(off, j.base).add(at);
    j.baseSpeed.subVectors(j.base, old).divideScalar(time);
  }
  // Squeezes the bone after a bump
  function boing(j) {
    a.subVectors(at, j.was);
    j.was.copy(at);
    const far = a.length(), speed = far / seconds;
    if (far > 0.01) a.divideScalar(far); else a.set(0, 1, 0);
    j.bumped += seconds;
    if ((speed > 5 || j.fast > 5) && j.bumped > 0.5 && (abs(j.fast - speed) > j.boingImpactSpeed || a.dot(j.way) < j.boingImpactAngle)) {
      j.bumped = 0;
      j.bump.copy(a).negate();
    }
    j.way.copy(a);
    j.fast = speed;
    const damping = 1 - j.boingDampingRate * j.bumped;
    if (damping < 0.01) return;
    const flex = j.boingAmplitude * cos(j.boingFrequency * j.bumped) * damping ** 4, wide = 1 + flex, more = -2 * flex;
    // Wider in all directions, but shorter along one that the game makes out of the bump. x, y and z are as in Source, with Z up
    const { x: y, y: z, z: x } = j.bump, side = abs(x) < 0.9 ? hypot(y, z) : hypot(x, y);
    const way = abs(x) < 0.9 ? a.set(-y / side, (x * z) / side, z) : a.set(0, -side, z), wider = (v, n) => join(b.set(0, 0, 0).setComponent(n, wide).addScaledVector(way, more * way.getComponent(n)), v);
    bent.makeBasis(wider(l, 0), wider(u, 1), wider(push, 2)).setPosition(at);
  }

  // Starts a picture. where puts the model in the world, and without time all parts go to where they belong
  function begin(time, where) {
    seconds = time;
    fresh = !time || !going;
    going = true;
    world.copy(where);
    back.copy(where).invert();
    flipped = where.determinant() < 0;
  }
  // Moves one bone. matrix is where it belongs, in the space of the model
  function bend(n, matrix) {
    const j = loose[n];
    if (!j) return;
    bent.multiplyMatrices(world, matrix);
    at.setFromMatrixPosition(bent);
    bent.extractBasis(left, up, ahead);
    goal.copy(at).addScaledVector(ahead, j.length);
    if (fresh || !j.ready) {
      j.ready = true;
      j.tip.copy(goal);
      j.base.copy(at);
      j.was.copy(at);
      for (const v of [j.tipSpeed, j.baseSpeed, j.rub, j.way]) v.set(0, 0, 0);
      j.bump.set(0, 1, 0);
      j.fast = j.bumped = 0;
      if (fresh) return;
    }
    const tips = j.flags & (FLEXIBLE | RIGID), count = Math.ceil(seconds / PART);
    for (let k = 0; k < count; k++) {
      if (tips) swing(j, seconds / count);
      if (j.flags & BASE) slide(j, seconds / count);
    }
    if (tips) {
      f.subVectors(j.tip, at).normalize();
      l.crossVectors(up, f).normalize();
      u.crossVectors(f, l);
      if (flipped) l.negate();
      bent.makeBasis(l, u, f).setPosition(at);
    }
    if (j.flags & BASE) bent.setPosition(j.base);
    else if (j.flags & BOING) boing(j);
    matrix.multiplyMatrices(back, bent);
  }
  // rest is for a view that can jump, such as after a walk during a pause. The next picture starts with all parts where they belong
  return { begin, bend, rest() { going = false; } };
}
