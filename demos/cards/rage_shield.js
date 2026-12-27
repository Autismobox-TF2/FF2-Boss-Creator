// A shield stops the bullets that hit the boss
import { COLORS as C, during, go, land, mix, part } from '../kit.js';
import { leftward, minigun } from '../things.js';

export default {
  seconds: 4.6, still: 2,
  draw(s, t) {
    const UP = 0.9, SHOTS = [1.4, 1.8, 2.2, 2.6, 3], on = during(t, UP, 3.7, 0.2);
    s.boss([1.4, 1.7], { look: 0.8, arms: during(t, 0.5, 1.2) }, { squash: land(t - UP) * 0.5 });
    const last = Math.min(...SHOTS.map(h => t - h).filter(v => v >= 0), 9);
    s.thing([1.4, 1.75, 0.65], b => { b.circle(0, 0, 0.95, C.ice); }, { alpha: on * (0.32 + 0.4 * (1 - part(last, 0, 0.25))), front: 0.4, size: go(t, UP - 0.1, UP + 0.2, 0.5, 1) + land(last) * 0.15 });
    s.man([4.4, 1.7], { kind: 'heavy', look: -0.8, reach: 1, hold: leftward(minigun) });
    for (const h of SHOTS) { const p = part(t, h - 0.25, h); if (p > 0 && p < 1) s.thing([mix(4, 2.35, p), 1.7, 0.55], b => b.line([[0, 0], [0.16, 0]], 0.045, C.fireLight)); s.crumbs([2.35, 1.75, 0.55], t - h, [C.iceDark, C.fireLight], { spread: 0.45, seed: h * 7 }); }
  },
};
