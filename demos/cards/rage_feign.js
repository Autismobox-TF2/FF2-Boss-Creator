// A hit seems to kill the boss, who is invisible and walks away
import { COLORS as C, boss, during, ease, go, land, mix, part, wave } from '../kit.js';
import { gun, leftward } from '../things.js';

export default {
  seconds: 4.8, still: 2.4,
  draw(s, t) {
    const HIT = 1.3, BACK = 3.8, walk = go(t, 1.6, 3.4), gone = t >= HIT && t < BACK, at = [mix(1.7, 4.3, t < HIT ? 0 : walk), mix(1.6, 2.4, t < HIT ? 0 : walk)];
    s.boss(at, { look: t > BACK ? -0.8 : 0.8, right: during(t, 0.4, 0.9), arms: t > BACK ? during(t, BACK, 4.4) : 0, step: walk > 0 && walk < 1 ? wave(t, 0.5) : 0 }, { alpha: gone ? 0.25 : 1, tint: [C.ice, gone ? 0.6 : 0], shadow: gone ? 0 : 0.32, squash: -land(t - BACK), front: 0.2 });
    // The body that stays behind
    if (t > HIT) { const p = part(t, HIT, HIT + 0.45); s.thing([1.7 - p * 0.75, 1.65, 0.22 * p], b => boss(b, { arms: 0.4 }), { turn: -1.5 * ease(p), alpha: 1 - part(t, 3.5, 3.8), front: -0.4 }); }
    s.puff(at, t - BACK + 0.06, C.ice);
    if (t < HIT && t > 1.1) s.thing([mix(3.4, 2, part(t, 1.1, HIT)), 1.6, 0.6], b => b.line([[0, 0], [0.2, 0]], 0.05, C.fireLight));
    s.crumbs([1.7, 1.6, 0.7], t - HIT, [C.red, C.redDark]);
    s.man([3.9, 1.4], { kind: 'engineer', look: t < BACK + 0.1 ? -0.8 : 0.8, reach: 1, hold: leftward(gun), left: during(t, 1.8, 2.8) }, { squash: land(t - 1.1) * 0.4 });
  },
};
