// Things from TF2 and signs, for the animations of the cards. A thing has its foot at 0, 0. A weapon has the hand at 0, 0 and points
// to the right. A sign has its middle at 0, 0.
import { COLORS as C, DEPTH, blend, star, clamp, land, shake } from './kit.js';

// ---------- Buildings and props ----------

export function dispenser(b, { team = 'red' } = {}) {
  b.box(-0.27, -0.08, 0.54, 0.08, C.metalDark, 0.02);
  b.box(-0.25, -0.78, 0.5, 0.72, C[`${team}Dark`], 0.05).box(-0.25, -0.78, 0.5, 0.6, C[team], 0.05);
  b.box(-0.17, -0.72, 0.34, 0.2, C.black, 0.03).box(-0.14, -0.62, 0.2, 0.05, C.fireLight, 0.01);
  b.box(-0.17, -0.45, 0.15, 0.26, C.metal, 0.02).box(0.02, -0.45, 0.15, 0.26, C.metal, 0.02);
  b.box(-0.12, -0.4, 0.05, 0.16, C.red, 0.01).box(-0.15, -0.345, 0.11, 0.05, C.red, 0.01).box(0.06, -0.4, 0.07, 0.16, C.gold, 0.02);
}
export function teleporter(b, { team = 'red', t = 0 } = {}) {
  b.oval(0, -0.03, 0.42, 0.24, C.metalDark).oval(0, -0.07, 0.42, 0.24, C.metal).oval(0, -0.08, 0.27, 0.15, C[team]);
  const x = Math.cos(t * 14) * 0.36;
  b.line([[-x, -0.16 - Math.sin(t * 14) * 0.18], [x, -0.16 + Math.sin(t * 14) * 0.18]], 0.05, C.metalLight);
}
export function ice(b) {
  b.c.save(); b.c.globalAlpha *= 0.55;
  b.box(-0.36, -1.02, 0.72, 1.06, C.iceDark, 0.07).box(-0.36, -1.02, 0.72, 0.98, C.ice, 0.07);
  b.c.restore();
  b.line([[-0.25, -0.88], [-0.25, -0.6]], 0.04, C.white).line([[-0.16, -0.9], [-0.16, -0.78]], 0.03, C.white);
}
export function ammo(b) {
  b.box(-0.22, -0.3, 0.44, 0.3, '#5d5a48', 0.04).box(-0.22, -0.3, 0.44, 0.22, '#7d7860', 0.04);
  for (const x of [-0.11, 0, 0.11]) b.line([[x, -0.2], [x, -0.34]], 0.06, C.gold).circle(x, -0.37, 0.03, C.leatherLight);
}
export function rock(b, size = 0.16) { b.shape([[-1, 0.1], [-0.6, -0.8], [0.4, -0.9], [1, -0.1], [0.6, 0.7], [-0.5, 0.8]].map(([x, y]) => [x * size, y * size]), '#7b756c', 0.02).shape([[-0.6, -0.1], [-0.4, -0.6], [0.3, -0.7], [0.5, -0.2]].map(([x, y]) => [x * size, y * size]), '#9c968c', 0.02); }
export function saw(b, t = 0) {
  b.at(0, -0.42, () => {
    b.shape(Array.from({ length: 24 }, (_, i) => { const r = i % 2 ? 0.34 : 0.43, a = i * Math.PI / 12; return [Math.cos(a) * r, Math.sin(a) * r]; }), C.metal);
    b.circle(0, 0, 0.27, C.metalLight).circle(0, 0, 0.09, C.metalDark).line([[0.13, 0], [0.21, 0]], 0.04, C.metalDark).line([[-0.13, 0], [-0.21, 0]], 0.04, C.metalDark);
  }, { turn: t * 9 });
}
export function gift(b) {
  b.box(-0.2, -0.36, 0.4, 0.36, '#5e3a86', 0.04).box(-0.2, -0.36, 0.4, 0.28, C.purple, 0.04).box(-0.04, -0.36, 0.08, 0.36, C.fire, 0).box(-0.22, -0.4, 0.44, 0.1, '#7a48ab', 0.03);
  b.oval(-0.08, -0.44, 0.08, 0.045, C.fire, 0.4).oval(0.08, -0.44, 0.08, 0.045, C.fire, -0.4);
}
// What a player leaves who can be revived
export function marker(b, { team = 'red' } = {}) {
  b.box(-0.22, -0.55, 0.44, 0.55, '#77736c', 0.2).box(-0.22, -0.3, 0.44, 0.3, '#77736c', 0.03).box(-0.17, -0.5, 0.34, 0.45, '#97928a', 0.15);
  b.box(-0.04, -0.42, 0.08, 0.26, C[team], 0.01).box(-0.13, -0.33, 0.26, 0.08, C[team], 0.01);
}
export function egg(b, color = C.fireLight) { b.oval(0, -0.15, 0.12, 0.16, color).line([[-0.09, -0.17], [-0.03, -0.12], [0.03, -0.17], [0.09, -0.12]], 0.035, C.purple); }
export function point(b, team) { const top = C[team] ?? C.white; b.oval(0, 0.03, 0.75, 0.42, C.metalDark).oval(0, -0.05, 0.75, 0.42, C.metal).oval(0, -0.06, 0.52, 0.29, top).oval(0, -0.06, 0.3, 0.17, C.metalLight); }
// A wall of planks with this width and height
export function wall(b, wide, high) {
  b.box(-wide / 2, -high, wide, high, '#8d4a32', 0.03);
  for (let i = 1; i < wide / 0.25; i++) b.line([[-wide / 2 + i * 0.25, -high + 0.06], [-wide / 2 + i * 0.25, -0.05]], 0.02, '#743a26');
  b.box(-wide / 2 - 0.04, -high - 0.05, wide + 0.08, 0.1, C.metal, 0.03);
}
export function crate(b, color = C.leatherLight) { b.box(-0.3, -0.58, 0.6, 0.58, blend(color, '#000000', 0.25), 0.03).box(-0.3, -0.58, 0.6, 0.48, color, 0.03).line([[-0.24, -0.52], [0.24, -0.16]], 0.05, blend(color, '#000000', 0.2)); }
export function locker(b) { b.box(-0.32, -1, 0.64, 1, C.metalDark, 0.04).box(-0.32, -1, 0.64, 0.9, C.metal, 0.04).line([[0, -0.94], [0, -0.16]], 0.02, C.metalDark).box(-0.13, -0.72, 0.26, 0.26, C.red, 0.02).box(-0.03, -0.68, 0.06, 0.18, C.white, 0).box(-0.09, -0.62, 0.18, 0.06, C.white, 0); }
// A machine that pounds the ground. up is how high the weight is, 0 to 1
export function pounder(b, up = 0) {
  b.line([[-0.24, 0], [-0.24, -1]], 0.07, C.metalDark).line([[0.24, 0], [0.24, -1]], 0.07, C.metalDark).box(-0.32, -1.08, 0.64, 0.14, C.metal, 0.03);
  b.line([[0, -1], [0, -0.35 - up * 0.45]], 0.08, C.metalLight).box(-0.19, -0.35 - up * 0.45, 0.38, 0.3, C.gold, 0.04).box(-0.19, -0.12 - up * 0.45, 0.38, 0.07, C.black, 0.02);
}
// The bomb with legs of Mann vs. Machine
export function buster(b, { step = 0 } = {}) {
  for (const s of [-1, 1]) b.line([[s * 0.12, -0.35], [s * 0.18, -0.06 - Math.max(0, step * s) * 0.1]], 0.09, C.metalDark).box(s * 0.18 - 0.09, -0.06 - Math.max(0, step * s) * 0.1, 0.18, 0.07, C.metal, 0.02);
  b.circle(0, -0.62, 0.36, C.black).circle(-0.04, -0.66, 0.29, C.dark).circle(-0.17, -0.8, 0.06, C.metalLight).box(-0.09, -1.05, 0.18, 0.1, C.metalDark, 0.02).circle(0.1, -0.62, 0.08, C.fireLight).circle(-0.12, -0.62, 0.08, C.fireLight);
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

// A die that shows this number when it lies still. "turn" is how far it still has to roll, in quarter turns to the right, and "twist"
// turns it on the spot, in radians. It is a real cube seen from above at the angle of the ground, so its sides turn as they should
export function die(b, number, turn = 0, twist = 0.2) {
  const r = 0.24, a = turn * Math.PI / 2, up = Math.sqrt(1 - DEPTH ** 2), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const spots = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  // x is right, y is towards the viewer and z is up. First the die turns on the spot, then it rolls
  const spin = ([x, y, z]) => { const X = x * Math.cos(twist) - y * Math.sin(twist), Y = x * Math.sin(twist) + y * Math.cos(twist); return [X * Math.cos(a) + z * Math.sin(a), Y, z * Math.cos(a) - X * Math.sin(a)]; };
  const axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(spin), lift = r * (Math.abs(axes[0][2]) + Math.abs(axes[1][2]) + Math.abs(axes[2][2]));
  const see = ([x, y, z]) => [x, y * DEPTH - (z + lift) * up], side = number % 3 + 1 === number || number % 3 + 1 === 7 - number ? number % 3 + 2 : number % 3 + 1;
  const faces = [[2, 1, number], [2, -1, 7 - number], [0, 1, side], [0, -1, 7 - side]], other = [1, 2, 3].find(n => ![number, 7 - number, side, 7 - side].includes(n));
  for (const [axis, way, n] of [...faces, [1, 1, other], [1, -1, 7 - other]]) {
    const out = axes[axis].map(v => v * way), u = axes[(axis + 1) % 3], v = axes[(axis + 2) % 3];
    if (dot(out, [0, up, DEPTH]) <= 0.01) continue;
    const at = (p, q) => see([0, 1, 2].map(i => (out[i] + u[i] * p + v[i] * q) * r));
    b.shape([at(-0.9, -0.9), at(0.9, -0.9), at(0.9, 0.9), at(-0.9, 0.9)], blend('#a89f90', C.white, clamp(0.3 + out[2] * 0.7 + out[0] * -0.15)), 0.05);
    for (const [x, y] of spots[n]) b.shape(Array.from({ length: 10 }, (_, i) => at(x * 0.5 + Math.cos(i * 0.628) * 0.18, y * 0.5 + Math.sin(i * 0.628) * 0.18)), C.red);
  }
}

// ---------- Weapons ----------

export function launcher(b) { b.line([[-0.3, 0], [0.38, 0]], 0.13, '#5f6348').line([[0.3, 0], [0.42, 0]], 0.17, C.dark).line([[0.02, 0.05], [0.02, 0.13]], 0.05, C.dark); }
export function gun(b) { b.line([[-0.12, 0.02], [0.06, 0]], 0.1, C.leather).line([[0.06, -0.02], [0.36, -0.02]], 0.08, C.metalDark).line([[0.12, 0.04], [0.24, 0.04]], 0.06, C.leatherLight); }
export function minigun(b) { b.box(-0.14, -0.1, 0.24, 0.22, C.dark, 0.04).line([[0.08, -0.04], [0.5, -0.04]], 0.07, C.metal).line([[0.08, 0.05], [0.5, 0.05]], 0.07, C.metalDark).box(0.4, -0.1, 0.05, 0.2, C.metalLight, 0.01); }
export function medigun(b) { b.box(-0.08, -0.1, 0.24, 0.2, '#d8d2c6', 0.05).line([[0.15, 0], [0.34, 0]], 0.08, C.metal).circle(0.36, 0, 0.055, C.red).circle(0.03, -0.01, 0.05, C.red); }
export function bat(b) { b.line([[0, 0], [0.18, 0]], 0.05, C.leather).line([[0.2, 0], [0.5, 0]], 0.09, C.metalLight); }
export function axe(b) { b.line([[-0.1, 0], [0.5, 0]], 0.05, C.leatherLight).shape([[0.36, 0.02], [0.32, 0.2], [0.54, 0.18], [0.5, 0.02]], C.metalLight, 0.02).box(0.36, -0.04, 0.14, 0.1, C.red, 0.01); }
export function sword(b) { b.line([[-0.08, 0], [0.06, 0]], 0.06, C.leather).line([[0.09, -0.08], [0.09, 0.08]], 0.05, C.gold).shape([[0.12, -0.045], [0.62, -0.03], [0.68, 0], [0.12, 0.045]], C.metalLight, 0.01); }
export function wrench(b) { b.line([[0, 0], [0.32, 0]], 0.06, C.metal).line([[0.34, 0], [0.42, -0.08]], 0.06, C.metal).line([[0.34, 0], [0.42, 0.08]], 0.06, C.metal); }
export function shovel(b) { b.line([[-0.05, 0], [0.42, 0]], 0.05, C.leatherLight).line([[0.45, 0], [0.6, 0]], 0.16, C.metal); }
export function knife(b) { b.line([[-0.02, 0], [0.08, 0]], 0.06, C.dark).shape([[0.1, -0.03], [0.3, 0], [0.1, 0.03]], C.metalLight, 0.008); }
export function bow(b) { const { c } = b; c.beginPath(); c.arc(-0.12, 0, 0.32, -1.15, 1.15); c.lineWidth = 0.055; c.lineCap = 'round'; c.strokeStyle = b.tone(C.leatherLight); c.stroke(); b.line([[0.01, -0.29], [-0.05, 0], [0.01, 0.29]], 0.012, C.white).line([[-0.06, 0], [0.32, 0]], 0.025, C.khaki).shape([[0.32, -0.03], [0.4, 0], [0.32, 0.03]], C.metalLight); }
export function flamer(b) { b.line([[-0.2, 0.05], [0.1, 0.05]], 0.12, C.redDark).line([[-0.1, -0.03], [0.42, -0.03]], 0.06, C.metal).circle(0.45, -0.03, 0.045, C.dark); }
// How people hold them, see armed in kit.js. "rest" is how a weapon in one hand points when nobody swings it
launcher.grip = { at: [0.04, -0.54], hands: [[0, 0.1], [0.2, 0.08]] };
gun.grip = { at: [0.02, -0.4], hands: [[-0.03, 0.03], [0.19, 0.04]] };
minigun.grip = { at: [0.02, -0.32], hands: [[-0.06, -0.06], [0.2, 0.02]] };
medigun.grip = { at: [0.06, -0.38], hands: [[-0.02, 0.08], [0.2, 0.03]] };
flamer.grip = { at: [0.04, -0.38], hands: [[-0.02, 0.09], [0.22, 0]] };
bow.grip = { at: [0.26, -0.45], hands: [[-0.05, 0], [0.2, 0]] };
for (const weapon of [bat, axe, sword, wrench, shovel, knife]) weapon.rest = -1.15;
// A Demoman's shield
export function shield(b) { b.oval(0, 0, 0.17, 0.27, C.leather).oval(0, 0, 0.13, 0.22, C.leatherLight).circle(0, 0, 0.06, C.gold); }
export function razorback(b) { b.box(-0.17, -0.2, 0.34, 0.4, C.leather, 0.05).box(-0.14, -0.17, 0.28, 0.3, '#5f7a4a', 0.03).line([[-0.07, -0.15], [-0.07, 0.1]], 0.03, C.metalLight).line([[0.07, -0.15], [0.07, 0.1]], 0.03, C.metalLight); }

// ---------- Signs ----------

export function bolt(b, color = C.fireLight) { b.shape([[0.04, -0.26], [-0.14, 0.04], [-0.02, 0.04], [-0.06, 0.26], [0.14, -0.06], [0.02, -0.06]], color, 0.025); }
export function heart(b, color = C.red) { b.circle(-0.09, -0.06, 0.105, color).circle(0.09, -0.06, 0.105, color).shape([[-0.17, -0.01], [0.17, -0.01], [0, 0.2]], color, 0.02); }
export function skull(b, color = C.white) { b.circle(0, -0.05, 0.17, color).box(-0.09, 0.05, 0.18, 0.14, color, 0.03).circle(-0.07, -0.04, 0.045, C.black).circle(0.07, -0.04, 0.045, C.black).line([[-0.03, 0.12], [-0.03, 0.17]], 0.018, C.black).line([[0.03, 0.12], [0.03, 0.17]], 0.018, C.black); }
export function snow(b, color = C.ice) { for (let i = 0; i < 3; i++) { const x = Math.cos(i * 1.047 + 0.52) * 0.2, y = Math.sin(i * 1.047 + 0.52) * 0.2; b.line([[-x, -y], [x, y]], 0.05, color); } b.circle(0, 0, 0.06, C.white); }
export function note(b, color = C.fireLight) { b.oval(-0.09, 0.13, 0.075, 0.055, color, -0.3).oval(0.13, 0.08, 0.075, 0.055, color, -0.3).line([[-0.03, 0.12], [-0.03, -0.18], [0.19, -0.23], [0.19, 0.07]], 0.04, color); }
export function speaker(b, color = C.white) { b.box(-0.2, -0.08, 0.12, 0.16, color, 0.02).shape([[-0.1, -0.08], [0.04, -0.2], [0.04, 0.2], [-0.1, 0.08]], color, 0.015); for (const r of [0.1, 0.19]) { b.c.beginPath(); b.c.arc(0.05, 0, r, -0.8, 0.8); b.c.lineWidth = 0.035; b.c.strokeStyle = b.tone(color); b.c.stroke(); } }
// A clock of which this part has passed
export function clock(b, passed = 0, color = C.fire) {
  b.circle(0, 0, 0.27, C.metalDark).circle(0, 0, 0.23, C.white);
  const { c } = b;
  c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 0.19, -Math.PI / 2, -Math.PI / 2 + clamp(passed) * 6.283); c.closePath(); b.fill(color);
  b.line([[0, 0], [Math.sin(passed * 6.283) * 0.17, -Math.cos(passed * 6.283) * 0.17]], 0.035, C.black);
}
export function fist(b, color = C.tan) { b.box(-0.15, -0.13, 0.3, 0.26, color, 0.08); for (const x of [-0.07, 0, 0.07]) b.line([[x, -0.1], [x, 0]], 0.015, C.tanDark); b.box(-0.09, 0.02, 0.22, 0.08, C.tanDark, 0.03); }
export function eye(b, color = C.white) { b.shape([[-0.24, 0], [-0.1, -0.12], [0.1, -0.12], [0.24, 0], [0.1, 0.12], [-0.1, 0.12]], color, 0.02).circle(0, 0, 0.09, C.iceDark).circle(0, 0, 0.045, C.black); }
export function guard(b, color = C.iceDark) { b.shape([[-0.18, -0.2], [0.18, -0.2], [0.18, 0.02], [0, 0.24], [-0.18, 0.02]], color, 0.03).shape([[-0.12, -0.15], [0, -0.15], [0, 0.17], [-0.12, 0]], blend(color, '#ffffff', 0.35), 0.01); }
export function crosshair(b, color = C.heal) { b.c.beginPath(); b.c.arc(0, 0, 0.17, 0, 7); b.c.lineWidth = 0.035; b.c.strokeStyle = b.tone(color); b.c.stroke(); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.line([[x * 0.1, y * 0.1], [x * 0.25, y * 0.25]], 0.035, color); }
export function drop(b, color = C.iceDark) { b.circle(0, 0.05, 0.1, color).shape([[-0.08, 0.01], [0, -0.18], [0.08, 0.01]], color, 0.015).circle(-0.03, 0.06, 0.025, C.white); }
export function key(b, down = 0, color = C.white) { b.box(-0.2, -0.14 + down * 0.07, 0.4, 0.34 - down * 0.07, C.metalDark, 0.06).box(-0.2, -0.18 + down * 0.1, 0.4, 0.3, color, 0.06).box(-0.12, -0.12 + down * 0.1, 0.24, 0.17, blend(color, '#000000', 0.12), 0.04); }
// A mouse of which a button goes down: -1 is left and 1 is right
export function mouse(b, button = 0, down = 0) { b.box(-0.17, -0.24, 0.34, 0.5, C.metalLight, 0.16).box(-0.155, -0.22, 0.145, 0.19, button < 0 && down ? C.fire : C.white, 0.09).box(0.01, -0.22, 0.145, 0.19, button > 0 && down ? C.fire : C.white, 0.09); }

