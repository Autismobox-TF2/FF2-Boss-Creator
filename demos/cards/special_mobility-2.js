// The boss crouches to charge, and teleports to a player
import { COLORS as C, go, land, part } from '../kit.js';

export default {
  seconds: 3.8, still: 1,
  draw(s, t) {
    const NOW = 1.6, over = t >= NOW, A = [0.9, 1.8], B = [3.3, 1.6];
    s.boss(over ? B : A, { look: over ? 0.8 : 0.4, crouch: over ? 0 : go(t, 0.4, 1.2) }, { squash: -land(t - NOW) });
    s.man([4.3, 1.6], { kind: 'medic', look: over ? -0.8 : 0.6, arms: go(t, 1.8, 2) }, { squash: land(t - 1.8) });
    s.puff(A, t - NOW + 0.06, C.purple); s.puff(B, t - NOW + 0.06, C.purple);
    if (over) s.stars(B, t, 1.45, 1 - part(t, 2.8, 3.1));
  },
};
