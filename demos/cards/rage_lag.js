// A player runs, and suddenly stands further back again
import { land, wave } from '../kit.js';

export default {
  seconds: 4.8, still: 2.2,
  draw(s, t) {
    const BACK = [1.7, 2.9, 4];
    let x = 0.7 + t * 1.25;
    for (const h of BACK) if (t > h) x -= 1.05;
    const last = Math.min(...BACK.map(h => t - h).filter(v => v >= 0), 9);
    s.effect([0.9, 1.7], t - 0.2);
    s.man([x, 1.7], { kind: 'scout', look: 0.8, step: wave(t, 0.3), arms: 0.2 }, { squash: land(last) * 0.7 });
    if (last < 0.35) for (const i of [0.35, 0.7, 1.05]) s.man([x + i, 1.7], { kind: 'scout', look: 0.8, step: wave(t - last, 0.3) }, { alpha: (0.5 - i * 0.25) * (1 - last / 0.35), shadow: 0 });
  },
};
