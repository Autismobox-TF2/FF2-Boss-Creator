// A player shoots, and gets just as much damage
import { COLORS as C, go } from '../kit.js';
import { launcher } from '../things.js';

export default {
  seconds: 4.2, still: 2.2,
  draw(s, t) {
    const HIT = 1.8;
    s.effect([1.1, 1.7], t - 0.5);
    s.hurt([1.1, 1.7], { kind: 'soldier', look: 0.8, reach: 1, hold: launcher }, t - HIT);
    s.rocket([1.7, 1.7, 0.55], [3.6, 1.7, 0.5], t, 1.2, HIT, { blast: 0.7 });
    s.hurt([3.9, 1.7], { kind: 'heavy', team: 'blu' }, t - HIT);
    for (const x of [1.1, 3.9]) s.bar([x, 1.7], go(t, HIT, HIT + 0.2, 1, 0.55), t > HIT + 0.1 ? C.fireLight : C.heal, 1.3);
  },
};
