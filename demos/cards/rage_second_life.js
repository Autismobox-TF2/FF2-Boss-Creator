// A player falls over, waits and gets up again with a shout
import { COLORS as C, during, part } from '../kit.js';
import { heart, speaker } from '../things.js';

export default {
  seconds: 4.8, still: 3.2,
  draw(s, t) {
    const HIT = 1.1, UP = 2.9, fall = part(t, HIT, HIT + 0.35) - part(t, UP, UP + 0.2), down = fall > 0.9;
    s.effect([2.5, 1.7], t - 0.4);
    s.hurt([2.5 - fall * 0.35, 1.7, fall * 0.12], { kind: 'soldier', look: 0.4 }, t - HIT, { turn: -fall * 1.5, alpha: down ? 0.75 : 1 });
    s.sign([2.5, 1.7], heart, t - UP, { long: 1.2, high: 1.25 }); s.sign([2.9, 1.7], speaker, t - UP + 0.45, { long: 0.6, high: 0.8, size: 0.8 });
    s.effect([2.5, 1.7], t - UP, C.heal); s.heal([2.5, 1.7], t - UP, 0.6);
    s.boss([4.4, 1.6], { look: -0.8, arms: during(t, 1.4, 2.4) }); s.crumbs([2.5, 1.7, 0.8], t - UP, C.fireLight, { spread: 0.7 });
  },
};
