// Everything turns black for a player
import { COLORS as C, during, land } from '../kit.js';

export default {
  seconds: 4.4, still: 2.2,
  draw(s, t) {
    const on = during(t, 1, 3.5, 0.35);
    s.gives([1.1, 1.7], [3.7, 1.7], t);
    s.man([3.7, 1.7], { kind: 'sniper', arms: during(t, 1.2, 3.4) * 0.8, look: Math.sin(t * 5) * on * 0.8 }, { squash: land(t - 0.8) * 0.5 });
    s.cover(C.black, on * 0.9);
    s.screen(b => { if (on > 0.1) { b.c.globalAlpha = on; const x = 366, y = 116; b.oval(x - 9, y, 7, on > 0.6 && t % 1.1 < 0.12 ? 1 : 8, C.white).oval(x + 9, y, 7, on > 0.6 && t % 1.1 < 0.12 ? 1 : 8, C.white).circle(x - 9 + Math.sin(t * 5) * 3, y, 3, C.black).circle(x + 9 + Math.sin(t * 5) * 3, y, 3, C.black); } });
  },
};
