// A text shows on the screens of players
import { COLORS as C, during, go, land, mix, part } from '../kit.js';

export default {
  seconds: 4, still: 1.9,
  draw(s, t) {
    const NOW = 1.1, on = go(t, NOW, NOW + 0.12) * (1 - go(t, 3, 3.3));
    s.boss([1.3, 1.8], { look: 0.8, right: during(t, 0.6, 1.4) }, { squash: land(t - NOW) * 0.6 });
    s.man([3.4, 1.3], { kind: 'soldier', look: -0.5 }); s.man([4.1, 2.3], { kind: 'medic', look: -0.5 });
    // Lines stand for the letters, one after another
    s.screen(b => { if (on > 0) { b.c.globalAlpha = on; b.at(240, 40, c => { const p = part(t, NOW, NOW + 0.7); c.line([[-120, 0], [mix(-120, 120, Math.min(1, p * 1.7)), 0]], 14, C.white); if (p > 0.6) c.line([[-80, 28], [mix(-80, 80, (p - 0.6) / 0.4), 28]], 14, C.white); }, { size: 1 + land(t - NOW) * 0.6 }); } });
  },
};
