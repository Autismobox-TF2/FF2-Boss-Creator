// The boss disappears, and appears next to one of the players
import { COLORS as C, during, land } from '../kit.js';

export default {
  seconds: 4, still: 2.2,
  draw(s, t) {
    const NOW = 1.7, over = t >= NOW, A = [0.8, 1.8], B = [3.35, 2.05], near = [4.2, 2.05];
    // The outline jumps from player to player, and stays on one
    const pick = t < 0.5 ? -1 : t < 0.8 ? 0 : t < 1.1 ? 1 : 2;
    s.man([1.9, 1.15], { kind: 'scout', look: -0.8 }, { outline: pick === 0 ? C.fireLight : null });
    s.man([2.75, 1.05], { kind: 'medic', look: -0.8 }, { outline: pick === 1 ? C.fireLight : null });
    s.man(near, { kind: 'soldier', look: -0.8, arms: during(t, NOW, 3.4) }, { outline: pick === 2 && !over ? C.fireLight : null, squash: land(t - NOW - 0.1) });
    s.boss(over ? B : A, { look: 0.8, right: over ? 0 : during(t, 0.4, 1.6) }, { squash: -land(t - NOW) });
    s.puff(A, t - NOW + 0.06, C.purple); s.puff(B, t - NOW + 0.06, C.purple);
  },
};
