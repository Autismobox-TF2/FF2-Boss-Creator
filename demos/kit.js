// Draws the small animations of the cards. demos/README.md says how they should look and move.
//
// A place is [x, y, z] in tiles: x to the right, y to the front and z up. Shapes of a thing are in tiles too, with its foot at 0, 0
// and up as negative y. Everything follows from the time, so the same moment always looks the same.

export const WIDTH = 480, HEIGHT = 256, BACKGROUND = '#212326';
const DEPTH = 0.62, EARTH = 0.2; // how high a tile of ground and the strip of earth at the front are

export const COLORS = {
  ground: '#b58a5e', groundLight: '#c79d70', groundDark: '#97693f', earth: '#74502f',
  red: '#b8383b', redDark: '#8c282b', blu: '#5885a2', bluDark: '#3f6480',
  skin: '#e0ac84', skinDark: '#c48f68', tan: '#c98d5f', tanDark: '#a86f45',
  hair: '#5a3620', leather: '#6b4527', leatherLight: '#8a5c36', khaki: '#b7a074', khakiDark: '#94805a',
  metal: '#8b9196', metalLight: '#b9bfc3', metalDark: '#5a6066', dark: '#34373b',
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

// ---------- Shapes ----------

class Brush {
  constructor(c) { this.c = c; }
  fill(color) { this.c.fillStyle = color; this.c.fill(); return this; }
  circle(x, y, r, color) { return this.oval(x, y, r, r, color); }
  oval(x, y, rx, ry, color, turn = 0) { this.c.beginPath(); this.c.ellipse(x, y, Math.max(rx, 0), Math.max(ry, 0), turn, 0, 7); return this.fill(color); }
  box(x, y, w, h, color, r = 0.04) { this.c.beginPath(); this.c.roundRect(x, y, w, h, r); return this.fill(color); }
  // A line with round ends through all points
  line(points, width, color) {
    const { c } = this;
    c.beginPath();
    points.forEach(([x, y], n) => (n ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.lineWidth = width; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = color;
    c.stroke();
    return this;
  }
  // A filled shape. "round" makes the corners round, and the shape that much bigger
  shape(points, color, round = 0) {
    const { c } = this;
    c.beginPath();
    points.forEach(([x, y], n) => (n ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    if (round) { c.lineWidth = round * 2; c.lineJoin = 'round'; c.strokeStyle = color; c.stroke(); }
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
  constructor(c, { tiles, unit, low = 14 }) {
    [this.cols, this.rows] = tiles;
    this.c = c;
    this.unit = unit;
    this.left = (WIDTH - this.cols * unit) / 2;
    this.top = HEIGHT - low - (this.rows * DEPTH + EARTH) * unit;
    this.things = [];
    this.brush = new Brush(c);
  }
  spot([x, y, z = 0]) { return [this.left + x * this.unit, this.top + (y * DEPTH - z) * this.unit]; }

  // One piece of ground, with a strip of earth at the front
  ground() {
    const { brush: b, c, unit, cols, rows } = this, high = rows * DEPTH;
    c.save();
    c.translate(this.left, this.top); c.scale(unit, unit);
    b.box(0, high - 0.2, cols, 0.2 + EARTH, C.earth, 0.06);
    b.box(0, 0, cols, high + 0.05, C.groundDark, 0.06);
    b.box(0, 0, cols, high, C.ground, 0.06);
    for (let i = 0; i < cols * rows * 3; i++) {
      // Spread evenly, and not in rows
      const x = 0.1 + ((i * 0.618 + chance(i) * 0.08) % 1) * (cols - 0.3), y = 0.08 + (i + chance(i + 50)) / (cols * rows * 3) * (high - 0.16);
      b.line([[x, y], [x + 0.05 + chance(i + 90) * 0.05, y]], 0.02, i % 4 ? C.groundLight : C.groundDark);
    }
    c.restore();
  }

  // Something that stands at a place. squash is what land() gives, shadow the size of its shadow
  thing(place, draw, { shadow = 0, squash = 0, front = 0, ...how } = {}) {
    const { alpha = 1 } = how, high = place[2] ?? 0;
    if (alpha > 0) this.things.push({ place, draw, shadow: shadow * clamp(1 - high * 0.18, 0.3), order: place[1] + front, how: { ...how, wide: (how.size ?? 1) * (1 + squash * 0.8), high: (how.size ?? 1) * (1 - squash) } });
  }

  // Draws all things from back to front, with the shadows below them
  finish() {
    const { c, unit, brush: b } = this;
    const each = (place, run) => { c.save(); c.translate(...this.spot(place)); c.scale(unit, unit); run(); c.restore(); };
    for (const s of this.things) if (s.shadow) each([s.place[0], s.place[1]], () => { c.globalAlpha = 0.22 * (s.how.alpha ?? 1); b.oval(0, 0, s.shadow, s.shadow * 0.42, '#000'); });
    for (const s of this.things.sort((p, q) => p.order - q.order)) each(s.place, () => b.at(0, 0, s.draw, s.how));
  }

  // ---------- Things that many cards need ----------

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

// A player. kind is soldier, scout, heavy, engineer or pyro. arms goes from 0, down, to 1, up. look is where the face points, -1 to 1
export function player(b, { kind = 'soldier', team = 'red', arms = 0, look = 0, step = 0 } = {}) {
  const shirt = C[team], dark = C[`${team}Dark`], big = kind === 'heavy' ? 1.2 : 1, glove = { pyro: C.dark, engineer: C.leatherLight }[kind] ?? C.skin;
  const x = look * 0.05, pants = { pyro: shirt, engineer: C.leatherLight, scout: C.khaki }[kind] ?? C.dark;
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
  b.box(-0.19 * big, -0.28, 0.38 * big, 0.055, '#3a2d25', 0.02);
  for (const s of [-1, 1]) arm(b, s, [0.2 * big, -0.53], [mix(0.27, 0.33, arms) * big, mix(-0.27, -0.88, arms)], 0.11 * big, shirt, glove);
  if (kind === 'pyro') {
    b.circle(x, -0.75, 0.17, C.dark).circle(x * 2 - 0.075, -0.77, 0.05, C.metalLight).circle(x * 2 + 0.075, -0.77, 0.05, C.metalLight);
    b.circle(x * 2, -0.66, 0.06, C.metalDark);
    return;
  }
  b.circle(x, -0.75, 0.165, C.skin);
  b.circle(x * 2 - 0.06, -0.74, 0.021, '#2a2422').circle(x * 2 + 0.06, -0.74, 0.021, '#2a2422');
  if (kind === 'soldier') { b.c.beginPath(); b.c.arc(x, -0.79, 0.2, Math.PI, 0); b.fill('#6c6a55').box(x - 0.215, -0.82, 0.43, 0.055, '#54523f', 0.025); }
  if (kind === 'engineer') { b.c.beginPath(); b.c.arc(x, -0.8, 0.18, Math.PI, 0); b.fill('#e0a93a').box(x - 0.2, -0.82, 0.4, 0.045, '#b98525', 0.02); b.circle(x * 2 - 0.065, -0.745, 0.05, C.dark).circle(x * 2 + 0.065, -0.745, 0.05, C.dark); }
  if (kind === 'scout') { b.c.beginPath(); b.c.arc(x, -0.8, 0.17, Math.PI, 0); b.fill(C.dark).box(x - 0.17 + look * 0.05, -0.83, 0.34, 0.045, '#1b1d20', 0.02).circle(x - 0.17, -0.75, 0.05, C.metalDark); }
  if (kind === 'heavy') b.line([[x - 0.09, -0.65], [x + 0.09, -0.65]], 0.05, '#b98a68');
}

// Saxton Hale stands for every boss. arms goes from 0, down, to 1, up. crouch goes from 0 to 1
export function boss(b, { arms = 0, left = arms, right = arms, crouch = 0, look = 0 } = {}) {
  const d = crouch * 0.2, x = look * 0.06;
  for (const s of [-1, 1]) {
    b.line([[s * 0.13, -0.4 + d], [s * (0.15 + crouch * 0.1), -0.25 + d * 0.5], [s * 0.16, -0.1]], 0.16, C.tanDark);
    b.box(s * 0.16 - 0.11 + x * 0.4, -0.18, 0.2, 0.18, C.leather, 0.05).box(s * 0.16 - 0.11 + x * 0.4, -0.05, 0.22, 0.05, '#3a2719', 0.02);
    b.line([[s * 0.12, -0.45 + d], [s * (0.14 + crouch * 0.06), -0.34 + d * 0.8]], 0.2, C.khaki);
  }
  b.shape([[-0.27, -0.86 + d], [0.27, -0.86 + d], [0.15, -0.5 + d], [-0.15, -0.5 + d]], C.tanDark, 0.07);
  b.shape([[-0.27, -0.87 + d], [0.27, -0.87 + d], [0.18, -0.62 + d], [-0.18, -0.62 + d]], C.tan, 0.06);
  b.shape([[-0.13, -0.84 + d], [0.13, -0.84 + d], [0.07, -0.72 + d], [-0.07, -0.72 + d]], C.hair, 0.025); // chest hair
  b.box(-0.2, -0.5 + d, 0.4, 0.075, '#3a2719', 0.02).box(-0.05, -0.51 + d, 0.1, 0.095, C.fireLight, 0.02);
  for (const [s, up] of [[-1, left], [1, right]]) arm(b, s, [0.32, -0.84 + d], [mix(0.42, 0.44, up), mix(-0.46, -1.24, up) + d], 0.17, C.tan, C.tanDark);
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

export function medkit(b) {
  b.box(-0.22, -0.32, 0.44, 0.32, '#c9c3b8', 0.05).box(-0.22, -0.32, 0.44, 0.24, C.white, 0.05);
  b.line([[-0.08, -0.36], [0.08, -0.36]], 0.05, C.metalDark);
  b.box(-0.035, -0.28, 0.07, 0.2, C.red, 0.01).box(-0.1, -0.215, 0.2, 0.07, C.red, 0.01);
}

export function bomb(b) {
  b.line([[0.07, -0.38], [0.12, -0.47], [0.2, -0.48]], 0.035, C.khaki);
  b.circle(0, -0.2, 0.2, '#25282c').circle(-0.03, -0.23, 0.15, '#3b3f45').circle(-0.09, -0.29, 0.035, C.metalLight);
  b.box(0.01, -0.43, 0.11, 0.08, C.metalDark, 0.02);
}

// A die with this number on top. "turn" is how far it rolls, in quarter turns, and a whole number lies flat
export function die(b, number, turn = 0) {
  const spots = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  const r = 0.26, a = turn * Math.PI / 2, lift = r * (Math.abs(Math.sin(a)) + Math.abs(Math.cos(a)));
  b.at(0, -lift, () => {
    b.box(-r, -r, r * 2, r * 2, '#cfc7b8', 0.08).box(-r, -r, r * 2, r * 1.85, C.white, 0.08);
    for (const [x, y] of spots[number]) b.circle(x * 0.13, y * 0.13 - 0.01, 0.05, C.red);
  }, { turn: a });
}

// ---------- Playing ----------

// Draws one moment. A story fades in and out, and a loop has no seam
export function drawDemo(c, demo, t) {
  t %= demo.seconds;
  c.fillStyle = BACKGROUND;
  c.fillRect(0, 0, WIDTH, HEIGHT);
  const s = new Scene(c, demo);
  s.ground();
  demo.draw(s, t);
  s.finish();
  const cover = demo.loop ? 0 : 1 - Math.min(part(t, 0, 0.2), 1 - part(t, demo.seconds - 0.3, demo.seconds));
  if (cover) { c.save(); c.globalAlpha = cover; c.fillStyle = BACKGROUND; c.fillRect(0, 0, WIDTH, HEIGHT); c.restore(); }
}

// Plays an animation for as long as the canvas is in the page. People who turned movement off see one moment of it, and a click
// plays it. "always" plays it for them too
export function play(canvas, demo, { always = false } = {}) {
  const c = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)');
  let start = performance.now(), shown = false, asked = always;
  canvas.addEventListener('click', () => { if (still.matches && !always) { asked = !asked; start = performance.now(); } });
  const frame = now => {
    if (canvas.isConnected) shown = true;
    else if (shown) return;
    const scale = Math.min(devicePixelRatio || 1, 2) * (canvas.clientWidth || WIDTH) / WIDTH, w = Math.round(WIDTH * scale), h = Math.round(HEIGHT * scale);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    c.setTransform(scale, 0, 0, scale, 0, 0);
    drawDemo(c, demo, still.matches && !asked ? demo.still : Math.max(0, now - start) / 1000);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
