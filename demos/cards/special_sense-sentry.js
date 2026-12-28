// An Engineer builds a Sentry gun near the boss, and becomes the target
import { COLORS as C, during, go, land, sentry, wave } from '../kit.js';
import { crosshair, wrench } from '../things.js';

export default {
  seconds: 4.8, still: 2.5,
  draw(s, t) {
    const NOW = 1.9, up = go(t, 0.7, NOW), busy = t > 0.6 && t < NOW, at = [3.9, 1.7];
    s.boss([1.3, 1.7], { look: 0.8, arms: during(t, NOW + 0.1, 3) * 0.5 }, { squash: land(t - NOW - 0.1) });
    if (up > 0) s.thing([3, 1.75], b => sentry(b, { aim: 2.6 }), { shadow: 0.34, size: 0.3 + 0.7 * up, tint: [C.metal, (1 - up) * 0.8], squash: land(t - NOW) });
    s.man(at, { kind: 'engineer', look: -0.8, hold: wrench, big: 1.2, aim: busy ? -0.6 + wave(t, 0.3, 0.55) : undefined, left: during(t, NOW + 0.4, 3.9) });
    if (busy) for (const n of [0, 1, 2, 3]) s.crumbs([3.2, 1.8, 0.4], t - 0.75 - n * 0.3, C.fireLight, { seed: n + 2, spread: 0.4 });
    s.effect(at, t - NOW - 0.3); s.sign(at, c => crosshair(c, C.red), t - NOW - 0.3, { long: 1.9, high: 1.3, size: 1.6 });
  },
};
