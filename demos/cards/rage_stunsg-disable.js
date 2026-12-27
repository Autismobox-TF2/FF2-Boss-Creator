// A Sentry gun sparks and stops working for a while
import { COLORS as C, during, go, land, part, sentry, wave } from '../kit.js';
import { wrench } from '../things.js';

export default {
  seconds: 4.8, still: 2.4,
  draw(s, t) {
    const off = during(t, 1.1, 3.4, 0.2), on = t < 1 || t > 3.8;
    s.boss([0.9, 1.7], { look: 0.8, arms: during(t, 0.5, 1.2), }, { squash: land(t - 0.75) * 0.6 });
    s.ring([0.9, 1.7], go(t, 0.8, 1.2) * 2.4, C.fireLight, 1 - part(t, 1, 1.35));
    s.thing([3, 1.6], b => sentry(b, { aim: 3.1 - off * 0.4 + (on ? wave(t, 1.2, 0.15) : 0) }), { shadow: 0.36, tint: [C.black, off * 0.5], squash: land(t - 1.1) || land(t - 3.6), size: 1.1 });
    if (off > 0.5) { s.stars([3, 1.6], t, 1.05); s.crumbs([3, 1.6, 0.5], (t - 1.1) % 0.7, [C.fireLight, C.white], { seed: Math.floor((t - 1.1) / 0.7), spread: 0.45 }); }
    s.man([4.3, 1.8], { kind: 'engineer', look: -0.8, hold: wrench, right: off * (0.6 + wave(t, 0.4, 0.4)), aim: -1.2 });
  },
};
