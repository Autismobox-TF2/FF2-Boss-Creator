// Beams of light shoot out to the left, the right and the sky
import { during, go, land, mix, wave } from '../kit.js';

export default {
  seconds: 3.8, still: 1.6,
  draw(s, t) {
    const on = during(t, 0.9, 2.5, 0.18), wide = 0.42 * on * (0.9 + wave(t, 0.2, 0.06)), GOLD = '#ffba01', LIGHT = '#fff0b8';
    s.boss([2.5, 1.6], { reach: go(t, 0.4, 0.8) * (1 - go(t, 2.6, 3)), reachLeft: go(t, 0.4, 0.8) * (1 - go(t, 2.6, 3)) }, { front: 0.5, squash: land(t - 0.9) * 0.6 });
    for (const to of [[-0.4, 1.6, 0.8], [5.4, 1.6, 0.8], [2.5, 1.6, 4]]) { const p = go(t, 0.9, 1.15); s.beam([2.5, 1.6, 0.8], [mix(2.5, to[0], p), 1.6, mix(0.8, to[2], p)], wide, GOLD, LIGHT, 1, 0.1); }
    s.hurt([0.8, 1.65], { kind: 'scout', look: 0.8 }, [1.1, 1.5, 1.9, 2.3].map(h => t - h));
    s.hurt([4.2, 1.65], { kind: 'demoman' }, [1.1, 1.5, 1.9, 2.3].map(h => t - h));
  },
};
