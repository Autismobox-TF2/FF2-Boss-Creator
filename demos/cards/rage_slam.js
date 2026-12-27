// The boss rises, hangs in the air and slams down
import { COLORS as C, during, go, hop, land, part } from '../kit.js';

export default {
  unit: 64, seconds: 3.8, still: 1.3,
  draw(s, t) {
    const HIT = 1.85, up = go(t, 0.7, 1.25), down = part(t, 1.6, HIT) ** 2, z = 1.35 * up * (1 - down);
    s.boss([2.5, 1.7, z], { arms: go(t, 0.7, 1.1) * (1 - go(t, 1.6, HIT)), crouch: during(t, 0.35, 0.6, 0.2) * (t < 0.7 ? 0.8 : 0) + during(t, HIT, 2.2, 0.1) * 0.9 }, { squash: down > 0 && down < 1 ? -0.2 : land(t - HIT) });
    s.crumbs([2.5, 1.8], t - 0.7, [C.groundLight, C.groundDark], { spread: 0.6 });
    s.ring([2.5, 1.7], go(t, HIT, HIT + 0.45) * 1.8, C.groundDark, 1 - part(t, HIT + 0.2, HIT + 0.55), 0.12); s.crumbs([2.5, 1.8], t - HIT, [C.groundLight, C.earth], { spread: 1.2, size: 0.08, count: 12, seed: 5 });
    s.man([4.1, 1.5, hop(t, HIT + 0.05, HIT + 0.4, 0.25)], { kind: 'soldier', look: -0.8, arms: during(t, 1, 2.4) }, { squash: land(t - HIT - 0.4) });
  },
};
