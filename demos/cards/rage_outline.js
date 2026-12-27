// Players behind a wall can be seen through it
import { COLORS as C, during, land, wave } from '../kit.js';
import { wall } from '../things.js';

export default {
  seconds: 4.4, still: 2,
  draw(s, t) {
    const on = during(t, 1, 3.4, 0.2), LOT = [[2.7, 1, 'soldier'], [3.4, 0.9, 'medic'], [4.1, 1, 'scout']];
    s.boss([0.9, 1.8], { look: 0.8, right: during(t, 0.5, 1.2) }, { squash: land(t - 1) * 0.6 });
    LOT.forEach(([x, y, kind], n) => { const px = x + wave(t + n, 2.2, 0.25); s.man([px, y], { kind, look: -0.6, step: wave(t + n, 0.5) }); if (on > 0) s.man([px, y], { kind, look: -0.6, step: wave(t + n, 0.5) }, { alpha: on, front: 1.4, outline: C.fireLight, tint: [C.red, 0.55], shadow: 0 }); });
    s.thing([3.4, 1.7], b => wall(b, 2.6, 1.15));
  },
};
