// A player flies up and around
import { COLORS as C, ease, land, part } from '../kit.js';

export default {
  unit: 60, seconds: 4.8, still: 2.3,
  draw(s, t) {
    const p = ease(part(t, 0.9, 4.1)), a = p * 6.283, x = 3 + Math.sin(a) * 1.7, y = 1.6 + Math.sin(a * 2) * 0.4, z = Math.sin(p * Math.PI) ** 0.6 * 1.45;
    s.effect([3, 1.6], t - 0.5);
    s.man([x, y, z], { kind: 'soldier', arms: Math.min(1, z) * 0.75, look: Math.cos(a) * 0.9 }, { turn: Math.cos(a) * 0.35 * Math.min(1, z), squash: land(t - 4.1) });
    for (let i = 1; i < 7; i++) { const q = ease(part(t - i * 0.07, 0.9, 4.1)), b = q * 6.283, h = Math.sin(q * Math.PI) ** 0.6 * 1.45; if (z > 0.1 && h > 0.05) s.thing([3 + Math.sin(b) * 1.7, 1.6 + Math.sin(b * 2) * 0.4, h + 0.35], c => c.circle(0, 0, 0.06, C.white), { alpha: 0.6 - i * 0.08, front: -0.1 }); }
  },
};
