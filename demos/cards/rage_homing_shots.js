// A rocket that would miss turns towards the enemy
import { land } from '../kit.js';
import { launcher } from '../things.js';

export default {
  seconds: 4, still: 1.7,
  draw(s, t) {
    const SHOT = 1.1, HIT = 2.3, path = p => { const q = 1 - p; return [q * q * q * 1.7 + 3 * q * q * p * 3 + 3 * q * p * p * 4.7 + p * p * p * 4, q * q * q * 1.9 + 3 * q * q * p * 0.4 + 3 * q * p * p * 0.1 + p * p * p * 1.8, 0.55]; };
    s.effect([1.1, 1.9], t - 0.5);
    s.man([1.1, 1.9], { kind: 'soldier', look: 0.8, reach: 1, hold: launcher, aim: -0.3 }, { squash: land(t - SHOT) * 0.4 });
    s.flight(path, t, SHOT, HIT);
    s.explosion([4, 1.85, 0.5], t - HIT, 1.1); s.hurt([4, 1.8], { kind: 'heavy', team: 'blu' }, t - HIT);
  },
};
