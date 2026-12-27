// Buildings lose a part of their ammo and metal
import { COLORS as C, during, go, land, part, sentry } from '../kit.js';
import { dispenser } from '../things.js';

export default {
  seconds: 3.8, still: 1.7,
  draw(s, t) {
    s.boss([0.8, 1.7], { look: 0.8, arms: during(t, 0.4, 1) }, { squash: land(t - 0.75) * 0.6 });
    s.ring([0.8, 1.7], go(t, 0.8, 1.3) * 3.4, C.gold, 1 - part(t, 1, 1.5));
    [[2.7, 1.1, sentry, 1.1], [3.9, 1.9, dispenser, 1.2]].forEach(([x, y, what, h]) => {
      s.thing([x, y], b => what(b, { aim: 2.8 }), { shadow: 0.36, squash: land(t - h) });
      for (let i = 0; i < 9; i++) { const p = part(t, h + i * 0.05, h + 0.55 + i * 0.05), a = i * 0.7; if (p > 0 && p < 1) s.thing([x + Math.cos(a) * 0.7 * p, y + Math.sin(a) * 0.6 * p, 0.6 + 1.6 * p * (1 - p) - 0.6 * p], b => b.line([[-0.05, 0], [0.05, 0]], 0.06, C.gold), { turn: p * 8, front: 0.3 }); }
      s.bar([x, y], 1 - go(t, h, h + 0.5) * 0.55, C.gold, 1.15);
    });
  },
};
