// The boss picks one from a list, and their rage does that
import { COLORS as C, during, land } from '../kit.js';
import { bolt, boxes, heart, key, snow } from '../things.js';

export default {
  seconds: 5, still: 2.6,
  draw(s, t) {
    const STEP = [0.8, 1.5], USE = 2.6, n = STEP.filter(v => t >= v).length, list = [bolt, snow, heart];
    s.boss([1.3, 1.6], { look: 0.6, arms: during(t, USE - 0.3, 3.6) }, { squash: land(t - USE), tint: [C.heal, during(t, USE, 3.8) * 0.2] });
    s.thing([3.6, 1.7, 0.6], b => boxes(b, list, n, { size: 0.7 }), { squash: STEP.reduce((m, v) => m + land(t - v) * 0.3, 0) + land(t - USE) });
    { const down = Math.max(...STEP.map(v => during(t, v - 0.08, v + 0.1, 0.08))); s.thing([3.6, 2.7], b => key(b, down, down > 0.5 ? C.fireLight : C.white), { size: 1.4 }); }
    s.effect([1.3, 1.6], t - USE); s.heal([1.3, 1.6], t - USE - 0.15, 1);
  },
};
