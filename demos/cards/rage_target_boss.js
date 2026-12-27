// A player becomes a second boss
import { COLORS as C, during, go, land, shake } from '../kit.js';

export default {
  seconds: 4, still: 2.1,
  draw(s, t) {
    const NOW = 1.5, at = [3.6, 1.7];
    s.boss([1.3, 1.7], { look: 0.8, reach: during(t, 0.7, 1.7), arms: during(t, 2.2, 3.2) }, { squash: land(t - 1) * 0.4 });
    if (t > 0.9 && t < NOW) s.beam([2.15, 1.7, 0.8], [3.6, 1.7, 0.6], 0.09, C.fire, C.fireLight);
    if (t < NOW) s.man([at[0] + shake(t % 0.3, 0.3, t > 0.9 ? 0.04 : 0), at[1]], { kind: 'soldier', look: -0.8, arms: go(t, 0.9, 1.1) }); else s.boss(at, { look: -0.8, arms: during(t, 2.2, 3.2) }, { squash: -land(t - NOW), tint: [C.blu, 0.35] });
    s.puff(at, t - NOW + 0.08, C.fire, 1.4); s.effect(at, t - NOW);
  },
};
