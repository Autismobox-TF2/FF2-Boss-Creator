// Players see how many seconds are left, and a text at the end
import { COLORS as C, during, go, land } from '../kit.js';
import { digit } from '../things.js';

export default {
  seconds: 5.2, still: 1.5,
  draw(s, t) {
    const START = 0.9, n = Math.floor((t - START) / 0.9), left = 3 - n, since = t - START - n * 0.9, END = START + 2.7, on = t >= START ? 1 - go(t, 4.6, 4.9) : 0;
    s.boss([1.3, 1.8], { look: 0.8, right: during(t, 0.4, 1.2) }, { squash: land(t - 0.7) * 0.6 });
    s.effect([1.3, 1.8], t - 0.7);
    s.man([3.4, 1.3], { kind: 'soldier', look: -0.5 }, { squash: land(t - END) * 0.6 }); s.man([4.1, 2.3], { kind: 'medic', look: -0.5 }, { squash: land(t - END) * 0.6 });
    // Lines stand for the letters
    if (on > 0) s.screen(b => { b.c.globalAlpha = on; b.at(240, 42, c => {
      if (t < END) { c.line([[-140, 0], [-32, 0]], 13, C.white).line([[34, 0], [120, 0]], 13, C.white); c.at(0, 0, d => digit(d, left, C.fireLight), { size: 160 * (1 + land(since) * 0.8) }); }
      else c.line([[-90, 0], [-20, 0]], 15, C.heal).line([[4, 0], [90, 0]], 15, C.heal);
    }, { size: 1 + (t >= END ? land(t - END) * 0.6 : 0) }); });
  },
};
