// Medkits and ammo turn black, and hurt the next player who takes one
import { COLORS as C, during, go, land, mix, wave } from '../kit.js';
import { ammo, medkit } from '../things.js';

export default {
  seconds: 4.2, still: 1.9,
  draw(s, t) {
    const TAKE = 2.4, bad = go(t, 0.9, 1.2);
    s.boss([0.7, 1.7], { look: 0.8, arms: during(t, 0.4, 1.1) }, { squash: land(t - 0.7) * 0.6 });
    [[2.6, 1.6, medkit], [3.6, 0.8, ammo], [3.5, 2.5, medkit]].forEach(([x, y, what], n) => { if (n || t < TAKE) s.thing([x, y, 0.1 + wave(t + n, 1.2, 0.04)], what, { shadow: 0.24, tint: [C.black, bad * 0.78], squash: land(t - 0.95 - n * 0.08) }); });
    s.hurt([mix(4.5, 2.7, go(t, 1.4, TAKE)), 1.65], { kind: 'scout', step: t > 1.4 && t < TAKE ? wave(t, 0.26) : 0 }, t - TAKE);
    s.crumbs([2.6, 1.6, 0.3], t - TAKE, [C.black, C.red], { spread: 0.8, size: 0.06 });
  },
};
