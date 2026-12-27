// A player is pulled to the boss through the air
import { COLORS as C, ease, go, hop, land, mix, part } from '../kit.js';

export default {
  seconds: 3.8, still: 1.5,
  draw(s, t) {
    const p = ease(part(t, 1, 1.8)), x = mix(4.2, 2.1, p);
    s.boss([1.1, 1.7], { look: 0.8, reach: go(t, 0.4, 0.7) * (1 - go(t, 1.7, 2.1)) }, { squash: land(t - 1.8) * 0.5 });
    if (t > 0.7 && t < 1.8) s.beam([1.95, 1.7, 0.8], [x, 1.7, 0.5 + hop(t, 1, 1.8, 0.6)], 0.07, C.iceDark, C.ice, 1, 0.2);
    s.man([x, 1.7, hop(t, 1, 1.8, 0.6)], { kind: 'soldier', look: -0.6, arms: p > 0 && p < 1 ? 1 : 0 }, { squash: land(t - 1.8), turn: Math.sin(p * 3.14) * 0.6 });
    s.crumbs([4.2, 1.8], t - 1, [C.groundLight, C.groundDark], { spread: 0.5 }); s.crumbs([2.1, 1.8], t - 1.8, [C.groundLight, C.groundDark], { spread: 0.5, seed: 4 });
  },
};
