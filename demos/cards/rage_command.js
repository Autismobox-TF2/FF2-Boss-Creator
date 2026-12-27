// The server does something by a command
import { COLORS as C, during, land, mix, part } from '../kit.js';

export default {
  seconds: 4, still: 2,
  draw(s, t) {
    const NOW = 1.5, p = part(t, 0.4, 1.3);
    s.boss([1, 1.8], { look: 0.8, right: during(t, 0.3, 1.7) });
    s.thing([3.3, 1.2, 0.5], b => { b.box(-0.95, -0.62, 1.9, 1.15, C.metalDark, 0.06).box(-0.88, -0.55, 1.76, 1.01, C.black, 0.04); b.line([[-0.72, -0.35], [-0.6, -0.25], [-0.72, -0.15]], 0.05, C.heal); if (p > 0.02) b.line([[-0.45, -0.25], [mix(-0.45, 0.45, p), -0.25]], 0.09, C.white); if (t > NOW) b.line([[-0.7, 0.05], [mix(-0.7, 0.6, part(t, NOW, NOW + 0.2)), 0.05]], 0.09, C.heal).line([[-0.7, 0.27], [mix(-0.7, 0.1, part(t, NOW + 0.1, NOW + 0.3)), 0.27]], 0.09, C.heal); else if (t % 0.5 < 0.25) b.box(mix(-0.35, 0.55, p), -0.33, 0.07, 0.16, C.white, 0); }, { squash: land(t - NOW) });
    s.effect([3.3, 2.2], t - NOW);
  },
};
