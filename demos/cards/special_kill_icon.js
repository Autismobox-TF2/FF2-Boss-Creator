// The kill feed shows another weapon
import { COLORS as C, during, go, mix, wave } from '../kit.js';
import { axe, bat } from '../things.js';

export default {
  seconds: 4.6, still: 1.3,
  draw(s, t) {
    const HITS = [0.9, 2.9], hit = HITS.reduce((m, h) => m + during(t, h - 0.12, h + 0.15, 0.12), 0);
    s.boss([1.7, 1.8], { look: 0.8, reach: hit, hold: bat, aim: mix(-1.5, 0.25, hit) }, { front: 0.1 });
    if (t < 1.6) s.fling([3, 1.8], { kind: 'soldier', look: -0.8 }, t - HITS[0]); else s.fling([mix(4.9, 3, go(t, 1.7, 2.5)), 1.8], { kind: 'pyro', look: -0.8, step: t < 2.5 ? wave(t, 0.3) : 0 }, t - HITS[1]);
    s.screen(b => HITS.forEach((h, n) => { const p = go(t, h + 0.05, h + 0.25); if (p > 0) b.at(480 - 176 * p + 80, 28 + n * 40, c => { c.box(-80, -16, 170, 32, C.white, 6).line([[-66, 0], [-34, 0]], 11, C.blu).line([[46, 0], [78, 0]], 11, C.red); c.at(-14, n ? 4 : 0, n ? axe : bat, { size: n ? 62 : 70 }); }, {}); }));
  },
};
