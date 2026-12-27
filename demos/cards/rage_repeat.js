// The same happens three times in a row
import { during, land } from '../kit.js';
import { bolt, boxes } from '../things.js';

export default {
  seconds: 4.2, still: 1.8,
  draw(s, t) {
    const AT = [0.9, 1.7, 2.5];
    s.boss([1.6, 1.7], { look: 0.5, arms: Math.max(...AT.map(v => during(t, v - 0.1, v + 0.25, 0.15))) }, { squash: AT.reduce((m, v) => m + land(t - v), 0) });
    AT.forEach((v, n) => { s.effect([1.6, 1.7], t - v); s.thing([3 + n * 0.75, 1.7, 0.6], b => boxes(b, [bolt], t >= v ? 0 : -1, { size: 0.64 }), { squash: land(t - v) }); });
  },
};
