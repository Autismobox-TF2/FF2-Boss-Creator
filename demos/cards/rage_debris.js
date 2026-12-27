// The boss throws up a stream of rocks that rain on the players
import { chance, during, mix, part, wave } from '../kit.js';
import { rock } from '../things.js';

export default {
  seconds: 4.4, still: 1.8,
  draw(s, t) {
    const throwing = during(t, 0.6, 2.8, 0.25);
    s.boss([0.8, 1.7], { look: 0.8, crouch: 0.4 * throwing, left: throwing * (0.5 + wave(t, 0.24, 0.5)), right: throwing * (0.5 - wave(t, 0.24, 0.5)) });
    for (let i = 0; i < 22; i++) {
      const from = 0.8 + i * 0.1, p = part(t, from, from + 0.75), x = 2 + chance(i) * 2.9, y = 0.8 + chance(i + 60) * 1.8;
      if (p > 0 && p < 1) s.thing([mix(1.2, x, p), mix(1.7, y, p), 0.4 * (1 - p) + 6.2 * (0.6 + chance(i + 9) * 0.5) * p * (1 - p)], b => rock(b, 0.09 + chance(i + 5) * 0.09), { turn: p * 7, shadow: 0.12 });
      s.crumbs([x, y], t - from - 0.75, ['#9c968c', '#7b756c'], { seed: i, spread: 0.3, count: 5 });
    }
    s.hurt([2.9, 1.2], { kind: 'soldier' }, [1.7, 2.2, 2.8].map(h => t - h));
    s.hurt([4, 2.1], { kind: 'pyro' }, [1.9, 2.5, 3].map(h => t - h));
  },
};
