// Players in love walk to the boss
import { during, go, land, mix, part, wave } from '../kit.js';
import { heart } from '../things.js';

export default {
  seconds: 4.4, still: 2,
  draw(s, t) {
    const on = during(t, 0.9, 3.4), walk = go(t, 1.2, 3.2);
    s.boss([1.2, 1.7], { look: 0.8, reach: during(t, 0.4, 1) }, { squash: land(t - 0.7) * 0.5 });
    if (t > 0.6 && t < 1) s.thing([mix(1.9, 3.4, part(t, 0.6, 1)), 1.6, 0.8], b => heart(b, '#e8638c'), { front: 2 });
    [[3.7, 1, 'soldier'], [4.3, 1.8, 'heavy'], [3.5, 2.5, 'pyro']].forEach(([x, y, kind], n) => {
      const px = mix(x, x - 1.5, walk), py = mix(y, 1.7 + (y - 1.7) * 0.75, walk);
      s.man([px, py], { kind, look: -0.8, step: walk > 0 && walk < 1 ? wave(t + n * 0.2, 0.5) : 0, arms: on * 0.15 });
      for (const i of [0, 1]) { const p = (t * 0.9 + i / 2 + n * 0.3) % 1; s.thing([px + (i - 0.5) * 0.3, py, 1 + p * 0.4], b => heart(b, '#e8638c'), { size: 0.45 * on, alpha: 1 - p, front: 0.5 }); }
    });
  },
};
