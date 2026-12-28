// A player coughs, and that infects the enemy nearby
import { COLORS as C, chance, part } from '../kit.js';

export default {
  seconds: 5, still: 1.4,
  draw(s, t) {
    const A = [1, 1.3, 2.4, 2.7], B = [2, 2.3, 3.5, 3.8], cloud = (x, way, hits) => { for (const h of hits) { const p = part(t, h, h + 0.6); if (p > 0 && p < 1) for (let i = 0; i < 6; i++) s.thing([x + way * (0.2 + p * (0.5 + chance(i) * 0.6)), 1.7, 0.75 + (chance(i + 9) - 0.5) * p * 0.7], b => b.circle(0, 0, 0.05 + p * 0.09, i % 2 ? C.heal : C.healDark), { alpha: (1 - p) * 0.9, front: 0.5 }); } };
    s.effect([1.8, 1.7], t - 0.4);
    s.hurt([1.8, 1.7], { kind: 'soldier', look: 0.8 }, A.map(h => t - h), { tint: [C.heal, 0.25 * part(t, 0.5, 0.8)] });
    s.hurt([3.2, 1.7], { kind: 'heavy', team: 'blu', look: -0.8 }, B.map(h => t - h), { tint: [C.heal, 0.25 * part(t, 1.5, 1.8)] });
    cloud(1.8, 1, A); cloud(3.2, -1, B);
  },
};
