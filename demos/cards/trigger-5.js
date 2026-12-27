// The boss dies
import { COLORS as C, boss, during, ease, go, land, part, shake } from '../kit.js';
import { skull } from '../things.js';

export default {
  seconds: 4, still: 1.9,
  draw(s, t) {
    const HIT = 1.2, p = part(t, HIT, HIT + 0.5), at = [2.5, 1.7];
    s.rocket([5.7, 1.7, 0.7], [2.8, 1.75, 0.7], t, 0.6, HIT);
    s.bar(at, 0.15 - go(t, HIT, HIT + 0.1) * 0.15, C.red, 1.7, 1 - part(t, HIT + 0.3, HIT + 0.6), 1.4);
    s.thing([at[0] + shake(t - HIT) + p * 0.4, at[1], p * 0.2], b => boss(b, { arms: during(t, HIT, HIT + 0.9) * 0.9 }), { shadow: 0.32, turn: -ease(p) * 1.5, squash: land(t - HIT) + land(t - HIT - 0.5) * 0.5, tint: [C.metal, p * 0.35] });
    s.effect(at, t - HIT - 0.5); s.sign(at, skull, t - HIT - 0.6, { long: 1.7, high: 0.95, size: 1.7 });
  },
};
