// Spells that each cost rage
import { COLORS as C, during, flame, go, land, mix, part } from '../kit.js';
import { bolt, boxes, snow } from '../things.js';

export default {
  seconds: 5, still: 1.3,
  draw(s, t) {
    const USE = [1.1, 2.8], n = t < 2 ? 0 : 1, full = 0.95 - go(t, 1.1, 1.3) * 0.35 - go(t, 2.8, 3) * 0.4;
    s.boss([1.3, 1.6], { look: 0.8, reach: USE.reduce((m, v) => m + during(t, v - 0.25, v + 0.2, 0.2), 0) }, { squash: USE.reduce((m, v) => m + land(t - v) * 0.6, 0) });
    s.bar([1.3, 1.6], full, C.fire, 1.6, 1, 1.4);
    s.thing([2.5, 2.75], b => boxes(b, [b2 => b2.at(0, 0.13, flame), bolt, snow], n, { size: 0.55 }), { front: 3 });
    s.man([4.2, 1.6], { kind: 'soldier', look: -0.8, arms: during(t, 1.4, 1.9) + during(t, 2.8, 3.5) }, { squash: land(t - 1.4) + land(t - 2.85) });
    { const p = part(t, 1.1, 1.4); if (p > 0 && p < 1) s.thing([mix(2.3, 4, p), 1.6, 0.7], b => b.circle(0, 0, 0.17, C.fire).circle(0, 0, 0.1, C.fireLight)); s.explosion([4.1, 1.6, 0.5], t - 1.4, 1); }
    if (t > 2.8 && t < 3.3) s.zap([2.2, 1.6, 0.8], [4.1, 1.6, 0.6], t, 3); s.crumbs([4.2, 1.6, 0.5], t - 2.85, [C.purple, C.white], { seed: 4 });
  },
};
