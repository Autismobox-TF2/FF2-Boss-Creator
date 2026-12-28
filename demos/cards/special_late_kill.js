// A killed enemy freezes for a moment, and then falls apart
import { COLORS as C, during, go, land, part, shake } from '../kit.js';
import { sword } from '../things.js';

export default {
  seconds: 4.2, still: 2,
  draw(s, t) {
    const HIT = 1.1, GONE = 2.6, at = [3, 1.7];
    s.boss([1.6, 1.7], { look: 0.8, reach: during(t, HIT - 0.15, HIT + 0.15, 0.13), hold: sword, aim: t < HIT + 0.25 && t > HIT - 0.2 ? 0.1 : undefined }, { front: 0.1 });
    if (t < GONE) s.man([at[0] + shake(t - HIT, 0.2), at[1]], { kind: 'soldier', look: -0.8, arms: go(t, HIT, HIT + 0.1) }, { tint: [C.metalLight, 0.6 * go(t, HIT + 0.05, HIT + 0.2)], squash: land(t - HIT) });
    for (let i = 0; i < 9; i++) { const p = part(t, GONE, GONE + 0.6), a = i * 0.7; if (p > 0) s.thing([at[0] + Math.cos(a) * p * 0.8, at[1] + Math.sin(a) * p * 0.7, 0.5 * (1 - p) + 2.2 * p * (1 - p)], b => b.box(-0.08, -0.1, 0.16, 0.12, i % 3 ? C.red : C.skin, 0.04), { turn: p * (i - 4), shadow: 0.07 }); }
    s.crumbs([at[0], at[1], 0.4], t - GONE, [C.red, C.redDark], { spread: 1, size: 0.06, count: 12 });
  },
};
