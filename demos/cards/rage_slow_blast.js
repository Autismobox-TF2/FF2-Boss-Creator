// A player walks slower and slower until a blast hits, and then runs again
import { COLORS as C, part } from '../kit.js';

export default {
  seconds: 5, still: 2.6,
  draw(s, t) {
    const B = 2.9, slow = part(t, 0.4, B), far = v => v - v * v * 0.42, x = t < B ? 0.6 + far(slow) * 2.9 : Math.min(2.28 + (t - B - 0.35 > 0 ? (t - B - 0.35) * 1.7 : 0), 4.6);
    const speed = t < B ? 1 - slow * 0.85 : 1, phase = t < B ? far(slow) * 14 : t * 18;
    if (t < B) for (const [n, i] of [0.7, 1, 1.3].entries()) s.thing([x + Math.cos(t * 2 + n * 2.1) * 0.35, 1.7 + Math.sin(t * 2 + n * 2.1) * 0.3, 0.35 + n * 0.2], b => b.circle(0, 0, 0.09, C.ice).circle(-0.03, -0.01, 0.018, C.black).circle(0.03, -0.01, 0.018, C.black), { alpha: slow * 0.85, front: i * 0.1 });
    s.hurt([x, 1.7], { kind: 'soldier', look: 0.8, step: Math.sin(phase) * (t < B ? 0.4 + speed * 0.6 : t > B + 0.35 && x < 4.6 ? 1 : 0) }, t - B, { tint: [C.iceDark, t < B ? slow * 0.45 : 0] });
    s.explosion([x, 1.75, 0.3], t - B, 1.2);
  },
};
