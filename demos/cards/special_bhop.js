// Holding jump makes the boss hop on and on, without losing speed
import { COLORS as C, part } from '../kit.js';

export default {
  loop: true, seconds: 3.2, still: 1,
  draw(s, t) {
    const p = t / 3.2, x = p * 7.4 - 1.2, h = p * 6 % 1;
    if (x > -1.1 && x < 6.1) s.boss([x, 1.7, 0.55 * 4 * h * (1 - h)], { look: 0.8, arms: 0.3 * Math.sin(h * 3.14), crouch: 0.35 * (1 - Math.sin(h * 3.14)) }, { squash: h < 0.25 ? 0.16 * (1 - h * 4) : 0 });
    for (let i = 0; i < 6; i++) { const at = i / 6 * 7.4 - 1.2, q = part(p, i / 6, i / 6 + 0.09); if (q > 0 && q < 1) s.thing([at, 1.8], b => { for (const w of [-1, 1]) b.circle(w * q * 0.4, -q * 0.12, 0.08 * (1 - q), C.groundLight); }); }
  },
};
