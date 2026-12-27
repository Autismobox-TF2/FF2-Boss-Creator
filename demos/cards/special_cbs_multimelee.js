// Every kill gives the boss another melee weapon
import { COLORS as C, during, go, land, mix, wave } from '../kit.js';
import { axe, bat, sword, wrench } from '../things.js';

export default {
  seconds: 4.8, still: 1.4,
  draw(s, t) {
    const HITS = [1, 2.2, 3.4], W = [axe, sword, bat, wrench], n = HITS.filter(h => t >= h + 0.35).length, hit = HITS.reduce((m, h) => Math.max(m, during(t, h - 0.12, h + 0.12, 0.12)), 0);
    s.boss([1.7, 1.7], { look: 0.8, reach: hit, hold: b => b.at(0, 0, W[n], { size: 1.35 }), aim: mix(-0.9, 0.1, hit) }, { front: 0.1, squash: HITS.reduce((m, h) => m + land(t - h - 0.35), 0) * 0.6 });
    HITS.forEach((h, i) => { const from = i ? HITS[i - 1] + 0.3 : -1; if (t > from) s.fling([mix(4.8, 3.1, i ? go(t, from, h - 0.2) : go(t, 0.1, 0.8)), 1.7], { kind: ['soldier', 'scout', 'medic'][i], look: -0.8, step: t < h - 0.2 ? wave(t, 0.3) : 0 }, t - h); });
    HITS.forEach(h => s.crumbs([2.2, 1.8, 0.6], t - h - 0.35, [C.white, C.fireLight], { spread: 0.5 }));
  },
};
