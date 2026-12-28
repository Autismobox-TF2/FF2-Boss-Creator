// Draws the small animations of the cards. demos/README.md says how they should look and move.
//
// A place is [x, y, z] in tiles: x to the right, y to the front and z up. Shapes of a thing are in tiles too, with its foot at 0, 0
// and up as negative y. Everything follows from the time, so the same moment always looks the same.

export const WIDTH = 480, HEIGHT = 256, BACKGROUND = '#212326';
export const DEPTH = 0.62;
const EARTH = 0.2; // how high a tile of ground and the strip of earth at the front are

export const COLORS = {
  ground: '#b58a5e', groundLight: '#c79d70', groundDark: '#97693f', earth: '#74502f',
  red: '#b8383b', redDark: '#8c282b', blu: '#5885a2', bluDark: '#3f6480',
  skin: '#e0ac84', skinDark: '#c48f68', tan: '#c98d5f', tanDark: '#a86f45',
  hair: '#5a3620', leather: '#6b4527', leatherLight: '#8a5c36', khaki: '#b7a074', khakiDark: '#94805a',
  metal: '#8b9196', metalLight: '#b9bfc3', metalDark: '#5a6066', dark: '#34373b',
  ice: '#8fd0ee', iceDark: '#4a9fce', purple: '#9a5bd0', gold: '#e3b341', black: '#1b1d20',
  fire: '#ef7f2d', fireLight: '#ffd15c', smoke: '#a9a59f', heal: '#7fc65a', healDark: '#569a37', white: '#f0ebe2',
};
const C = COLORS;

// ---------- Time ----------

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, p) => a + (b - a) * p;
// How far a movement from "from" to "to" is at this time, from 0 to 1
export const part = (t, from, to) => clamp((t - from) / (to - from));
export const ease = p => p * p * (3 - 2 * p); // slow in and slow out
export const go = (t, from, to, a = 0, b = 1) => mix(a, b, ease(part(t, from, to)));
// Squash and stretch: 22% at the moment something lands or changes, gone after half a second
export const land = since => (since < 0 || since > 0.5 ? 0 : 0.22 * Math.cos(since * 4 * Math.PI) * (1 - since * 2) ** 1.5);
export const wave = (t, seconds, size = 1) => Math.sin(t / seconds * 2 * Math.PI) * size;
// The same "random" number from 0 to 1 for the same n
export const chance = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

// Goes to 1 at "from" and back to 0 at "to"
export const during = (t, from, to, soft = 0.3) => go(t, from, from + soft) * (1 - go(t, to, to + soft));
// A quick shake to the left and right, for someone who gets hurt
export const shake = (since, long = 0.4, size = 0.05) => (since > 0 && since < long ? (Math.floor(since / 0.04) % 2 - 0.5) * size * 2 : 0);
// A jump of this height
export const hop = (t, from, to, high = 0.5) => { const p = part(t, from, to); return high * 4 * p * (1 - p); };
// Two colors mixed
export const blend = (a, b, p) => `#${[1, 3, 5].map(i => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), p)).toString(16).padStart(2, '0')).join('')}`;

// ---------- Shapes ----------

