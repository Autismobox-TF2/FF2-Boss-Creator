// Every use does the next thing in the list
import { COLORS as C, during, land } from '../kit.js';
import { bolt, boxes, heart, snow } from '../things.js';

export default {
  seconds: 5.2, still: 2.6,
  draw(s, t) {
    const AT = [0.8, 2.1, 3.4], n = AT.filter(v => t >= v).length - 1, SIGN = [bolt, snow, heart], colors = [C.fireLight, C.ice, C.red];
    s.boss([1.4, 1.7], { look: 0.5, arms: Math.max(...AT.map(v => during(t, v - 0.2, v + 0.35, 0.2))) }, { squash: AT.reduce((m, v) => m + land(t - v), 0) });
    s.thing([3.5, 1.7, 0.6], b => boxes(b, SIGN, n, { size: 0.72 }), { squash: AT.reduce((m, v) => m + land(t - v) * 0.4, 0) });
    AT.forEach((v, i) => { s.effect([1.4, 1.7], t - v, colors[i]); s.sign([1.4, 1.7], SIGN[i], t - v, { long: 1, size: 1.6 }); });
  },
};
