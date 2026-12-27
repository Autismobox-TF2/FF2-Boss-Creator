// It happens at the spot where the boss looks
import { COLORS as C, during, go, land, mix, part } from '../kit.js';
import { crosshair } from '../things.js';

export default {
  seconds: 4, still: 1.4,
  draw(s, t) {
    const NOW = 1.9, at = [mix(2.7, 3.8, go(t, 0.4, 1.4)), mix(2.4, 1.6, go(t, 0.4, 1.4))];
    s.boss([1.1, 1.7], { look: 0.8, reach: during(t, 0.3, 2.3) }, { squash: land(t - NOW) * 0.4 });
    s.thing([1.35, 1.7, 1.07], b => { const [x1, y1] = s.spot([1.35, 1.7, 1.07]), [x2, y2] = s.spot(at), u = s.unit; for (let i = 1; i < 12; i++) b.circle((x2 - x1) / u * i / 12, (y2 - y1) / u * i / 12, 0.03, C.white); }, { front: 2, alpha: 0.8 * (1 - part(t, 2.2, 2.5)) });
    s.thing(at, b => b.at(0, 0, c => crosshair(c, t > NOW ? C.fire : C.white), { wide: 1.8, high: 1.2 }), { front: -1, squash: land(t - NOW) });
    s.effect(at, t - NOW); s.effect(at, t - NOW - 0.25, C.fireLight);
  },
};