class Brush {
  constructor(c) { this.c = c; this.tint = null; }
  // tint is a color and how much of it goes over everything, such as ice over someone frozen
  tone(color) { return this.tint ? blend(color, ...this.tint) : color; }
  fill(color) { this.c.fillStyle = this.tone(color); this.c.fill(); return this; }
  circle(x, y, r, color) { return this.oval(x, y, r, r, color); }
  oval(x, y, rx, ry, color, turn = 0) { this.c.beginPath(); this.c.ellipse(x, y, Math.max(rx, 0), Math.max(ry, 0), turn, 0, 7); return this.fill(color); }
  box(x, y, w, h, color, r = 0.04) { this.c.beginPath(); this.c.roundRect(x, y, w, h, r); return this.fill(color); }
  // A line with round ends through all points
  line(points, width, color) {
    if (!(width > 0)) return this; // a canvas ignores a width of 0, and draws with the one before
    const { c } = this;
    c.beginPath();
    points.forEach(([x, y], n) => (n ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.lineWidth = width; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = this.tone(color);
    c.stroke();
    return this;
  }
  // A filled shape. "round" makes the corners round, and the shape that much bigger
  shape(points, color, round = 0) {
    const { c } = this;
    c.beginPath();
    points.forEach(([x, y], n) => (n ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    if (round) { c.lineWidth = round * 2; c.lineJoin = 'round'; c.strokeStyle = this.tone(color); c.stroke(); }
    return this.fill(color);
  }
  // Draws something moved, turned and resized
  at(x, y, draw, { turn = 0, size = 1, wide = size, high = size, alpha = 1 } = {}) {
    const { c } = this;
    if (alpha <= 0) return this;
    c.save();
    c.translate(x, y); c.rotate(turn); c.scale(wide, high); c.globalAlpha *= alpha;
    draw(this);
    c.restore();
    return this;
  }
}

export class Scene {
  constructor(c, { tiles, unit }) {
    [this.cols, this.rows] = tiles;
    this.c = c;
    this.unit = unit;
    this.left = (WIDTH - this.cols * unit) / 2;
    this.top = HEIGHT - (this.rows * DEPTH + EARTH) * unit;
    this.things = [];
    this.over = [];
    this.brush = new Brush(c);
  }
  spot([x, y, z = 0]) { return [this.left + x * this.unit, this.top + (y * DEPTH - z) * this.unit]; }

  // One piece of ground up to the edges of the scene, with a strip of earth at the front
  ground() {
    const { brush: b, c, unit, rows } = this, high = rows * DEPTH, wide = WIDTH / unit, count = Math.round(wide * rows * 3);
    c.fillStyle = BACKGROUND;
    c.fillRect(0, 0, WIDTH, HEIGHT);
    c.save();
    c.translate(0, this.top); c.scale(unit, unit);
    b.box(0, 0, wide, high + EARTH, C.earth, 0).box(0, 0, wide, high + 0.05, C.groundDark, 0).box(0, 0, wide, high, C.ground, 0);
    for (let i = 0; i < count; i++) {
      // Spread evenly, and not in rows
      const x = ((i * 0.618 + chance(i) * 0.08) % 1) * wide, y = 0.08 + (i + chance(i + 50)) / count * (high - 0.16);
      b.line([[x, y], [x + 0.05 + chance(i + 90) * 0.05, y]], 0.02, i % 4 ? C.groundLight : C.groundDark);
    }
    c.restore();
  }

  // Something that stands at a place. squash is what land() gives, shadow the size of its shadow, tint a color with how much of it, and
  // outline a color around it
  thing(place, draw, { shadow = 0, squash = 0, front = 0, ...how } = {}) {
    const { alpha = 1 } = how, high = place[2] ?? 0;
    if (alpha > 0) this.things.push({ place, draw, shadow: shadow * clamp(1 - high * 0.18, 0.3), order: place[1] + front, how: { ...how, wide: (how.size ?? 1) * (1 + squash * 0.8), high: (how.size ?? 1) * (1 - squash) } });
  }

  // Draws all things from back to front, with the shadows below them
  finish() {
    const { c, unit, brush: b } = this;
    const each = (place, run) => { c.save(); c.translate(...this.spot(place)); c.scale(unit, unit); run(); c.restore(); };
    for (const s of this.things) if (s.shadow) each([s.place[0], s.place[1]], () => { c.globalAlpha = 0.22 * (s.how.alpha ?? 1); b.oval(0, 0, s.shadow, s.shadow * 0.42, '#000'); });
    for (const s of this.things.sort((p, q) => p.order - q.order)) each(s.place, () => {
      const { outline, tint } = s.how;
      if (outline) {
        b.tint = [outline, 1];
        for (let i = 0; i < 12; i++) b.at(Math.cos(i * 0.5236) * 0.045, Math.sin(i * 0.5236) * 0.045, () => b.at(0, 0, s.draw, s.how));
      }
      b.tint = tint?.[1] ? tint : null;
      b.at(0, 0, s.draw, s.how);
      b.tint = null;
    });
    for (const draw of this.over) { c.save(); draw(b); c.restore(); }
  }

  // Over everything, in the 480 by 256 of the scene. For what is on someone's screen, and for water and fog
  screen(draw) { this.over.push(draw); }
  cover(color, alpha) { if (alpha > 0) this.screen(b => { b.c.globalAlpha = alpha; b.box(0, 0, WIDTH, HEIGHT, color, 0); }); }

  // ---------- Things that many cards need ----------

  boss(place, pose = {}, how = {}) { this.thing(place, b => boss(b, pose), { shadow: 0.32, ...how }); }
  man(place, pose = {}, how = {}) { this.thing(place, b => player(b, typeof pose === 'string' ? { kind: pose } : pose), { shadow: 0.24, ...how }); }
  // Someone who gets hurt at since = 0, or at each of a list of those
  hurt([x, y, z = 0], pose, since, how = {}) {
    const last = Math.min(...[since].flat().filter(v => v >= 0), 99);
    this.man([x + shake(last), y, z], { look: -0.8, ...pose, arms: last < 9 ? 1 - go(last, 0.35, 0.65) : pose.arms ?? 0 }, { squash: land(last), ...how });
    this.crumbs([x, y, z + 0.45], last, [C.red, C.redDark], { seed: x * 7 + y, spread: 0.45 });
  }
  // Someone who gets thrown away at since = 0 and is gone after that
  fling([x, y, z = 0], pose, since, way = 1, how = {}) {
    const p = part(since, 0, 0.6);
    if (p < 1) this.man([x + way * p * 0.7, y, z + p * (1 - p) * 3], { ...pose, arms: since > 0 ? 1 : pose.arms ?? 0 }, { turn: way * p * 1.6, alpha: 1 - part(p, 0.6, 1), ...how });
  }

  // How every scene shows that an ability starts: an orange ring on the ground and sparks
  effect(place, since, color = C.fire) {
    if (since < 0 || since > 0.6) return;
    this.ring(place, 0.25 + go(since, 0, 0.5) * 0.75, color, 1 - part(since, 0.25, 0.6), 0.09);
    this.crumbs([place[0], place[1], 0.5], since, [color, C.fireLight], { spread: 0.9, size: 0.05 });
  }
  // The boss raises the arms, and a player gets a power or a curse at this time
  gives(from, to, t, now = 0.7) {
    this.boss(from, { look: Math.sign(to[0] - from[0]) * 0.8, arms: during(t, now - 0.35, now + 0.3, 0.2) }, { squash: land(t - now + 0.05) * 0.5 });
    this.effect(to, t - now);
  }
  // A ring that lies on the ground
  ring([x, y, z = 0], r, color, alpha = 1, width = 0.05) {
    if (alpha > 0 && r > 0) this.thing([x, y, z], b => { b.c.beginPath(); b.c.ellipse(0, 0, r, r * DEPTH, 0, 0, 7); b.c.lineWidth = width; b.c.strokeStyle = b.tone(color); b.c.stroke(); }, { alpha, front: -9 });
  }
  // A flat spot on the ground, such as a puddle or a pit
  spotOn([x, y, z = 0], r, color, alpha = 1) { if (r > 0) this.thing([x, y, z], b => b.oval(0, 0, r, r * DEPTH, color), { alpha, front: -10 }); }
  // A straight beam between two places, light in the middle
  beam(from, to, width, color, light = C.white, alpha = 1, front = 3) {
    const [x1, y1] = this.spot(from), [x2, y2] = this.spot(to), end = [(x2 - x1) / this.unit, (y2 - y1) / this.unit];
    if (width > 0 && alpha > 0) this.thing(from, b => b.line([[0, 0], end], width, color).line([[0, 0], end], width * 0.45, light), { front, alpha });
  }
  // Lightning between two places. It looks different 14 times a second
  zap(from, to, t, seed = 1, width = 0.1, color = C.purple, light = C.white) {
    const [x1, y1] = this.spot(from), [x2, y2] = this.spot(to), dx = (x2 - x1) / this.unit, dy = (y2 - y1) / this.unit, now = Math.floor(t / 0.07);
    const points = Array.from({ length: 8 }, (_, i) => { const off = i % 7 ? (chance(seed * 90 + now * 13 + i) - 0.5) * 0.35 : 0, long = Math.hypot(dx, dy) || 1; return [dx * i / 7 - dy / long * off, dy * i / 7 + dx / long * off]; });
    this.thing(from, b => b.line(points, width, color).line(points, width * 0.4, light), { front: 3 });
  }
  // A small cloud, for something that appears or disappears
  puff(place, since, color = C.smoke, size = 1) {
    if (since < 0 || since > 0.5) return;
    const p = since / 0.5;
    this.thing(place, b => { for (let i = 0; i < 7; i++) b.circle(Math.cos(i * 0.9) * 0.4 * ease(p), -0.45 + Math.sin(i * 0.9) * 0.45 * ease(p), 0.26 * (1 - p) ** 0.7, i % 2 ? color : blend(color, '#ffffff', 0.3)); }, { size, front: 0.3 });
  }
  // The green crosses of healing, for as long as it lasts
  heal([x, y, z = 0], since, long = 0.6, color = C.heal) {
    for (let i = 0; i < 8 * Math.ceil(long / 0.6); i++) {
      const age = since - i * 0.07;
      if (age > 0 && age < 0.6 && i * 0.07 < long) this.thing([x + (chance(i + 3) - 0.5) * 0.9, y, z + 0.3 + chance(i + 30) * 0.7 + age * 0.7], b => b.box(-0.03, -0.09, 0.06, 0.18, color, 0.01).box(-0.09, -0.03, 0.18, 0.06, color, 0.01), { front: 1, alpha: 1 - part(age, 0.35, 0.6) });
    }
  }
  // Stars that turn above the head of someone stunned. high is where the head is
  stars([x, y, z = 0], t, high = 1.02, alpha = 1) {
    for (let i = 0; i < 4; i++) { const a = t * 5 + i * 1.57; this.thing([x + Math.cos(a) * 0.24, y, z + high - Math.sin(a) * 0.06], b => star(b, 0.075), { front: Math.sin(a) > 0 ? 0.2 : -0.1, alpha }); }
  }
  // Flames on someone who burns
  burn([x, y, z = 0], t, alpha = 1) { for (let i = 0; i < 4; i++) this.thing([x - 0.21 + i * 0.14, y, z + 0.12 + (i % 2) * 0.3], b => flame(b, t + i * 0.3), { front: 0.1, alpha, size: 0.8 }); }
  // A bar above someone, such as rage, health or mana
  bar([x, y, z = 0], full, color, high = 1.55, alpha = 1, wide = 0.9) {
    this.thing([x, y, z + high], b => { b.box(-wide / 2 - 0.03, -0.11, wide + 0.06, 0.17, C.metalDark, 0.05).box(-wide / 2, -0.08, wide, 0.11, C.black, 0.03); if (full > 0.02) b.box(-wide / 2, -0.08, wide * clamp(full), 0.11, color, 0.03); }, { front: 4, alpha });
  }
  // A sign that pops up above someone. draw is one of the signs in things.js
  sign([x, y, z = 0], draw, since, { long = 1, high = 1.75, size = 1, color } = {}) {
    if (since < 0 || since > long) return;
    this.thing([x, y, z + high + go(since, 0, 0.2) * 0.1], b => draw(b, color), { front: 5, size: size * go(since, 0, 0.12, 0.4, 1), squash: land(since - 0.1), alpha: 1 - part(since, long - 0.2, long) });
  }

  // 10 crumbs or drops at the moment something happens
  crumbs(place, since, color, { seed = 1, spread = 0.6, size = 0.035, count = 10 } = {}) {
    if (since < 0 || since > 0.5) return;
    const p = since / 0.5;
    this.thing(place, b => {
      for (let i = 0; i < count; i++) {
        const way = chance(seed + i) * 2 - 1, up = 0.35 + chance(seed + i + 40) * 0.65;
        b.circle(way * spread * p, -(up * spread * 1.6 * p - 1.5 * spread * p * p), size * (1 - p * 0.7), [color].flat()[i % [color].flat().length]);
      }
    }, { front: 0.05 });
  }

  explosion(place, since, size = 1, seed = 1) {
    if (since < 0 || since > 0.5) return;
    const p = since / 0.5, grow = 1 - (1 - p) ** 3;
    this.thing(place, b => {
      const puff = (r, far, color, n) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + chance(seed) * 6; b.circle(Math.cos(a) * far * grow, Math.sin(a) * far * grow * 0.8 - 0.1, r, color); } };
      puff(0.2 * (1 - p) + 0.02, 0.36, C.smoke, 7);
      puff(0.25 * (1 - p) ** 0.8, 0.24, C.fire, 6);
      b.circle(0, -0.1, 0.24 * clamp(1 - p * 1.4), C.fireLight);
    }, { size, front: 0.1 });
    this.crumbs(place, since, [C.fireLight, C.dark], { seed, spread: 0.75 * size });
  }

  // A rocket that flies from one place to another between two times, and explodes there
  rocket(from, to, t, start, end, { size = 1, blast = 1, seed = 1 } = {}) {
    const at = p => from.map((v, n) => mix(v, to[n], p));
    const [x1, y1] = this.spot(from), [x2, y2] = this.spot(to), turn = Math.atan2(y2 - y1, x2 - x1);
    for (let i = 0; i < 40; i++) {
      const made = start + i * 0.035, age = t - made;
      if (made > end || age < 0.03 || age > 0.35) continue;
      this.thing(at(part(made, start, end)), b => b.circle(0, 0, 0.045 + age * 0.14, C.white), { alpha: 0.8 * (1 - age / 0.35) });
    }
    if (t >= start && t < end) this.thing(at(part(t, start, end)), b => rocket(b), { turn, size, front: 0.02 });
    this.explosion(to, t - end, blast, seed);
  }

  // A rocket on a path of your own, between two times. path gives the place for 0 to 1
  flight(path, t, start, end, size = 1) {
    for (let i = 0; i < 40; i++) {
      const made = start + i * 0.035, age = t - made;
      if (made < end && age >= 0.03 && age <= 0.35) this.thing(path(part(made, start, end)), b => b.circle(0, 0, 0.045 + age * 0.14, C.white), { alpha: 0.8 * (1 - age / 0.35) });
    }
    if (t < start || t >= end) return;
    const p = part(t, start, end), [x1, y1] = this.spot(path(p)), [x2, y2] = this.spot(path(p + 0.01));
    this.thing(path(p), b => rocket(b), { turn: Math.atan2(y2 - y1, x2 - x1), size, front: 0.02 });
  }
}

export function star(b, r = 0.1, color = C.fireLight) {
  b.shape(Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? r * 0.45 : r; return [Math.cos(a) * d, Math.sin(a) * d]; }), color, r * 0.12);
}
export function flame(b, t = 0) {
  const h = 0.3 + wave(t, 0.23, 0.06), x = wave(t, 0.31, 0.03);
  b.shape([[-0.08, 0], [-0.09, -0.12], [x, -h], [0.09, -0.12], [0.08, 0]], C.fire, 0.03);
  b.shape([[-0.04, 0], [-0.04, -0.08], [x * 0.6, -h * 0.55], [0.04, -0.08], [0.04, 0]], C.fireLight, 0.02);
}

