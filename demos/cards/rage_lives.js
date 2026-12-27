// The boss gets another life
import { COLORS as C, during, ease, land, mix, part } from '../kit.js';
import { heart } from '../things.js';

export default {
  seconds: 3.6, still: 1.7,
  draw(s, t) {
    const NOW = 1.3, p = part(t, 0.7, NOW);
    s.boss([2.5, 1.7], { arms: during(t, 0.5, 2) }, { squash: land(t - NOW) * 0.6 });
    if (p > 0 && p < 1) s.thing([mix(1.4, 2.78, ease(p)), 1.7, mix(0.4, 1.72, p) + Math.sin(p * 3.14) * 0.3], heart, { front: 5, size: 1.4 });
    [2.22, 2.78].forEach((x, n) => { if (!n || t >= NOW) s.thing([x, 1.7, 1.72], heart, { front: 5, size: 1.4, squash: n ? land(t - NOW) : 0 }); else s.thing([x, 1.7, 1.72], b => heart(b, C.metalDark), { front: 4, size: 1.4 }); });
    s.crumbs([2.78, 1.7, 1.72], t - NOW, [C.red, C.fireLight], { spread: 0.5 });
    s.effect([2.5, 1.7], t - NOW, C.red);
  },
};
