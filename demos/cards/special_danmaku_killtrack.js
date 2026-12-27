// The boss's kills are counted, and the count goes on in the next round
import { COLORS as C, during, go, land, mix, wave } from '../kit.js';
import { skull } from '../things.js';

export default {
  seconds: 5.4, still: 4,
  draw(s, t) {
    // Every skull is a kill. The curtain is the end of the round
    const HITS = [0.8, 1.7], NEXT = 2.9, HIT3 = 4.1, n = HITS.filter(h => t >= h + 0.2).length + (t >= HIT3 + 0.2), hits = [...HITS, HIT3], hit = hits.reduce((m, h) => Math.max(m, during(t, h - 0.12, h + 0.12, 0.12)), 0), shut = go(t, 2.4, NEXT) * (1 - go(t, NEXT + 0.15, 3.5));
    s.boss([1.5, 1.7], { look: 0.8, reach: hit }, { front: 0.1 });
    if (t < NEXT) HITS.forEach((h, i) => s.fling([i ? mix(4.6, 2.8, go(t, 1, 1.5)) : 2.8, 1.7], { kind: i ? 'scout' : 'soldier', look: -0.8, step: i && t > 1 && t < 1.5 ? wave(t, 0.3) : 0 }, t - h)); else s.fling([2.8, 1.7], { kind: 'pyro', look: -0.8 }, t - HIT3);
    s.screen(b => { b.box(0, 0, 480, 256 * shut, C.redDark, 0); if (shut > 0.02) b.box(0, 256 * shut - 10, 480, 10, C.gold, 0); for (let i = 0; i < 3; i++) b.at(40 + i * 46, 34, i < n ? skull : c => skull(c, C.metalDark), { size: 90 * (1 + (i < 2 ? land(t - HITS[i] - 0.2) : land(t - HIT3 - 0.2)) * 1.2) }); });
  },
};
