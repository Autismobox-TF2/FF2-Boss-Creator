// The boss hurts a player
import { COLORS as C, during, go, mix } from '../kit.js';
import { axe } from '../things.js';

export default {
  seconds: 4, still: 1.3,
  draw(s, t) {
    const HITS = [0.9, 2.2], hit = HITS.reduce((m, h) => m + during(t, h - 0.12, h + 0.15, 0.12), 0);
    s.boss([1.7, 1.7], { look: 0.8, reach: hit, hold: axe, aim: mix(-1.5, 0.25, hit) }, { front: 0.1 });
    s.hurt([3.1, 1.7], { kind: 'heavy' }, HITS.map(h => t - h));
    s.bar([3.1, 1.7], 1 - go(t, 0.9, 1) * 0.3 - go(t, 2.2, 2.3) * 0.3, C.heal, 1.15);
    HITS.forEach(h => s.effect([3.1, 1.7], t - h - 0.15));
  },
};
