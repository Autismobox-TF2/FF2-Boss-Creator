// The boss loses a life
import { COLORS as C, during, land, part, shake } from '../kit.js';
import { heart } from '../things.js';

export default {
  seconds: 4.2, still: 2.2,
  draw(s, t) {
    const HIT = 1.4, NOW = 1.8;
    s.boss([2.5 + shake(t - HIT), 1.7], { arms: during(t, HIT, 2.6) }, { squash: land(t - HIT), tint: [C.red, during(t, HIT, HIT + 0.3, 0.1) * 0.4] });
    s.rocket([5.7, 1.7, 0.7], [2.8, 1.75, 0.7], t, 0.8, HIT);
    [2.22, 2.78].forEach((x, n) => { const p = n ? part(t, HIT + 0.05, HIT + 0.6) : 0; s.thing([x, 1.7, 1.72], b => heart(b, n && t > HIT ? C.metalDark : C.red), { front: 4, size: 1.4, squash: n ? land(t - HIT) : 0 }); if (p > 0 && p < 1) for (const w of [-1, 1]) s.thing([x + w * p * 0.3, 1.7, 1.72 + p * (1 - p) * 1.5 - p * 0.4], b => { b.c.save(); b.c.beginPath(); b.c.rect(w < 0 ? -0.3 : 0, -0.3, 0.3, 0.6); b.c.clip(); heart(b); b.c.restore(); }, { front: 5, size: 1.4, turn: w * p, alpha: 1 - part(p, 0.6, 1) }); });
    s.effect([2.5, 1.7], t - NOW);
  },
};
