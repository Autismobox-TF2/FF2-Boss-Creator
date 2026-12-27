// Beams close in on a spot, and then one big beam hits it from the sky
import { COLORS as C, during, go, part } from '../kit.js';

export default {
  seconds: 3.7, still: 2.6,
  draw(s, t) {
    const HIT = 2.3, close = go(t, 0.8, HIT), on = during(t, HIT, HIT + 0.5, 0.12), at = [3.4, 1.7];
    s.boss([0.8, 1.7], { look: 0.8, reach: during(t, 0.5, 1.2) });
    if (t > 0.8 && t < HIT) for (let i = 0; i < 6; i++) { const a = i * 1.047 + t * 1.5, r = 1.1 * (1 - close); s.beam([at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r, 0], [at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r, 4], 0.04, C.fire, C.fireLight, 0.8, 0); }
    s.ring(at, 1.15 * (1 - close) + 0.05, C.red, during(t, 0.8, HIT - 0.1, 0.1));
    s.beam([at[0], at[1], 0], [at[0], at[1], 4.4], 0.75 * on, C.fire, C.white, 1, 1);
    s.ring(at, go(t, HIT, HIT + 0.5) * 1.5, C.fireLight, 1 - part(t, HIT + 0.3, HIT + 0.7), 0.1);
    s.explosion([...at, 0.1], t - HIT, 2, 2);
    s.fling([3.6, 1.6], { kind: 'heavy', look: -0.8, arms: go(t, 1, 1.3) }, t - HIT - 0.05);
    s.fling([2.9, 2.1], { kind: 'medic', look: 0.8, arms: go(t, 1.1, 1.4) }, t - HIT - 0.05, -1);
  },
};
