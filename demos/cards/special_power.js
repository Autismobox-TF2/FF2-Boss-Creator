// Every dead player makes the boss more powerful
import { COLORS as C, during, ease, go, land, mix, part } from '../kit.js';

export default {
  seconds: 5, still: 3.4,
  draw(s, t) {
    const OUT = [0.9, 1.9, 2.9], n = OUT.reduce((m, v) => m + go(t, v + 0.4, v + 0.7), 0);
    s.boss([1.4, 1.7], { look: 0.8, arms: during(t, 3.4, 4.4) }, { size: 1 + n * 0.07, outline: t > 3.5 ? C.purple : null, squash: OUT.reduce((m, v) => m + land(t - v - 0.6) * 0.7, 0) });
    s.bar([1.4, 1.7], 0.05 + n * 0.31, C.purple, 1.95, 1, 1.5);
    [[3, 1, 'soldier'], [4.2, 1.7, 'heavy'], [3.1, 2.5, 'scout']].forEach(([x, y, kind], i) => { s.fling([x, y], { kind, look: -0.8 }, t - OUT[i]); const p = part(t, OUT[i] + 0.1, OUT[i] + 0.6); if (p > 0 && p < 1) s.thing([mix(x, 1.4, ease(p)), mix(y, 1.75, p), 0.5 + Math.sin(p * 3.14) * 0.5], b => b.circle(0, 0, 0.15, C.purple).circle(0, 0, 0.08, C.white), { front: 2 }); });
    s.effect([1.4, 1.7], t - 3.5, C.purple);
  },
};
