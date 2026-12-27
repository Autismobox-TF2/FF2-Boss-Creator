// Spells that each cost their own kind of mana
import { COLORS as C, during, go, land, mix, part } from '../kit.js';
import { bolt, boxes, heart, ice, snow } from '../things.js';

export default {
  seconds: 5, still: 1.4,
  draw(s, t) {
    const USE = [1.1, 2.7], a = 0.9 - go(t, 1.1, 1.3) * 0.5 + part(t, 1.5, 4.8) * 0.2, c = 0.85 - go(t, 2.7, 2.9) * 0.55 + part(t, 3.1, 4.8) * 0.15;
    s.boss([1.3, 1.6], { look: 0.8, reach: USE.reduce((m, v) => m + during(t, v - 0.25, v + 0.2, 0.2), 0) }, { squash: USE.reduce((m, v) => m + land(t - v) * 0.6, 0) });
    s.bar([1.3, 1.6], a, C.iceDark, 1.78, 1, 1.4); s.bar([1.3, 1.6], c, C.purple, 1.56, 1, 1.4);
    s.thing([2.5, 2.75], b => boxes(b, [snow, bolt, heart], t < 1.9 ? 0 : 1, { size: 0.55 }), { front: 3 });
    const cold = t > 1.4 && t < 2.3; s.man([4.2, 1.6], { kind: 'pyro', look: -0.8, arms: during(t, 2.7, 3.5) }, { tint: [C.ice, cold ? 0.6 : 0], squash: land(t - 2.75) }); if (cold) s.thing([4.2, 1.6], ice, { front: 0.1, squash: land(t - 1.4) });
    { const p = part(t, 1.1, 1.4); if (p > 0 && p < 1) s.thing([mix(2.3, 4, p), 1.6, 0.7], snow, { size: 1.2, turn: p * 6 }); } s.crumbs([4.2, 1.6, 0.5], t - 2.3, [C.white, C.ice], { spread: 0.9 });
    if (t > 2.7 && t < 3.2) s.zap([2.2, 1.6, 0.8], [4.1, 1.6, 0.6], t, 3);
  },
};
