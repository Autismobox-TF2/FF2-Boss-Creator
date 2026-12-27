// The boss dashes to where it looks
import { COLORS as C, clamp, during, ease, hop, land, mix, part } from '../kit.js';

export default {
  seconds: 3.4, still: 1.2,
  draw(s, t) {
    const p = ease(part(t, 0.9, 1.45)), x = mix(0.9, 3.9, p), on = p > 0 && p < 1;
    if (on) for (const i of [1, 2, 3]) s.boss([mix(0.9, 3.9, ease(clamp(part(t, 0.9, 1.45) - i * 0.12))), 1.7, 0.12], { look: 0.8, reach: 1 }, { alpha: 0.22, tint: [C.white, 0.5], shadow: 0, turn: 0.25, front: -0.1 });
    s.boss([x, 1.7, hop(t, 0.9, 1.45, 0.15)], { look: 0.8, reach: on ? 1 : 0, crouch: during(t, 0.4, 0.8, 0.25) * (t < 0.9 ? 0.7 : 0) }, { turn: on ? 0.3 : 0, squash: land(t - 1.45) });
    s.crumbs([0.9, 1.8], t - 0.9, [C.groundLight, C.groundDark], { spread: 0.7, size: 0.05 }); s.crumbs([4, 1.8], t - 1.45, [C.groundLight, C.groundDark], { spread: 0.6, seed: 3 });
  },
};
