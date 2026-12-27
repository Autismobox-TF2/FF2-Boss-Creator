// Only the next hit of the boss does something extra
import { COLORS as C, during, land, mix, wave } from '../kit.js';

export default {
  seconds: 4.8, still: 1,
  draw(s, t) {
    const NOW = 0.9, HITS = [2, 3.2], on = t >= NOW && t < HITS[0], hit = HITS.reduce((m, h) => m + during(t, h - 0.12, h + 0.15, 0.12), 0);
    s.boss([1.6, 1.7], { look: 0.8, reach: Math.max(hit, on ? 0.25 : 0), left: during(t, 0.5, 1.3) }, { front: 0.1, squash: land(t - NOW) });
    if (t >= NOW - 0.1 && t < HITS[0]) { const r = Math.max(hit, 0.25); s.thing([1.6 + mix(0.42, 0.86, r), 1.8, mix(0.46, 0.8, r)], b => b.circle(0, 0, 0.2 + wave(t, 0.4, 0.02), C.fire).circle(0, 0, 0.13, C.fireLight), { front: 0.3, squash: land(t - NOW) }); }
    s.hurt([3, 1.7], { kind: 'heavy' }, HITS.map(h => t - h));
    s.effect([3, 1.7], t - HITS[0]); s.explosion([3, 1.8, 0.5], t - HITS[0], 1.2);
  },
};
