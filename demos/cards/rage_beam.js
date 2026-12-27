// After a moment a beam comes from the boss's eyes and burns everyone in its way
import { COLORS as C, during, land, part } from '../kit.js';

export default {
  seconds: 4.2, still: 2.2,
  draw(s, t) {
    const on = during(t, 1.3, 3.1, 0.12), charge = part(t, 0.4, 1.3) * (t < 1.3);
    s.boss([0.8, 1.7], { look: 0.8, arms: 0.1 + on * 0.1 }, { squash: land(t - 1.35) * 0.5 });
    for (const x of [0.86, 0.99]) { if (charge) s.thing([x, 1.7, 1.07], b => b.circle(0, 0, 0.03 + charge * 0.05, C.red), { front: 2 }); s.beam([x, 1.7, 1.07], [5.4, 1.75, 0.55], 0.13 * on, C.red, '#ffc9b8', 1, 2); }
    [[2.7, 'soldier'], [3.6, 'medic'], [4.4, 'scout']].forEach(([x, kind], n) => s.hurt([x, 1.75], { kind }, [1.4, 1.75, 2.1, 2.45, 2.8].map(h => t - h - n * 0.08)));
  },
};
