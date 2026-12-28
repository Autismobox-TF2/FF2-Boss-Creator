// A rocket that misses comes back as a fireball
import { COLORS as C, chance, mix, part } from '../kit.js';
import { launcher } from '../things.js';

export default {
  seconds: 4.6, still: 2.4,
  draw(s, t) {
    const SHOT = 0.9, TURN = 1.8, HIT = 2.8, p = part(t, TURN, HIT);
    s.effect([1.1, 1.7], t - 0.4);
    s.hurt([1.1, 1.7], { kind: 'soldier', look: 0.8, reach: 1, hold: launcher }, t - HIT);
    if (t < TURN) s.flight(q => [mix(1.7, 4.3, q), mix(1.7, 1.2, q), 0.55], t, SHOT, TURN);
    s.puff([4.3, 1.2, 0.3], t - TURN, C.purple, 0.7);
    if (p > 0 && p < 1) for (let i = 0; i < 7; i++) { const q = Math.max(0, p - i * 0.035); s.thing([mix(4.3, 1.2, q), mix(1.2, 1.7, q), 0.55 + (chance(i) - 0.5) * 0.1], b => b.circle(0, 0, 0.2 - i * 0.022, i < 2 ? C.fireLight : C.fire), { front: 1 - i * 0.1, alpha: 1 - i * 0.12 }); }
    s.man([4.3, 2.3], { kind: 'scout', team: 'blu', look: -0.8 });
    s.explosion([1.1, 1.75, 0.5], t - HIT, 0.9); if (t > HIT) s.burn([1.1, 1.7], t, 1 - part(t, 3.9, 4.2));
  },
};
