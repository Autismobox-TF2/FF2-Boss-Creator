// The boss fires one rocket after another out of its fists, without a weapon
import { during } from '../kit.js';

export default {
  seconds: 3.4, still: 1.5,
  draw(s, t) {
    const SHOTS = [0.7, 1.1, 1.5, 1.9, 2.3], blow = n => SHOTS.reduce((m, h, i) => Math.max(m, i % 2 === n ? during(t, h - 0.12, h + 0.12, 0.1) : 0), 0);
    s.boss([0.8, 1.7], { look: 0.8, reach: Math.max(blow(0), blow(1) * 0.55) });
    SHOTS.forEach((h, n) => s.rocket([1.75, 1.7, 0.8], [[4.3, 1.1, 0.4], [3.9, 2.3, 0.4], [4.6, 1.5, 0.1], [4.1, 0.6, 0.1], [4.6, 2.3, 0.1]][n], t, h, h + 0.5, { seed: n + 1 }));
    s.fling([4.3, 1.1], { kind: 'heavy', look: -0.8 }, t - 1.2);
    s.fling([3.9, 2.3], { kind: 'medic', look: -0.8 }, t - 1.6);
  },
};
