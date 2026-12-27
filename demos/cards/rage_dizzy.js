// A player's view sways, and they stagger around
import { COLORS as C, during, land, wave } from '../kit.js';

export default {
  seconds: 4.2, still: 1.9,
  draw(s, t) {
    const on = during(t, 0.9, 3.1), a = t * 3.4;
    s.boss([1, 1.7], { look: 0.8, right: during(t, 0.4, 1) }, { squash: land(t - 0.75) * 0.6 });
    s.man([3.4 + Math.sin(a) * 0.45 * on, 1.7 + Math.cos(a) * 0.3 * on], { kind: 'pyro', look: Math.sin(a * 1.6) * on - 0.8 * (1 - on), arms: on * 0.4, step: on * wave(t, 0.5) }, { turn: Math.sin(a * 1.3) * 0.28 * on });
    s.thing([3.4 + Math.sin(a) * 0.45 * on, 1.7, 1.25], b => b.line(Array.from({ length: 26 }, (_, i) => [Math.cos(i * 0.5 + t * 7) * i * 0.011, Math.sin(i * 0.5 + t * 7) * i * 0.007]), 0.035, C.fireLight), { front: 3, alpha: on });
  },
};
