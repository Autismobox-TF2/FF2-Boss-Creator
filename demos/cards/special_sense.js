// A Spy who becomes visible near the boss gives themself away
import { COLORS as C, during, go, land, mix, part, wave } from '../kit.js';
import { eye } from '../things.js';

export default {
  seconds: 4.4, still: 2,
  draw(s, t) {
    const NOW = 1.4, x = mix(4.4, 3.5, go(t, 0.2, 1.2)), seen = go(t, NOW - 0.3, NOW);
    s.boss([1.6, 1.7], { look: t < NOW + 0.2 ? -0.7 : 0.8, reach: during(t, 2.4, 3.6) }, { squash: land(t - NOW - 0.2) });
    s.man([x, 1.6], { kind: 'spy', look: -0.8, step: t > 0.2 && t < 1.2 ? wave(t, 0.4) : 0, arms: go(t, 2.4, 2.6) }, { alpha: 0.18 + 0.82 * seen, tint: [C.red, (1 - seen) * 0.6], squash: land(t - 2.4) * 0.6 });
    for (const i of [0, 1]) { const p = part(t, NOW + i * 0.25, NOW + 0.6 + i * 0.25); s.ring([1.6, 1.7], p * 2.6, C.fireLight, p > 0 ? 1 - p : 0, 0.07); }
    s.sign([1.6, 1.7], eye, t - NOW - 0.1, { long: 1.9, high: 1.75, size: 1.6 }); s.effect([x, 1.6], t - NOW - 0.4);
  },
};
