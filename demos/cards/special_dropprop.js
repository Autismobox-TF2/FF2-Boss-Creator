// A killed player leaves a hat behind
import { COLORS as C, during, land, part } from '../kit.js';

export default {
  seconds: 3.8, still: 1.7,
  draw(s, t) {
    const HIT = 1, at = [3.1, 1.7], q = part(t, HIT, HIT + 0.55);
    s.boss([1.8, 1.7], { look: 0.8, reach: during(t, HIT - 0.12, HIT + 0.15, 0.12) }, { front: 0.1 });
    s.fling(at, { kind: 'scout', look: -0.8 }, t - HIT);
    if (q > 0) s.thing([at[0] + 0.1, at[1] + 0.2, 0.9 * (1 - q) + 2 * q * (1 - q)], b => { b.oval(0, -0.05, 0.36, 0.1, '#7440a3').box(-0.22, -0.48, 0.44, 0.43, C.purple, 0.04).box(-0.22, -0.18, 0.44, 0.09, C.fireLight, 0.01); }, { shadow: 0.3, turn: (1 - q) * 5, squash: land(t - HIT - 0.55), size: 1.15 });
  },
};
