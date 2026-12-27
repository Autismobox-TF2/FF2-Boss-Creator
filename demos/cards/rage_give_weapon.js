// The boss gets a new weapon, and uses it
import { COLORS as C, during, go, land, mix, part } from '../kit.js';
import { bow } from '../things.js';

export default {
  seconds: 4.4, still: 2.1,
  draw(s, t) {
    const NOW = 1.4, SHOT = 2.6, has = t >= NOW;
    if (t > 0.7 && !has) s.thing([2.4, 1.7, mix(2.4, 0.8, part(t, 0.7, NOW) ** 2)], b => bow(b), { size: 1.7, turn: (1 - part(t, 0.7, NOW)) * 3, shadow: 0.2, front: 0.4 });
    s.boss([1.5, 1.7], { look: 0.8, reach: go(t, 0.9, 1.2), hold: has ? b => b.at(0, 0, bow, { size: 1.7 }) : null, aim: during(t, 1.7, 1.9, 0.1) * -0.3 }, { squash: land(t - NOW) });
    s.crumbs([2.4, 1.7, 0.8], t - NOW, [C.fireLight, C.white]);
    const p = part(t, SHOT - 0.22, SHOT); if (p > 0 && p < 1) s.thing([mix(2.7, 4, p), 1.7, 0.75], b => b.line([[-0.2, 0], [0.2, 0]], 0.03, C.khaki).shape([[0.2, -0.04], [0.3, 0], [0.2, 0.04]], C.metalLight));
    s.fling([4.1, 1.7], { kind: 'soldier', look: -0.8 }, t - SHOT);
  },
};
