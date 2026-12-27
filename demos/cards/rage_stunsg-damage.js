// Buildings lose a part of their health
import { COLORS as C, during, go, land, part, sentry, shake } from '../kit.js';
import { dispenser } from '../things.js';

export default {
  seconds: 3.8, still: 1.6,
  draw(s, t) {
    s.boss([0.8, 1.7], { look: 0.8, arms: during(t, 0.4, 1) }, { squash: land(t - 0.75) * 0.6 });
    s.ring([0.8, 1.7], go(t, 0.8, 1.3) * 3.4, C.red, 1 - part(t, 1, 1.5));
    [[2.7, 1.1, sentry, 1.1], [3.9, 1.9, dispenser, 1.2]].forEach(([x, y, what, h], n) => {
      s.thing([x + shake(t - h, 0.4, 0.04), y], b => what(b, { aim: 2.8 }), { shadow: 0.36, squash: land(t - h), tint: [C.black, go(t, h, h + 0.3) * 0.25] });
      s.crumbs([x, y, 0.4], t - h, [C.red, C.metal, C.dark], { spread: 0.8, size: 0.06, seed: n });
      s.bar([x, y], 1 - go(t, h, h + 0.3) * 0.5, C.heal, 1.15);
      if (t > h) for (const i of [0, 1, 2]) { const p = (t * 0.9 + i / 3) % 1; s.thing([x + 0.1, y, 0.8 + p * 0.5], b => b.circle(0, 0, 0.06 + p * 0.08, C.smoke), { alpha: 0.7 * (1 - p), front: 0.2 }); }
    });
  },
};
