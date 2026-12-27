// Water hurts the boss
import { COLORS as C, go, land, mix, part, shake, wave } from '../kit.js';

export default {
  seconds: 4.6, still: 2.4,
  draw(s, t) {
    const x = t < 2.9 ? mix(0.6, 2.9, go(t, 0.4, 1.3)) : mix(2.9, 0.6, go(t, 2.9, 3.6)), wet = x > 2.1, HITS = [1.4, 1.9, 2.4, 2.9], n = HITS.filter(h => t >= h).length, last = Math.min(...HITS.map(h => t - h).filter(v => v >= 0), 9);
    s.spotOn([3.6, 1.75], 1.75, C.iceDark); s.spotOn([3.6, 1.72], 1.6, C.ice, 0.7);
    for (const i of [0, 1, 2]) s.thing([2.8 + i * 0.7, 1.4 + (i % 2) * 0.6], b => b.line([[-0.12 + wave(t + i, 2, 0.08), 0], [0.12 + wave(t + i, 2, 0.08), 0]], 0.035, C.white), { alpha: 0.7, front: -5 });
    s.boss([x + shake(last), 1.75], { look: t < 2.9 ? 0.8 : -0.8, step: (t > 0.4 && t < 1.3) || (t > 2.9 && t < 3.6) ? wave(t, 0.3) : 0, arms: n && t < 3.6 ? 1 : 0 }, { squash: land(last), tint: [C.red, 0.4 * (1 - part(last, 0.05, 0.3))] });
    if (wet) s.ring([x, 1.75], 0.4 + (t * 1.2 % 1) * 0.3, C.white, 1 - t * 1.2 % 1, 0.03);
    s.bar([x, 1.75], 1 - n * 0.2, n < 3 ? C.heal : C.gold, 1.65);
    HITS.forEach((h, i) => s.crumbs([2.9, 1.8, 0.5], t - h, [C.red, C.ice], { seed: i }));
  },
};
