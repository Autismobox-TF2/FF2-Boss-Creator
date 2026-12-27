// Minions appear at the teleporter of an Engineer minion
import { COLORS as C, during, land, mix, part, wave } from '../kit.js';
import { teleporter, wrench } from '../things.js';

export default {
  seconds: 4.6, still: 1.8,
  draw(s, t) {
    const OUT = [1.1, 2.6], at = [2.6, 1.7];
    s.man([1, 1.6], { kind: 'engineer', team: 'blu', look: 0.8, reach: during(t % 1, 0.3, 0.6, 0.15), hold: wrench });
    s.thing(at, b => teleporter(b, { team: 'blu', t }), { front: -0.5, size: 1.2 });
    OUT.forEach((v, n) => { if (t >= v) s.man([mix(at[0], 5.9, part(t, v + 0.5, v + 2)), at[1], t < v + 0.5 ? 0.08 : 0], { kind: n ? 'pyro' : 'soldier', team: 'blu', look: 0.8, step: t > v + 0.5 ? wave(t, 0.3) : 0 }, { squash: -land(t - v), tint: [C.ice, 0.7 * (1 - part(t, v, v + 0.4))] }); if (t > v - 0.3 && t < v + 0.3) s.thing(at, b => b.box(-0.35, -1.6, 0.7, 1.6, C.ice, 0.1), { alpha: 0.6 * during(t, v - 0.2, v + 0.2, 0.1), front: 0.5 }); });
  },
};
