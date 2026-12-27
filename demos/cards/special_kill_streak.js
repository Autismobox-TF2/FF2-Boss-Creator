// The boss kills three players in a short time
import { COLORS as C, during, go, land, wave } from '../kit.js';
import { skull } from '../things.js';

export default {
  seconds: 4.8, still: 2.7,
  draw(s, t) {
    const HITS = [0.8, 1.5, 2.2], NOW = 2.6, X = [2.2, 3.1, 4], x = 0.9 + go(t, 0.95, 1.3) * 0.9 + go(t, 1.65, 2) * 0.9;
    s.boss([x, 1.8], { look: 0.8, reach: HITS.reduce((m, h) => m + during(t, h - 0.12, h + 0.12, 0.12), 0), arms: during(t, NOW, 3.8), step: (t > 0.95 && t < 1.3) || (t > 1.65 && t < 2) ? wave(t, 0.3) : 0 }, { front: 0.1, squash: land(t - NOW) });
    X.forEach((px, n) => s.fling([px, 1.8], { kind: ['soldier', 'scout', 'medic'][n], look: -0.8, arms: n ? go(t, HITS[n - 1], HITS[n - 1] + 0.2) : 0 }, t - HITS[n]));
    for (let i = 0; i < 3; i++) s.thing([1.95 + i * 0.55, 0.5, 1.15], b => skull(b, t >= HITS[i] ? C.white : C.metalDark), { front: -1, size: 1.4, squash: land(t - HITS[i]) });
    s.effect([x, 1.8], t - NOW);
  },
};
