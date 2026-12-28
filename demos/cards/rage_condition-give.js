// Players near the boss get a condition, such as fire
import { COLORS as C, during, go, land, part, wave } from '../kit.js';

export default {
  seconds: 4.4, still: 2,
  draw(s, t) {
    const NOW = 1.1, R = go(t, NOW, NOW + 0.4) * 2;
    s.boss([2.5, 1.5], { arms: during(t, 0.6, 1.5) }, { squash: land(t - NOW) * 0.8 });
    s.ring([2.5, 1.5], R, C.fire, 1 - part(t, NOW + 0.3, NOW + 0.7), 0.08);
    [[1.1, 1, 'soldier'], [4, 1.1, 'medic'], [1.3, 2.4, 'heavy'], [3.8, 2.5, 'scout']].forEach(([x, y, kind], n) => {
      const from = NOW + 0.25, on = during(t, from, 3.6, 0.25);
      s.man([x + on * wave(t + n * 0.3, 0.5, 0.12), y], { kind, look: x < 2.5 ? 0.8 : -0.8, arms: on, step: on * wave(t + n, 0.25) }, { tint: [C.fire, on * 0.25], squash: land(t - from) });
      if (on > 0) s.burn([x + on * wave(t + n * 0.3, 0.5, 0.12), y], t + n, on);
    });
  },
};
