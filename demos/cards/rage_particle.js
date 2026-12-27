// A particle effect plays around the boss
import { COLORS as C, during, land, star } from '../kit.js';

export default {
  seconds: 4, still: 1.9,
  draw(s, t) {
    const on = during(t, 1, 3.2, 0.2), at = [2.5, 1.7];
    s.boss(at, { arms: during(t, 0.5, 1.4) }, { squash: land(t - 1) });
    if (on > 0) for (let i = 0; i < 16; i++) { const p = (t * 0.7 + i / 16) % 1, a = i * 2.4 + t * 3; s.thing([at[0] + Math.cos(a) * 0.6 * (1 - p * 0.3), at[1] + Math.sin(a) * 0.3, p * 1.6], b => i % 3 ? b.circle(0, 0, 0.07 * (1 - p * 0.6), C.purple) : star(b, 0.09, C.fireLight), { alpha: on * (1 - p * p), front: Math.sin(a) > 0 ? 0.5 : -0.5, turn: t * 3 }); }
  },
};
