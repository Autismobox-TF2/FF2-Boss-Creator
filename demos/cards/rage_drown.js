// Players run out of air as if they are under water
import { COLORS as C, during, land, wave } from '../kit.js';

export default {
  seconds: 4.2, still: 2.2,
  draw(s, t) {
    const on = during(t, 0.9, 3.2);
    s.boss([0.9, 1.7], { look: 0.8, arms: during(t, 0.4, 1.1) }, { squash: land(t - 0.75) * 0.6 });
    [[2.7, 1.2, 'soldier'], [3.9, 2.1, 'scout']].forEach(([x, y, kind], n) => {
      s.hurt([x, y], { kind, arms: on * 0.7 }, [1.6, 2.2, 2.8].map(h => t - h - n * 0.15), { tint: [C.iceDark, on * 0.4] });
      s.thing([x, y, 0.75], b => b.circle(0, 0, 0.34, C.ice).circle(-0.13, -0.14, 0.05, C.white), { alpha: on * 0.55, front: 0.3 });
      for (let i = 0; i < 4; i++) { const p = (t * 0.8 + i / 4 + n * 0.1) % 1; s.thing([x + wave(t + i, 0.9, 0.09) + (i % 2 - 0.5) * 0.15, y, 0.95 + p * 0.7], b => b.circle(0, 0, 0.06, C.iceDark).circle(0, 0, 0.042, C.ice), { alpha: on * (1 - p * 0.6), front: 0.6 }); }
    });
  },
};
