// A player keeps seeing Spies who are not really there
import { COLORS as C, during, land } from '../kit.js';

export default {
  seconds: 4.8, still: 1.5,
  draw(s, t) {
    const SEEN = [[3.7, 1.4, 1, 1], [1.1, 1.3, 2.1, -1], [3.9, 2.2, 3.2, 1]];
    let look = 0;
    for (const [, , h, way] of SEEN) look += during(t, h + 0.15, h + 0.75, 0.12) * way;
    s.effect([2.5, 1.8], t - 0.4);
    s.man([2.5, 1.8], { kind: 'soldier', look: look * 0.9, arms: Math.abs(look) * 0.6 }, { squash: SEEN.reduce((sum, v) => sum + land(t - v[2] - 0.2) * 0.8, 0) });
    for (const [x, y, h] of SEEN) { s.man([x, y], { kind: 'spy', team: 'blu', look: x > 2.5 ? -0.8 : 0.8 }, { alpha: during(t, h, h + 0.55, 0.15) * 0.75, shadow: 0 }); s.puff([x, y], t - h - 0.6, C.blu, 0.8); }
  },
};