// ---------- People and things from TF2. All face the front, with their foot at 0, 0 ----------

export function rocket(b) {
  b.shape([[-0.2, -0.1], [-0.1, 0], [-0.2, 0.1]], C.redDark, 0.015);
  b.box(-0.19, -0.05, 0.3, 0.1, C.metalDark, 0.02).box(-0.19, -0.05, 0.3, 0.045, C.metal, 0.02);
  b.shape([[0.11, -0.05], [0.21, 0], [0.11, 0.05]], C.red, 0.012);
  b.shape([[-0.2, -0.03], [-0.32, 0], [-0.2, 0.03]], C.fireLight, 0.015);
}

const arm = (b, side, from, to, width, sleeve, hand) => {
  const x = v => v * side, mid = [x((from[0] + to[0]) / 2 + 0.03), (from[1] + to[1]) / 2];
  b.line([[x(from[0]), from[1]], mid, [x(to[0]), to[1]]], width, sleeve);
  b.circle(x(to[0]), to[1], width * 0.62, hand);
};
// Draws both arms and the weapon. The weapon is always on the side where the face points. A weapon with "grip" is held in front of
// the body with two hands: "at" is its place on a player, and "hands" are the places of the hands on it. Any other is in one hand
function armed(b, { hold, big, dye, aim, look, left, right, reach, reachLeft = 0 }, { hand, shoulder, width, sleeve, glove, size }) {
  const d = look < 0 ? -1 : 1, side = hold ? d : 1, { grip, rest = 0 } = hold ?? {}, turn = aim ?? rest;
  const weapon = (x, y, turn) => b.at(x * d, y, c => { const old = c.tint; c.tint = dye ?? old; hold(c); c.tint = old; }, { turn: turn * d, wide: big * d, high: big });
  if (!grip) {
    const at = hand(right, reach);
    arm(b, -side, shoulder, hand(left, reachLeft), width, sleeve, glove);
    if (hold) weapon(...at, turn);
    arm(b, side, shoulder, at, width, sleeve, glove);
    return;
  }
  // Raising the arms lifts the weapon, and reach pushes it forward
  const x = (grip.at[0] + reach * 0.06) * size, y = (grip.at[1] - right * 0.3) * size, a = turn - right * 0.5;
  const on = ([hx, hy]) => [x + (hx * Math.cos(a) - hy * Math.sin(a)) * big, y + (hx * Math.sin(a) + hy * Math.cos(a)) * big];
  const [back, front] = grip.hands.map(on), across = (from, to) => { b.line([[from * d, shoulder[1]], [(from + to[0]) / 2 * d, Math.max(shoulder[1], to[1]) + 0.05 * size], [to[0] * d, to[1]]], width, sleeve); };
  across(-shoulder[0], back);
  weapon(x, y, a);
  if (left > 0.05 && left > right) arm(b, d, shoulder, hand(left, 0), width, sleeve, glove);
  else { across(shoulder[0], front); b.circle(front[0] * d, front[1], width * 0.62, glove); }
  b.circle(back[0] * d, back[1], width * 0.62, glove);
}

