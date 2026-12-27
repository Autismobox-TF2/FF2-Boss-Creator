// Without the needed condition nothing happens, and with it the next cards start
import { COLORS as C, during, land } from '../kit.js';
import { cross } from '../things.js';

export default {
  seconds: 5, still: 3.4,
  draw(s, t) {
    const TRY = [0.9, 3.1], on = t > 2.1;
    s.boss([1.6, 1.7], { look: 0.5, right: TRY.reduce((m, v) => m + during(t, v - 0.3, v + 0.3), 0) }, { outline: on ? C.ice : null, tint: [C.iceDark, on ? 0.35 : 0], squash: land(t - 2.1) + land(t - 3.1) });
    s.puff([1.6, 1.7], t - 2.05, C.ice);
    s.sign([3.7, 1.7], cross, t - TRY[0], { long: 0.9, high: 0.6, size: 3 }); s.crumbs([1.6, 1.7, 0.5], t - TRY[0], C.smoke, { spread: 0.4 });
    s.sign([3.7, 1.7], b => b.line([[-0.16, 0], [-0.05, 0.12], [0.17, -0.14]], 0.09, C.heal), t - TRY[1], { long: 1.4, high: 0.6, size: 3 }); s.effect([1.6, 1.7], t - TRY[1]);
  },
};
