// The boss jumps from wall to wall
import { COLORS as C, land, mix, part } from '../kit.js';
import { wall } from '../things.js';

export default {
  unit: 62, seconds: 4, still: 1.4,
  draw(s, t) {
    const J = [[0.6, 2.5, 0], [1.05, 1.55, 0.35], [1.55, 3.45, 0.75], [2.05, 1.55, 1.1], [2.6, 2.5, 0]], n = J.findLastIndex(j => t >= j[0]), a = J[Math.max(n, 0)], b = J[Math.min(n + 1, 4)], p = n < 0 || n > 3 ? 0 : part(t, a[0], b[0]), end = n > 3;
    s.thing([0.6, 1.7], b => wall(b, 1, 2.2)); s.thing([4.4, 1.7], b => wall(b, 1, 2.2));
    s.boss([mix(a[1], b[1], p), 1.7, Math.max(0, mix(a[2], b[2], p) + (n >= 0 && !end ? 0.9 * p * (1 - p) : 0))], { look: b[1] > a[1] ? 0.8 : -0.8, arms: n >= 0 && !end ? 0.5 : 0, step: n >= 0 && !end ? 0.8 * (n % 2 ? 1 : -1) : 0 }, { squash: J.slice(1).reduce((m, j) => m + land(t - j[0]) * 0.8, 0), front: 0.3, turn: n > 0 && !end ? (b[1] > a[1] ? 0.12 : -0.12) : 0 });
    J.slice(1, 4).forEach(([h, x, z], i) => s.crumbs([x + (x < 2 ? -0.4 : 0.4), 1.8, z + 0.1], t - h, C.groundLight, { seed: i, spread: 0.4 }));
  },
};
