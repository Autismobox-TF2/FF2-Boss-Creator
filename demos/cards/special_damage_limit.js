// A huge hit only takes as much health as the limit allows
import { COLORS as C, during, go, land, mix } from '../kit.js';
import { sword } from '../things.js';

export default {
  seconds: 4, still: 1.7,
  draw(s, t) {
    const HIT = 1.3, left = 1 - 0.3 * go(t, HIT, HIT + 0.2), at = [2.9, 1.7];
    s.boss([1.5, 1.7], { look: 0.8, right: go(t, 0.4, 0.8) * (1 - go(t, HIT - 0.15, HIT)), reach: during(t, HIT - 0.15, HIT + 0.2, 0.13), hold: sword, aim: mix(-0.4, 0.1, go(t, HIT - 0.15, HIT)) }, { front: 0.1 });
    s.hurt(at, { kind: 'demoman' }, t - HIT);
    s.bar(at, left, C.heal, 1.3, 1, 1.2);
    // What the hit would have taken without the limit breaks off against it
    s.thing([at[0] - 0.6 + 1.2 * 0.7, at[1], 1.27], b => b.line([[0, -0.13], [0, 0.13]], 0.05, C.white), { front: 5, alpha: go(t, 0.5, 0.7), squash: -land(t - HIT) });
    s.crumbs([at[0] + 0.24, at[1], 1.3], t - HIT, [C.white, C.metalLight], { spread: 0.4 });
  },
};
