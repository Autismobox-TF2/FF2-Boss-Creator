// One card starts a whole row of others, one after another
import { COLORS as C, during, land, mix, part } from '../kit.js';
import { bolt, boxes, heart, snow } from '../things.js';

export default {
  seconds: 4, still: 1.7,
  draw(s, t) {
    const NOW = 1, X = [2.4, 3.3, 4.2], SIGN = [bolt, snow, heart];
    s.boss([1, 1.7], { look: 0.8, arms: during(t, 0.5, 1.2) }, { squash: land(t - 0.8) });
    s.effect([1, 1.7], t - 0.8);
    s.beam([1.7, 1.7, 0.6], [mix(1.7, 4.2, part(t, NOW, NOW + 1)), 1.7, 0.6], t > NOW ? 0.08 : 0, C.fire, C.fireLight, 1 - part(t, 3.2, 3.5), -0.5);
    X.forEach((x, n) => { const from = NOW + 0.25 + n * 0.36, on = t >= from && t < 3.4; s.thing([x, 1.7, 0.6], b => boxes(b, [SIGN[n]], on ? 0 : -1, { size: 0.68 }), { squash: land(t - from) }); s.crumbs([x, 1.7, 0.6], t - from, [C.fire, C.fireLight], { seed: n + 1 }); });
  },
};
