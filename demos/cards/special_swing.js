// Every attack of the boss counts, also one that misses
import { COLORS as C, during, land, mix } from '../kit.js';
import { axe } from '../things.js';

export default {
  seconds: 4, still: 1,
  draw(s, t) {
    const HITS = [0.8, 1.7, 2.6], hit = HITS.reduce((m, h) => m + during(t, h - 0.12, h + 0.15, 0.12), 0), last = Math.min(...HITS.map(h => t - h).filter(v => v > -0.05), 9);
    s.boss([2.2, 1.7], { look: 0.8, reach: hit, hold: b => b.at(0, 0, axe, { size: 1.3 }), aim: mix(-1, 0.2, hit) }, { front: 0.1, squash: HITS.reduce((m, h) => m + land(t - h) * 0.4, 0) });
    if (last < 0.25) s.thing([2.7, 1.8, 0.75], b => { b.c.beginPath(); b.c.arc(0, 0, 0.75, -1, 0.5); b.c.lineWidth = 0.08; b.c.strokeStyle = C.white; b.c.stroke(); }, { alpha: 1 - Math.max(0, last) / 0.25, front: 1 });
    HITS.forEach(h => s.effect([2.2, 1.7], t - h));
  },
};