// A player. kind is one of the nine classes. arms goes from 0, down, to 1, up, and left and right are one arm each. reach
// puts the right arm forward, 0 to 1. look is where the face points, -1 to 1. step from -1 to 1 lifts one of the feet. hold is a weapon of things.js.
// It is on the side where the face points, and right and reach move the arm that has it. aim turns it, below 0 is up, big is its size and dye its tint
export function player(b, { kind = 'soldier', team = 'red', arms = 0, left = arms, right = arms, look = 0, step = 0, reach = 0, hold, big: size = 1, dye, aim } = {}) {
  const shirt = kind === 'medic' ? '#e4dbcd' : kind === 'spy' ? blend(C[team], '#3a2d35', 0.35) : C[team], dark = kind === 'medic' ? '#c4b8a6' : C[`${team}Dark`];
  const skin = kind === 'demoman' ? '#7a5038' : C.skin, big = kind === 'heavy' ? 1.2 : 1, glove = { pyro: C.dark, engineer: C.leatherLight, medic: C[team], spy: C.dark }[kind] ?? skin;
  const x = look * 0.05, pants = { pyro: shirt, engineer: C.leatherLight, scout: C.khaki, spy: dark, sniper: C.leather }[kind] ?? C.dark;
  for (const s of [-1, 1]) {
    const lift = Math.max(0, step * s) * 0.09;
    b.line([[s * 0.09, -0.24], [s * 0.1, -0.08 - lift]], 0.14 * big, pants);
    b.box(s * 0.1 - 0.085 + x * 0.4, -0.075 - lift, 0.17, 0.08, '#2a2422', 0.035);
  }
  b.box(-0.19 * big, -0.6, 0.38 * big, 0.4, dark, 0.09);
  b.box(-0.19 * big, -0.6, 0.38 * big, 0.31, shirt, 0.09);
  if (kind === 'engineer') b.box(-0.13, -0.47, 0.26, 0.26, C.leatherLight, 0.03).line([[-0.11, -0.45], [-0.12, -0.57]], 0.045, C.leatherLight).line([[0.11, -0.45], [0.12, -0.57]], 0.045, C.leatherLight);
  if (kind === 'heavy') b.line([[-0.19, -0.53], [0.17, -0.28]], 0.07, C.leather);
  if (kind === 'soldier') b.line([[0.14, -0.55], [-0.15, -0.3]], 0.05, C.leather);
  if (kind === 'demoman') b.box(-0.13, -0.55, 0.26, 0.24, C.dark, 0.04);
  if (kind === 'sniper') b.line([[-0.13, -0.53], [-0.13, -0.32]], 0.09, C.leather).line([[0.13, -0.53], [0.13, -0.32]], 0.09, C.leather);
  if (kind === 'spy') b.shape([[-0.06, -0.6], [0.06, -0.6], [0, -0.44]], C.white).line([[0, -0.56], [0, -0.46]], 0.035, C.black);
  if (kind === 'medic') b.line([[0, -0.56], [0, -0.32]], 0.025, dark).line([[-0.03, -0.58], [0.03, -0.58]], 0.05, C[team]);
  b.box(-0.19 * big, -0.28, 0.38 * big, 0.055, '#3a2d25', 0.02);
  armed(b, { hold, big: size, dye, aim, look, left, right, reach }, {
    hand: (up, out) => [mix(mix(0.27, 0.33, up), 0.5, out) * big, mix(mix(-0.27, -0.88, up), -0.5, out)],
    shoulder: [0.2 * big, -0.53], width: 0.11 * big, sleeve: shirt, glove, size: 1,
  });
  if (kind === 'pyro') {
    b.circle(x, -0.75, 0.17, C.dark).circle(x * 2 - 0.075, -0.77, 0.05, C.metalLight).circle(x * 2 + 0.075, -0.77, 0.05, C.metalLight);
    b.circle(x * 2, -0.66, 0.06, C.metalDark);
    return;
  }
  if (kind === 'spy') {
    b.circle(x, -0.75, 0.165, dark).box(x * 1.6 - 0.11, -0.79, 0.22, 0.08, skin, 0.03).circle(x * 2 - 0.05, -0.75, 0.02, '#2a2422').circle(x * 2 + 0.05, -0.75, 0.02, '#2a2422').box(x * 1.6 - 0.06, -0.67, 0.12, 0.04, skin, 0.02);
    return;
  }
  b.circle(x, -0.75, 0.165, skin);
  b.circle(x * 2 - 0.06, -0.74, 0.021, '#2a2422').circle(x * 2 + 0.06, -0.74, 0.021, '#2a2422');
  if (kind === 'soldier') { b.c.beginPath(); b.c.arc(x, -0.79, 0.2, Math.PI, 0); b.fill('#6c6a55').box(x - 0.215, -0.82, 0.43, 0.055, '#54523f', 0.025); }
  if (kind === 'engineer') { b.c.beginPath(); b.c.arc(x, -0.8, 0.18, Math.PI, 0); b.fill('#e0a93a').box(x - 0.2, -0.82, 0.4, 0.045, '#b98525', 0.02); b.circle(x * 2 - 0.065, -0.745, 0.05, C.dark).circle(x * 2 + 0.065, -0.745, 0.05, C.dark); }
  if (kind === 'scout') { b.c.beginPath(); b.c.arc(x, -0.8, 0.17, Math.PI, 0); b.fill(C.dark).box(x - 0.17 + look * 0.05, -0.83, 0.34, 0.045, '#1b1d20', 0.02).circle(x - 0.17, -0.75, 0.05, C.metalDark); }
  const cap = (r, color) => { b.c.beginPath(); b.c.arc(x, -0.79, r, Math.PI, 0); b.fill(color); };
  if (kind === 'demoman') { cap(0.18, C.black); b.line([[x - 0.15, -0.83], [x * 2 + 0.06, -0.74]], 0.025, C.black).circle(x * 2 + 0.06, -0.74, 0.045, C.black); }
  if (kind === 'medic') { cap(0.17, '#4a3527'); b.line([[x * 2 - 0.1, -0.74], [x * 2 + 0.1, -0.74]], 0.02, C.metalDark).circle(x * 2 - 0.06, -0.74, 0.045, C.metalLight).circle(x * 2 + 0.06, -0.74, 0.045, C.metalLight); }
  if (kind === 'sniper') { cap(0.16, C.leatherLight); b.oval(x, -0.82, 0.27, 0.045, C.leather).box(x * 2 - 0.11, -0.78, 0.22, 0.06, C.gold, 0.025); }
  if (kind === 'heavy') b.line([[x - 0.09, -0.65], [x + 0.09, -0.65]], 0.05, '#b98a68');
}

