// The boss gets charges, and each one is a teleport
import { COLORS as C, during, go, land } from '../kit.js';

export default {
  seconds: 4.8, still: 1.1,
  draw(s, t) {
    const JUMPS = [1.8, 2.9], at = [[1, 1.9], [3.9, 1.2], [2.3, 2.3]][JUMPS.filter(j => t >= j).length], charges = go(t, 0.5, 0.6) + go(t, 0.8, 0.9) - JUMPS.filter(j => t >= j).length;
    s.boss(at, { look: at[0] > 3 ? -0.6 : 0.6, arms: during(t, 0.3, 1) }, { squash: -JUMPS.reduce((m, j) => m + land(t - j), 0) });
    for (const n of [0, 1]) s.thing([at[0] - 0.2 + n * 0.4, at[1], 1.62], b => b.circle(0, 0, 0.13, C.metalDark).circle(0, 0, 0.095, charges > n + 0.5 ? C.purple : C.black), { front: 4, size: 1 + (t < 1.2 ? land(t - 0.55 - n * 0.3) * 2 : 0) });
    JUMPS.forEach((j, n) => { s.puff([[1, 1.9], [3.9, 1.2]][n], t - j + 0.05, C.purple); s.puff([[3.9, 1.2], [2.3, 2.3]][n], t - j + 0.05, C.purple); });
  },
};
