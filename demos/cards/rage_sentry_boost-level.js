// A small Sentry gun of the boss turns into the biggest one
import { COLORS as C, during, go, land, part, sentry } from '../kit.js';

const small = b => { for (const x of [-0.2, 0.2, 0.05]) b.line([[0, -0.3], [x, x === 0.05 ? 0.06 : -0.02]], 0.06, C.metalDark); b.box(-0.14, -0.52, 0.28, 0.24, C.bluDark, 0.05).box(-0.14, -0.52, 0.28, 0.16, C.blu, 0.05).line([[0.1, -0.42], [0.38, -0.4]], 0.08, C.metalDark); };

export default {
  seconds: 3.8, still: 2.3,
  draw(s, t) {
    s.boss([1, 1.7], { look: 0.8, right: during(t, 0.4, 1.2) }, { squash: land(t - 0.65) * 0.5 });
    s.thing([3.1, 1.7], t < 1.25 ? small : b => sentry(b, { team: 'blu', aim: 0.5 }), { shadow: 0.36, size: t < 1.25 ? 1.1 : 1.35, squash: t < 1.25 ? -0.15 * go(t, 0.9, 1.25) : land(t - 1.25) });
    s.crumbs([3.1, 1.7, 0.4], t - 1.25, [C.blu, C.metalLight], { spread: 1, size: 0.06, count: 12 });
    s.ring([3.1, 1.7], go(t, 1.25, 1.7), C.blu, 1 - part(t, 1.4, 1.8));
  },
};
