// An enemy Sentry gun shrinks back to its smallest level
import { COLORS as C, during, go, land, sentry } from '../kit.js';

const small = b => { for (const x of [-0.2, 0.2, 0.05]) b.line([[0, -0.3], [x, x === 0.05 ? 0.06 : -0.02]], 0.06, C.metalDark); b.box(-0.14, -0.52, 0.28, 0.24, C.redDark, 0.05).box(-0.14, -0.52, 0.28, 0.16, C.red, 0.05).line([[-0.1, -0.42], [-0.38, -0.4]], 0.08, C.metalDark); };

export default {
  seconds: 3.8, still: 2.2,
  draw(s, t) {
    s.boss([0.9, 1.7], { look: 0.8, right: during(t, 0.4, 1.2) }, { squash: land(t - 0.65) * 0.5 });
    s.thing([2.9, 1.6], t < 1.25 ? b => sentry(b, { aim: 2.6 }) : small, { shadow: 0.36, size: t < 1.25 ? 1.35 : 1.1, squash: t < 1.25 ? 0.15 * go(t, 0.9, 1.25) : land(t - 1.25) });
    s.crumbs([2.9, 1.6, 0.6], t - 1.25, [C.red, C.metal, C.metalDark], { spread: 1, size: 0.07, count: 12 });
    s.man([4.3, 1.8], { kind: 'engineer', look: -0.8, arms: go(t, 1.35, 1.6) }, { squash: land(t - 1.4) });
  },
};
