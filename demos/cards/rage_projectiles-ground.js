// Projectiles shoot up out of the ground
import { COLORS as C, during, land } from '../kit.js';

export default {
  seconds: 3.2, still: 1.5,
  draw(s, t) {
    s.boss([0.8, 1.7], { look: 0.8, crouch: during(t, 0.5, 1.1, 0.2) }, { squash: land(t - 0.8) });
    s.fling([3.4, 1.6], { kind: 'demoman', look: -0.8 }, t - 1.05);
    [[3.4, 1.6], [2.5, 2.2], [4.3, 1.9], [2.8, 0.9], [4.1, 0.8]].forEach(([x, y], n) => { const h = 0.95 + n * 0.2; s.spotOn([x, y], 0.24, C.earth, during(t, h - 0.2, h + 0.7, 0.2)); s.rocket([x, y, 0.1], [x, y, 3.6], t, h, h + 0.55, { blast: 0.01, seed: n + 2 }); s.crumbs([x, y], t - h, [C.groundLight, C.earth], { seed: n, spread: 0.6, size: 0.05 }); });
  },
};