// ---------- What someone has or can choose ----------

export function cross(b, color = C.red) { b.line([[-0.15, -0.15], [0.15, 0.15]], 0.08, color).line([[0.15, -0.15], [-0.15, 0.15]], 0.08, color); }
// A row of boxes with something in each, such as weapon slots or spells. An empty one is null. "chosen" lights up
export function boxes(b, list, chosen = -1, { size = 0.5 } = {}) {
  list.forEach((draw, i) => {
    const x = (i - (list.length - 1) / 2) * size * 1.12, on = i === chosen;
    b.box(x - size / 2, -size / 2, size, size, on ? C.fire : C.metalDark, 0.06).box(x - size / 2 + 0.035, -size / 2 + 0.035, size - 0.07, size - 0.07, on ? '#5a3a22' : C.black, 0.04);
    if (draw) b.at(x, 0, draw, { size: size * 1.3 });
  });
}

// A picture, 1 wide. For what covers someone's screen
export function painting(b, color = C.blu) { b.box(-0.5, -0.32, 1, 0.64, C.white, 0.02).box(-0.46, -0.28, 0.92, 0.56, blend(color, '#ffffff', 0.35), 0.01).circle(0.24, -0.12, 0.09, C.fireLight).shape([[-0.44, 0.26], [-0.16, -0.1], [0.12, 0.26]], blend(color, '#000000', 0.35), 0.01).shape([[-0.08, 0.26], [0.16, 0.04], [0.42, 0.26]], blend(color, '#000000', 0.15), 0.01); }
// Lines that stand for a text, because a scene has no real letters
export function lines(b, widths = [1, 0.6], color = C.white, high = 0.1) { widths.forEach((w, i) => b.line([[-w / 2, i * high * 2.2], [w / 2, i * high * 2.2]], high, color)); }

