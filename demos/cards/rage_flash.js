// A glow flashes at the feet of players every second
import { COLORS as C, during, land, part } from '../kit.js';

export default {
  seconds: 5, still: 1.95,
  draw(s, t) {
    const BEAT = [1.8, 2.8, 3.8], glow = BEAT.reduce((m, f) => Math.max(m, t < f ? 0 : 1 - part(t, f, f + 0.55)), 0);
    s.boss([1.1, 1.7], { look: 0.8, arms: during(t, 0.4, 1.1) }, { squash: land(t - 0.8) });
    s.effect([1.1, 1.7], t - 0.8);
    [[2.8, 1.1, 'soldier'], [4.1, 1.5, 'medic'], [3.1, 2.5, 'scout']].forEach(([x, y, kind]) => {
      if (glow > 0) { s.thing([x, y, 0.08], b => { for (const [r, a] of [[0.52, 0.3], [0.38, 0.45], [0.25, 0.7]]) { b.c.globalAlpha = glow * a; b.oval(0, 0, r, r * 0.75, C.iceDark); } b.c.globalAlpha = glow; b.oval(0, 0, 0.12, 0.09, C.white); }, { front: 0.2 }); }
      s.man([x, y], { kind, look: -0.8 }, { tint: [C.ice, glow * 0.35] });
    });
  },
};
