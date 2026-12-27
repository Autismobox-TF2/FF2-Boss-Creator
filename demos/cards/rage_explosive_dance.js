// The boss taunts, while explosions go off all around
import { chance, during, wave } from '../kit.js';

export default {
  seconds: 4, still: 1.7,
  draw(s, t) {
    const on = during(t, 0.4, 3.1, 0.3);
    s.boss([2.5, 1.7, Math.abs(wave(t, 0.8, 0.12)) * on], { left: on * (0.5 + wave(t, 0.8, 0.5)), right: on * (0.5 - wave(t, 0.8, 0.5)), look: wave(t, 0.8, 0.7) * on });
    s.fling([4.1, 1.2], { kind: 'soldier', look: -0.8 }, t - 1.6);
    s.fling([0.9, 2.2], { kind: 'heavy', look: 0.8 }, t - 2.2, -1);
    for (let i = 0; i < 16; i++) { const a = i * 2.4; s.explosion([2.5 + Math.cos(a) * (1.4 + chance(i) * 0.5), 1.6 + Math.sin(a) * 0.95, 0.1], t - 0.8 - i * 0.15, 1, i + 1); }
  },
};