// Saxton Hale stands for every boss. arms goes from 0, down, to 1, up. crouch goes from 0 to 1
export function boss(b, { arms = 0, left = arms, right = arms, crouch = 0, look = 0, step = 0, reach = 0, reachLeft = 0, hold, big = 1.35, dye, aim } = {}) {
  const d = crouch * 0.2, x = look * 0.06;
  for (const s of [-1, 1]) {
    const lift = Math.max(0, step * s) * 0.12;
    b.line([[s * 0.13, -0.4 + d], [s * (0.15 + crouch * 0.1), -0.25 + d * 0.5 - lift], [s * 0.16, -0.1 - lift]], 0.16, C.tanDark);
    b.box(s * 0.16 - 0.11 + x * 0.4, -0.18 - lift, 0.2, 0.18, C.leather, 0.05).box(s * 0.16 - 0.11 + x * 0.4, -0.05 - lift, 0.22, 0.05, '#3a2719', 0.02);
    b.line([[s * 0.12, -0.45 + d], [s * (0.14 + crouch * 0.06), -0.34 + d * 0.8]], 0.2, C.khaki);
  }
  b.shape([[-0.27, -0.86 + d], [0.27, -0.86 + d], [0.15, -0.5 + d], [-0.15, -0.5 + d]], C.tanDark, 0.07);
  b.shape([[-0.27, -0.87 + d], [0.27, -0.87 + d], [0.18, -0.62 + d], [-0.18, -0.62 + d]], C.tan, 0.06);
  b.shape([[-0.13, -0.84 + d], [0.13, -0.84 + d], [0.07, -0.72 + d], [-0.07, -0.72 + d]], C.hair, 0.025); // chest hair
  b.box(-0.2, -0.5 + d, 0.4, 0.075, '#3a2719', 0.02).box(-0.05, -0.51 + d, 0.1, 0.095, C.fireLight, 0.02);
  armed(b, { hold, big, dye, aim, look, left, right, reach, reachLeft }, {
    hand: (up, out) => [mix(mix(0.42, 0.44, up), 0.86, out), mix(mix(-0.46, -1.24, up), -0.8, out) + d],
    shoulder: [0.32, -0.84 + d], width: 0.17, sleeve: C.tan, glove: C.tanDark, size: 1.5,
  });
  b.circle(x, -1.05 + d, 0.17, C.tan);
  b.box(x - 0.18, -1.12 + d, 0.05, 0.13, C.hair, 0.02).box(x + 0.13, -1.12 + d, 0.05, 0.13, C.hair, 0.02);
  b.circle(x * 2 - 0.06, -1.07 + d, 0.021, '#2a2422').circle(x * 2 + 0.06, -1.07 + d, 0.021, '#2a2422');
  b.line([[x * 1.4 - 0.09, -0.965 + d], [x * 1.4, -0.995 + d], [x * 1.4 + 0.09, -0.965 + d]], 0.055, C.hair); // moustache
  b.shape([[x - 0.13, -1.17 + d], [x - 0.1, -1.33 + d], [x + 0.1, -1.33 + d], [x + 0.13, -1.17 + d]], C.leatherLight, 0.03);
  b.oval(x, -1.16 + d, 0.3, 0.055, C.leather);
  b.box(x - 0.15, -1.215 + d, 0.3, 0.045, '#3a2719', 0.01);
}

