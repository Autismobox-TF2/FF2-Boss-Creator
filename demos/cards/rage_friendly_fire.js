// Teammates can suddenly hurt each other
import { COLORS as C, during, go, land, mix, part } from '../kit.js';
import { gun } from '../things.js';

export default {
  seconds: 4.2, still: 2.1,
  draw(s, t) {
    const on = during(t, 0.9, 3.2), HITS = [1.4, 1.9, 2.4, 2.9];
    s.boss([0.8, 1.7], { look: 0.8, arms: during(t, 0.4, 1) }, { squash: land(t - 0.75) * 0.6 });
    if (t < 3.1) for (const h of [0.5, ...HITS]) { const p = part(t, h - 0.25, h); if (p > 0 && p < 1) s.thing([mix(2.95, 3.95, p), 1.7, 0.52], b => b.line([[0, 0], [0.12, 0]], 0.04, C.fireLight), { front: 0.4 }); }
    s.crumbs([4, 1.7, 0.5], t - 0.5, C.metalLight, { spread: 0.3 });
    s.man([2.5, 1.7], { kind: 'engineer', look: 0.8, reach: 1, hold: gun });
    s.hurt([4.2, 1.7], { kind: 'soldier' }, HITS.map(h => t - h));
    s.bar([4.2, 1.7], 1 - HITS.reduce((m, h) => m + 0.2 * go(t, h, h + 0.12), 0), C.heal, 1.2, 1);
  },
};
