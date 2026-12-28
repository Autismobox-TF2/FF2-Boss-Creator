// The next shot of a player glows and hurts much more
import { COLORS as C, during, land, part, wave } from '../kit.js';
import { launcher } from '../things.js';

export default {
  seconds: 4.4, still: 1.6,
  draw(s, t) {
    const SHOT = 1.9, HIT = 2.5, glow = during(t, 0.7, SHOT - 0.1, 0.2);
    s.effect([1.2, 1.7], t - 0.5);
    s.man([1.2, 1.7], { kind: 'soldier', look: 0.8, reach: 1, hold: launcher, dye: glow ? [C.fireLight, glow * (0.6 + wave(t, 0.3, 0.2))] : undefined }, { squash: land(t - SHOT) * 0.4 });
    if (t > SHOT && t < HIT) s.thing([1.8 + part(t, SHOT, HIT) * 1.9, 1.7, 0.55], b => b.circle(0, 0, 0.24, C.fire), { alpha: 0.6 });
    s.rocket([1.8, 1.7, 0.55], [3.7, 1.7, 0.5], t, SHOT, HIT, { blast: 1.6, size: 1.3 });
    s.hurt([4, 1.7], { kind: 'heavy', team: 'blu' }, t - HIT); s.bar([4, 1.7], t > HIT ? 0.2 : 1, t > HIT ? C.red : C.heal, 1.35);
  },
};
