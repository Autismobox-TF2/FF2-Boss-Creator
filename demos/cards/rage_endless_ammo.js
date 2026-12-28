// A player shoots on and on, and the ammo stays full
import { COLORS as C, land } from '../kit.js';
import { launcher } from '../things.js';

export default {
  seconds: 4.6, still: 2,
  draw(s, t) {
    const SHOTS = [1, 1.5, 2, 2.5, 3, 3.5], last = Math.min(...SHOTS.map(h => t - h).filter(v => v >= 0), 9);
    s.effect([1.2, 1.7], t - 0.4);
    s.man([1.2, 1.7], { kind: 'soldier', look: 0.8, reach: 1, hold: launcher }, { squash: land(last) * 0.4 });
    for (const [n, h] of SHOTS.entries()) s.rocket([1.8, 1.7, 0.55], [4.5, 1.2 + (n % 3) * 0.5, 0.2], t, h, h + 0.6, { blast: 0.8, seed: n + 1 });
    s.thing([1.2, 1.7, 1.45], b => { for (let i = 0; i < 4; i++) b.box(-0.34 + i * 0.18, -0.16, 0.13, 0.26, i === 3 && last < 0.12 ? C.dark : C.red, 0.05); }, { front: 4, squash: land(last - 0.12) * 0.5 });
  },
};
