// The boss's punch does much more damage to a building
import { COLORS as C, during, go, land, part } from '../kit.js';
import { dispenser, fist } from '../things.js';

export default {
  seconds: 3.4, still: 1.5,
  draw(s, t) {
    const HIT = 1.2, gone = t > HIT;
    s.boss([1.5, 1.7], { look: 0.8, left: during(t, 0.4, 1, 0.2) * 0.4, reach: during(t, HIT - 0.15, HIT + 0.15, 0.13) }, { front: 0.1 });
    s.thing([2.35, 1.7, 0.8], b => fist(b), { size: 2.2, alpha: during(t, HIT - 0.15, HIT + 0.2, 0.12) > 0.4 ? 1 : 0, front: 1 });
    if (!gone) s.thing([3.1, 1.7], b => dispenser(b), { shadow: 0.36 });
    s.explosion([3.1, 1.7, 0.35], t - HIT, 1.7, 3);
    for (let i = 0; i < 7; i++) { const p = part(t, HIT, HIT + 0.6), a = i * 0.9; if (gone) s.thing([3.1 + Math.cos(a) * p * 0.9, 1.7 + Math.sin(a) * p * 0.8, 2 * p * (1 - p)], b => b.box(-0.09, -0.12, 0.18, 0.13, i % 2 ? C.red : C.metal, 0.02), { turn: p * (i - 3), alpha: 1 - part(t, 2.6, 3), shadow: 0.08 }); }
    s.bar([3.1, 1.7], 1 - go(t, HIT, HIT + 0.12), C.heal, 1.15, 1 - part(t, HIT + 0.3, HIT + 0.5));
    s.man([4.4, 1.9], { kind: 'engineer', look: -0.8, arms: go(t, HIT + 0.1, HIT + 0.3) }, { squash: land(t - HIT - 0.1) });
  },
};
