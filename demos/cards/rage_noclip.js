// The boss flies straight through a wall
import { COLORS as C, during, go, land, mix, wave } from '../kit.js';
import { wall } from '../things.js';

export default {
  seconds: 4.2, still: 2,
  draw(s, t) {
    const p = go(t, 0.7, 2.7), x = mix(0.8, 4.2, p), on = during(t, 0.6, 2.7), inside = x > 1.9 && x < 3.1;
    s.boss([x, 1.6, 0.25 * on + wave(t, 0.8, 0.04) * on], { look: 0.8, reach: on * 0.9, reachLeft: 0 }, { turn: on * 0.35, alpha: inside ? 0.5 : 1, tint: [C.ice, on * 0.4], squash: land(t - 3), front: 1 });
    s.thing([2.5, 1.9], b => wall(b, 1.1, 1.7));
  },
};
