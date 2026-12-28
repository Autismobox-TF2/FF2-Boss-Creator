// A player has another weapon after every shot
import { COLORS as C, land, mix, part } from '../kit.js';
import { boxes, gun, launcher, shovel } from '../things.js';

export default {
  seconds: 4.6, still: 1.6,
  draw(s, t) {
    const SHOTS = [1.1, 2.1, 3.1], n = SHOTS.filter(h => t > h + 0.25).length % 3, ALL = [launcher, gun, shovel];
    s.effect([1.5, 1.7], t - 0.4);
    s.man([1.5, 1.7], { kind: 'soldier', look: 0.8, reach: 1, hold: ALL[n] }, { squash: SHOTS.reduce((sum, h) => sum + land(t - h - 0.25) * 0.6, 0) });
    s.rocket([2.1, 1.7, 0.55], [4.6, 1.7, 0.5], t, 1.1, 1.6, { blast: 0.6 });
    for (const i of [0, 1, 2]) { const p = part(t, 2.1, 2.45); if (p > 0 && p < 1) s.thing([mix(2, 4.7, p), 1.7, 0.5 + (i - 1) * p * 0.3], b => b.line([[0, 0], [0.12, 0]], 0.045, C.fireLight)); }
    s.thing([1.5, 1.7, 1.55], b => boxes(b, ALL.map(w => c => c.at(-0.1, 0, w, { size: 0.55 })), n), { front: 4 });
  },
};
