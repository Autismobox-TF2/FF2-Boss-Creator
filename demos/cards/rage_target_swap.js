// The boss and an enemy trade places
import { COLORS as C, during, go, land, wave } from '../kit.js';

export default {
  seconds: 3.6, still: 0.8,
  draw(s, t) {
    const NOW = 1.4, over = t >= NOW, A = [1.1, 2], B = [3.9, 1.2];
    s.boss(over ? B : A, { look: over ? -0.8 : 0.8, reach: over ? 0 : during(t, 0.6, 1.4) }, { squash: -land(t - NOW) });
    s.man(over ? A : B, { kind: 'soldier', look: over ? wave(t, 0.5, 0.8) * (1 - go(t, 2.2, 2.5)) + 0.6 * go(t, 2.2, 2.5) : -0.8, arms: over ? 1 - go(t, 2, 2.4) : 0 }, { squash: -land(t - NOW) });
    s.puff(A, t - NOW + 0.06, C.ice); s.puff(B, t - NOW + 0.06, C.ice);
  },
};
