// A spear of lightning shocks and slows down an enemy
import { COLORS as C, during, go, land, mix, part, wave } from '../kit.js';

export default {
  seconds: 4.2, still: 1.55,
  draw(s, t) {
    const SHOT = 1.2, HIT = 1.7, p = part(t, SHOT, HIT), spear = b => b.shape([[-0.5, -0.02], [-0.15, -0.09], [-0.1, -0.03], [0.5, 0], [0.1, 0.08], [0.05, 0.02]], C.fire, 0.03).shape([[-0.4, -0.02], [-0.13, -0.06], [-0.08, -0.02], [0.4, 0], [0.1, 0.05], [0.05, 0.01]], C.fireLight, 0.015);
    s.man([1, 1.7], { kind: 'soldier', look: 0.8, right: t < SHOT ? go(t, 0.4, 0.7) : 1 - part(t, SHOT, SHOT + 0.1), reach: during(t, SHOT, 1.6, 0.1) }, { squash: land(t - SHOT) * 0.4 });
    if (t > 0.7 && t < SHOT) s.thing([1.35, 1.7, 1.05 + wave(t, 0.2, 0.02)], spear, { front: 1, size: go(t, 0.7, 0.95, 0.2, 1) });
    if (p > 0 && p < 1) s.thing([mix(1.6, 3.6, p), 1.7, 0.65], spear, { front: 1 });
    const TICKS = [0, 0.18, 0.36, 0.54, 0.72].map(v => t - HIT - v), on = t > HIT && t < HIT + 0.95;
    s.hurt([3.9, 1.7], { kind: 'heavy', team: 'blu' }, TICKS, { tint: [C.fireLight, on ? 0.35 : 0] });
    if (on) for (const i of [0, 1, 2]) s.zap([3.55, 1.8, 0.2 + i * 0.3], [4.25, 1.8, 0.35 + i * 0.25], t, i, 0.07, C.fire, C.fireLight);
    s.bar([3.9, 1.7], 1 - TICKS.filter(v => v > 0).length * 0.12, C.heal, 1.35);
  },
};
