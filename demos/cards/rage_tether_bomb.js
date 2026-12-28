// A player is tied to a bomb and has to shoot it before the time is up
import { COLORS as C, during, part, wave } from '../kit.js';
import { bomb, clock, gun } from '../things.js';

export default {
  seconds: 5.2, still: 2.2,
  draw(s, t) {
    const NOW = 0.8, SHOTS = [2.4, 2.8, 3.2, 3.6], GONE = 3.7, on = t > NOW && t < GONE, at = [1.5 + (t > 1.2 && t < 2.2 ? wave(t - 1.2, 1, 0.3) : 0), 1.7];
    s.effect([1.5, 1.7], t - NOW + 0.1);
    if (on) { s.beam([at[0], at[1], 0.45], [3.6, 1.7, 0.25], 0.06, C.metalDark, C.metalLight, 1, 0.2); s.thing([3.6, 1.7], bomb, { shadow: 0.25, size: 1.5, squash: Math.max(...SHOTS.map(h => (t > h && t < h + 0.2 ? 0.12 : 0))) }); s.thing([3.6, 1.7, 1.1], b => clock(b, part(t, NOW, 4.4)), { front: 3, size: 0.8 }); }
    s.man(at, { kind: 'engineer', look: 0.8, reach: during(t, 2, GONE), hold: t > 1.9 ? gun : undefined, step: t > 1.2 && t < 2.2 ? wave(t, 0.3) : 0, arms: during(t, 4, 5) });
    for (const h of SHOTS) { const p = part(t, h - 0.15, h); if (p > 0 && p < 1) s.thing([2.1 + p * 1.3, 1.7, 0.5 - p * 0.2], b => b.line([[0, 0], [0.14, 0]], 0.045, C.fireLight)); }
    s.puff([3.6, 1.7], t - GONE, C.purple, 1.2);
  },
};
