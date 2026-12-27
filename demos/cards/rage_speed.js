// The boss runs much faster for a while
import { COLORS as C, chance, during, land, wave } from '../kit.js';

export default {
  seconds: 4.4, still: 2.2,
  draw(s, t) {
    const u = t < 1.3 ? t * 0.5 : 0.65 + (t - 1.3) * 1.9, x = (1.2 + u) % 7.4 - 1.2, on = t > 1.3 && t < 3.7;
    s.boss([x, 1.7], { look: 0.8, step: wave(t, on ? 0.2 : 0.6), arms: on ? 0.2 : during(t, 0.8, 1.2, 0.2) }, { turn: on ? 0.14 : 0, squash: land(t - 1.3) * 0.7 });
    if (on) for (let i = 0; i < 5; i++) s.thing([x - 0.55 - chance(i + Math.floor(t * 9)) * 0.4, 1.7, 0.15 + i * 0.25], b => b.line([[0, 0], [-0.4, 0]], 0.035, C.white), { alpha: 0.8 });
    if (on) for (const i of [0, 1, 2]) { const p = (t * 4 + i / 3) % 1; s.thing([x - 0.3 - p * 0.6, 1.8, p * 0.15], b => b.circle(0, 0, 0.08 + p * 0.06, C.groundLight), { alpha: 1 - p }); }
  },
};
