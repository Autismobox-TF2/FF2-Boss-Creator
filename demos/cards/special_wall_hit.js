// Every melee hit on a wall takes the boss higher
import { during, go, land, mix, wave } from '../kit.js';
import { axe, wall } from '../things.js';

export default {
  unit: 60, seconds: 4.2, still: 1.9,
  draw(s, t) {
    const HITS = [0.8, 1.35, 1.9], top = 2.45, z = HITS.reduce((m, h) => m + 0.45 * go(t, h, h + 0.3), 0) + 0.25 * go(t, top, top + 0.25) - 0.25 * go(t, top + 0.25, top + 0.5) , over = go(t, top, top + 0.5), last = HITS.findLast(h => t >= h - 0.12) ?? 9;
    s.thing([3.6, 1.7], b => wall(b, 1.7, 1.35));
    s.boss([mix(2.35, 3.6, over) - (1 - go(t, 0.2, 0.6)) * 1.3, 1.75, z], { look: 0.8, reach: during(t, last - 0.12, last + 0.1, 0.1), hold: axe, step: t > 0.2 && t < 0.6 ? wave(t, 0.3) : 0, aim: -0.3 }, { front: 0.4, squash: -HITS.reduce((m, h) => m + land(t - h) * 0.5, 0) + land(t - top - 0.5) });
    HITS.forEach((h, n) => s.crumbs([2.8, 1.8, 0.8 + n * 0.45], t - h, ['#8d4a32', '#743a26'], { seed: n + 2, spread: 0.5, size: 0.05 }));
  },
};
