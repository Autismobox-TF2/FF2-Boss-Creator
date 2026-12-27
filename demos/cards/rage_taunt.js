// Players suddenly have to taunt
import { during, land, mix, wave } from '../kit.js';
import { note } from '../things.js';

export default {
  seconds: 4, still: 1.7,
  draw(s, t) {
    const on = during(t, 0.9, 2.9, 0.2);
    s.boss([0.9, 1.7], { look: 0.8, reach: during(t, 0.4, 1) }, { squash: land(t - 0.75) * 0.5 });
    [[2.5, 1.1, 'soldier'], [3.4, 2.3, 'scout'], [4.2, 1.2, 'heavy']].forEach(([x, y, kind], n) => {
      const b = Math.abs(wave(t, 0.7));
      s.man([x, y, b * 0.13 * on], { kind, look: mix(-0.8, wave(t, 0.7, 0.8), on), left: on * (0.5 + wave(t + n * 0.02, 0.7, 0.5)), right: on * (0.5 - wave(t, 0.7, 0.5)) }, { turn: wave(t, 0.7, 0.13) * on, squash: land(t - 0.95) });
      if (on > 0.5) { const p = (t * 0.9 + n / 3) % 1; s.thing([x + 0.35, y, 0.95 + p * 0.4], note, { size: 0.6, alpha: 1 - p, front: 1 }); }
    });
  },
};
