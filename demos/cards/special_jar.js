// The boss throws a jar, and everyone it splashes counts
import { COLORS as C, during, go, land, mix, part } from '../kit.js';
import { jar } from '../things.js';

export default {
  seconds: 4.2, still: 1.5,
  draw(s, t) {
    const HIT = 1.6, p = part(t, 0.9, HIT), at = [3.6, 1.9];
    s.boss([1, 1.7], { look: 0.8, right: during(t, 0.4, 0.95), reach: during(t, 0.95, 1.2, 0.1), hold: t < 0.9 ? b => b.at(0, 0.12, jar, { size: 1.5 }) : null }, { squash: land(t - 0.9) * 0.5 });
    if (p > 0 && p < 1) s.thing([mix(1.6, at[0], p), at[1], mix(1.2, 0.1, p) + 2.4 * p * (1 - p)], b => b.at(0, 0.18, jar), { size: 1.5, turn: p * 7, shadow: 0.15 });
    s.crumbs([at[0], at[1], 0.2], t - HIT, [C.gold, C.fireLight, C.white], { spread: 1.5, size: 0.09, count: 18 });
    s.spotOn(at, go(t, HIT, HIT + 0.2) * 1.1, C.gold, 0.55 * (1 - part(t, 2.8, 3.6)));
    [[3, 1.3, 'soldier'], [4.3, 1.5, 'scout'], [3.8, 2.6, 'heavy']].forEach(([x, y, kind], n) => { s.man([x, y], { kind, look: -0.8, arms: during(t, HIT, 2.9) }, { squash: land(t - HIT), tint: [C.gold, go(t, HIT, HIT + 0.1) * 0.35] }); s.effect([x, y], t - HIT - 0.15 - n * 0.12); });
  },
};