// Jarate, drawn after its model in the game: a glass jar with a brass lid
export function jar(b) { b.box(-0.14, -0.34, 0.28, 0.34, '#ece3c8', 0.06).box(-0.12, -0.23, 0.24, 0.21, '#e8bd3c', 0.05).box(-0.09, -0.21, 0.05, 0.15, '#f6dc7f', 0.02).box(-0.11, -0.41, 0.22, 0.09, '#8a6c2f', 0.02).box(-0.11, -0.41, 0.22, 0.04, '#a9873f', 0.02); }

// ---------- Spells ----------

// The box of a spell. At every moment in "no" the boss tries it and gets a red cross, and at "yes" it works and lights up
export function spell(s, place, draw, t, { no = [], yes = 99, size = 0.62 } = {}) {
  const tried = Math.min(...no.map(n => t - n).filter(v => v >= 0), 99), ready = t >= yes && t < yes + 0.8;
  s.thing([place[0] + shake(tried, 0.35, 0.04), place[1], place[2]], b => {
    boxes(b, [draw], ready ? 0 : -1, { size });
    if (tried < 0.75) b.at(0, 0, cross, { size: size * 2.6 });
  }, { front: 5, squash: land(t - yes) });
}
export function sapper(b, t = 0) {
  b.box(-0.17, -0.13, 0.34, 0.26, C.metalDark, 0.04).box(-0.17, -0.13, 0.34, 0.19, C.metal, 0.04).circle(-0.05, -0.04, 0.065, C.white).line([[-0.05, -0.04], [-0.05 + Math.cos(t * 9) * 0.045, -0.04 - Math.abs(Math.sin(t * 9)) * 0.045]], 0.02, C.red).circle(0.1, -0.04, 0.03, t % 0.4 < 0.2 ? C.red : C.redDark);
}
export function padlock(b, color = C.gold) { b.line([[-0.08, -0.02], [-0.08, -0.14], [-0.04, -0.19], [0.04, -0.19], [0.08, -0.14], [0.08, -0.02]], 0.045, C.metalLight).box(-0.14, -0.04, 0.28, 0.22, color, 0.04).circle(0, 0.05, 0.03, C.black).line([[0, 0.05], [0, 0.11]], 0.025, C.black); }
export function crown(b, color = C.gold) { b.shape([[-0.2, 0.12], [-0.22, -0.14], [-0.09, -0.02], [0, -0.19], [0.09, -0.02], [0.22, -0.14], [0.2, 0.12]], color, 0.02).circle(0, 0.05, 0.035, C.red); }
// The banner on the back of a Soldier. "up" goes from 0, rolled up, to 1
export function banner(b, up = 1, t = 0) {
  const top = -0.62 - up * 0.62, w = (i, n) => Math.sin(t * 9 - i * 1.3) * 0.03 * n;
  b.line([[0, -0.3], [0, top]], 0.04, C.leather);
  if (up > 0.05) b.shape([[0, top], [0.24 * up, top + 0.03 + w(1, 0.6)], [0.5 * up, top + w(2, 1)], [0.5 * up, top + 0.34 + w(2, 1)], [0.24 * up, top + 0.37 + w(1, 0.6)], [0, top + 0.34]], C.red, 0.02).at(0.24 * up, top + 0.18, c => star(c, 0.09), { size: up });
}
// The giant hammer of Helltower, standing on its head at 0, 0. It turns around the end of its handle
export function hammer(b) {
  b.line([[0.5, -0.45], [2.3, -0.45]], 0.13, C.leather).line([[0.5, -0.48], [2.3, -0.48]], 0.05, C.leatherLight);
  b.box(-0.5, -0.9, 1, 0.9, C.metalDark, 0.06).box(-0.5, -0.9, 1, 0.16, C.metal, 0.05).box(-0.5, -0.16, 1, 0.16, C.metal, 0.05).at(0, -0.44, c => skull(c, C.heal), { size: 1.2 });
}
// An open hand, with the palm to the right
export function hand(b, color = C.tan) {
  b.box(-0.1, -0.12, 0.2, 0.26, color, 0.06);
  for (let i = 0; i < 4; i++) b.line([[-0.075 + i * 0.05, -0.1], [-0.095 + i * 0.063, -0.27 + Math.abs(i - 1.4) * 0.025]], 0.045, color);
  b.line([[0.07, 0.05], [0.18, -0.04]], 0.055, color);
}
// A number from 0 to 9 out of bars, about 0.3 high
export function digit(b, n, color = C.white) {
  const at = [[-0.08, -0.15], [0.08, -0.15], [-0.08, 0], [0.08, 0], [-0.08, 0.15], [0.08, 0.15]], bars = [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 5], [4, 5]];
  [...['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011'][n]].forEach((on, i) => { if (+on) b.line(bars[i].map(p => at[p]), 0.05, color); });
}
// A balloon with what someone says. draw is a small sign in it
export function speech(b, draw) { b.box(-0.3, -0.27, 0.6, 0.46, C.white, 0.1).shape([[-0.14, 0.15], [0.04, 0.15], [-0.16, 0.34]], C.white).at(0, -0.04, draw); }
