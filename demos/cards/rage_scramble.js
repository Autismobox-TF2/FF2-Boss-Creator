// Keys of a player go off by themselves, and they lose control every now and then
import { COLORS as C, chance, during, ease, hop, land, mix, wave } from '../kit.js';
import { key } from '../things.js';

export default {
  seconds: 4.4, still: 1.9,
  draw(s, t) {
    const on = during(t, 0.9, 3.4), n = Math.floor(t / 0.35), at = i => 3.3 + (chance(i) - 0.5) * 1.3 * (i * 0.35 > 0.9 && i * 0.35 < 3.4 ? 1 : 0), p = ease(t / 0.35 % 1);
    s.boss([0.9, 1.6], { look: 0.8, arms: during(t, 0.4, 1) }, { squash: land(t - 0.75) * 0.6 });
    s.man([mix(at(n), at(n + 1), p), 1.5, on * hop(t % 1.05, 0.35, 0.7, 0.35)], { kind: 'demoman', look: (chance(n + 5) - 0.5) * 2 * on, step: on * wave(t, 0.3), left: chance(n) * on, right: chance(n + 9) * on });
    [2.7, 3.3, 3.9].forEach((x, i) => { const down = on > 0.5 && chance(n * 3 + i) > 0.55 ? 1 : 0; s.thing([x, 2.75], b => key(b, down, down ? C.fireLight : C.white), { front: 1 }); });
  },
};
