// A Spy decloaks near the boss, and becomes the target
import { COLORS as C, during, go, land, mix, wave } from '../kit.js';
import { crosshair } from '../things.js';

export default {
  seconds: 4.2, still: 1.9,
  draw(s, t) {
    const NOW = 1.5, x = mix(4.5, 3.4, go(t, 0.2, 1.2)), seen = go(t, NOW - 0.35, NOW);
    s.boss([1.5, 1.7], { look: t < NOW + 0.1 ? -0.7 : 0.8, arms: during(t, NOW + 0.1, 2.6) * 0.5 }, { squash: land(t - NOW - 0.1) });
    s.man([x, 1.7], { kind: 'spy', look: -0.8, step: t > 0.2 && t < 1.2 ? wave(t, 0.4) : 0, arms: during(t, NOW + 0.4, 3.6) }, { alpha: 0.15 + 0.85 * seen, tint: [C.red, (1 - seen) * 0.7], squash: land(t - NOW) });
    s.effect([x, 1.7], t - NOW - 0.3); s.sign([x, 1.7], c => crosshair(c, C.red), t - NOW - 0.3, { long: 1.9, high: 1.3, size: 1.6 });
  },
};