// A level 3 Sentry gun. aim is where it points, in radians: 0 is right and a quarter turn is the front
export function sentry(b, { team = 'red', aim = 0, kick = 0 } = {}) {
  const shirt = C[team], dark = C[`${team}Dark`], cx = Math.cos(aim), cy = Math.sin(aim) * DEPTH, side = [-Math.sin(aim), Math.cos(aim) * DEPTH];
  for (const [x, y] of [[-0.27, -0.03], [0.27, -0.03], [-0.13, 0.06], [0.13, 0.06]]) b.line([[0, -0.3], [x, y]], 0.065, y > 0 ? C.metal : C.metalDark);
  b.box(-0.1, -0.42, 0.2, 0.2, C.metalDark, 0.03);
  const top = -0.55, out = (far, across, up = 0) => [cx * (far - kick * 0.06) + side[0] * across, top - up + cy * (far - kick * 0.06) + side[1] * across];
  const guns = () => [-1, 1].sort((p, q) => (p - q) * side[1]).forEach(s => { b.line([out(0.05, s * 0.19), out(0.34, s * 0.19)], 0.15, C.metalDark).line([out(0.05, s * 0.19, 0.02), out(0.32, s * 0.19, 0.025)], 0.075, C.metalLight); });
  const pod = () => { b.line([out(-0.08, 0, 0.25), out(0.17, 0, 0.25)], 0.19, dark).line([out(-0.08, 0, 0.28), out(0.15, 0, 0.28)], 0.12, shirt); if (cy > -0.2) for (const s of [-1, 1]) b.circle(...out(0.24, s * 0.05, 0.25), 0.032, C.dark); };
  if (cy < 0) { guns(); pod(); }
  b.box(-0.17, -0.7, 0.34, 0.3, dark, 0.06).box(-0.17, -0.7, 0.34, 0.2, shirt, 0.06);
  if (cy >= 0) { guns(); pod(); }
}

