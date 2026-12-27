// Holding a button turns a condition on, and uses up rage
import { COLORS as C, chance, during, land, part, star } from '../kit.js';
import { mouse } from '../things.js';

export default {
  seconds: 4.6, still: 2.2,
  draw(s, t) {
    const on = during(t, 1, 3.2, 0.12), full = 0.9 - part(t, 1, 3.2) * 0.65;
    s.boss([2, 1.6], { arms: on * 0.4, look: 0.5 }, { outline: on > 0.5 ? C.ice : null, tint: [C.iceDark, on * 0.4], squash: land(t - 1.05) + land(t - 3.25) * 0.4 });
    s.bar([2, 1.6], full, C.fire, 1.65, 1, 1.4);
    s.thing([4, 1.9], b => mouse(b, 1, on > 0.5), { size: 2.2, front: 1, squash: land(t - 1) * 0.6 });
    if (on > 0.5) for (const i of [0, 1, 2]) { const p = (t * 1.4 + i / 3) % 1; s.thing([2 + (chance(i + 3) - 0.5) * 0.9, 1.6, 0.3 + p], b => star(b, 0.06, C.iceDark), { alpha: 1 - p, front: 0.5 }); }
  },
};
