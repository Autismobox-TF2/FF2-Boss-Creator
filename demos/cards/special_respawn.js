// A dead player leaves a gravestone, and comes back there
import { COLORS as C, during, go, land, mix, part, wave } from '../kit.js';
import { clock, marker } from '../things.js';

export default {
  seconds: 5, still: 2.2,
  draw(s, t) {
    const HIT = 1, BACK = 3.3, at = [3.3, 1.7];
    s.boss([mix(2, 0.8, go(t, 1.6, 2.4)), 1.7], { look: 0.8, reach: during(t, HIT - 0.12, HIT + 0.15, 0.12), step: t > 1.6 && t < 2.4 ? wave(t, 0.4) : 0 });
    if (t < BACK) s.fling(at, { kind: 'soldier', look: -0.8 }, t - HIT);
    if (t > HIT + 0.3 && t < BACK) { s.thing(at, marker, { shadow: 0.24, size: 1.3, squash: land(t - HIT - 0.35) }); s.thing([at[0], at[1], 1], b => clock(b, part(t, HIT + 0.4, BACK), C.ice), { front: 2, size: 1.1 }); }
    if (t >= BACK) s.man(at, { kind: 'soldier', look: -0.8, arms: during(t, BACK, 4.1) }, { outline: t < 4.2 ? C.fireLight : null, squash: -land(t - BACK) });
    s.puff(at, t - BACK + 0.06, C.white);
  },
};