// ---------- Playing ----------

// Draws one moment. The people and things of a story fade in and out on the ground, and a loop has no seam
export function drawDemo(c, demo, t) {
  t %= demo.seconds;
  // A human-made one that draws everything by itself, on an empty canvas of 480 by 256
  if (demo.paint) { c.clearRect(0, 0, WIDTH, HEIGHT); c.save(); demo.paint(c, t); c.restore(); return; }
  const s = new Scene(c, { tiles: [5, 3], unit: 78, ...demo });
  s.ground();
  demo.draw(s, t);
  s.finish();
  const cover = demo.loop ? 0 : 1 - Math.min(part(t, 0, 0.2), 1 - part(t, demo.seconds - 0.3, demo.seconds));
  if (cover) { c.save(); c.globalAlpha = cover; s.ground(); c.restore(); }
}

// Plays an animation for as long as the canvas is in the page. A click pauses it, and another one goes on. It also plays for people whose
// system asks for less movement: Windows can have that on without its owner knowing, and a still picture looks broken then
export function play(canvas, demo) {
  const c = canvas.getContext('2d');
  let start = performance.now(), shown = false, paused = null;
  canvas.addEventListener('click', () => { const now = performance.now(); if (paused == null) paused = now; else { start += now - paused; paused = null; } });
  const frame = now => {
    if (canvas.isConnected) shown = true;
    else if (shown) return;
    const scale = Math.min(devicePixelRatio || 1, 2) * (canvas.clientWidth || WIDTH) / WIDTH, w = Math.round(WIDTH * scale), h = Math.round(HEIGHT * scale);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    c.setTransform(scale, 0, 0, scale, 0, 0);
    drawDemo(c, demo, Math.max(0, (paused ?? now) - start) / 1000);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
