// Every heartbeat takes some health, until the player hits someone
import { COLORS as C, land } from '../kit.js';
import { heart, launcher } from '../things.js';

export default {
  seconds: 5, still: 1.3,
  draw(s, t) {
    const BEATS = [0.9, 1.4, 1.9, 2.4, 4.3], HIT = 2.9, count = BEATS.filter(b => t > b).length, last = Math.min(...BEATS.map(b => t - b).filter(v => v >= 0), 9);
    s.hurt([1.2, 1.7], { kind: 'soldier', look: 0.8, reach: 1, hold: launcher }, BEATS.map(b => t - b));
    s.thing([1.2, 1.7, 1.75], b => heart(b), { front: 5, size: 1 + land(last) * 1.6, tint: [C.dark, t > HIT && t < 4.2 ? 0.6 : 0] });
    s.bar([1.2, 1.7], 1 - count * 0.13, count > 3 ? C.fireLight : C.heal, 1.3);
    s.rocket([1.8, 1.7, 0.55], [3.6, 1.7, 0.5], t, 2.4, HIT, { blast: 0.7 });
    s.hurt([3.9, 1.7], { kind: 'heavy', team: 'blu' }, t - HIT);
  },
};
