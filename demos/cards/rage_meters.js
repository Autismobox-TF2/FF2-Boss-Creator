// The ÜberCharge, cloak and shield charge of players jump to a random amount
import { COLORS as C, chance, clamp, during, land } from '../kit.js';

export default {
  seconds: 4.2, still: 2,
  draw(s, t) {
    const NOW = 1.1, END = 2.1, roll = Math.floor(clamp(t - NOW, 0, END - NOW) / 0.12);
    s.boss([0.9, 1.7], { look: 0.8, arms: during(t, 0.5, 1.4) }, { squash: land(t - NOW) * 0.8 });
    [[2.4, 1.2, 'medic', 0.9, C.redDark], [3.4, 2.2, 'spy', 0.65, C.iceDark], [4.4, 1.2, 'demoman', 1, C.fire]].forEach(([x, y, kind, had, color], n) => {
      s.man([x, y], { kind, look: -0.8, arms: during(t, END, 3.4) * 0.6 }, { squash: land(t - END) * 0.7 });
      s.bar([x, y], t < NOW ? had : [0.12, 0.4, 0.2][n] * (t > END - 0.01) + chance(roll * 3 + n) * (t <= END - 0.01), color === C.redDark ? C.red : color, 1.2, 1, 0.8);
    });
  },
};
