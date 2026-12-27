// A Spy stabs the boss in the back
import { COLORS as C, clamp, during, go, land, mix, part, shake, wave } from '../kit.js';
import { knife, leftward } from '../things.js';

export default {
  seconds: 4.2, still: 2,
  draw(s, t) {
    const HIT = 1.7, NOW = 2, x = mix(4.6, 3.3, go(t, 0.5, 1.4)), seen = clamp(part(t, 0.2, 0.7));
    s.boss([2.4 + shake(t - HIT), 1.7], { look: t < HIT + 0.3 ? -0.8 : 0.8, arms: during(t, HIT, 2.8) }, { squash: land(t - HIT), tint: [C.red, during(t, HIT, HIT + 0.3, 0.1) * 0.4] });
    s.man([x, 1.7], { kind: 'spy', look: -0.8, step: t > 0.5 && t < 1.4 ? wave(t, 0.35) : 0, reachLeft: 0, left: 0 }, { alpha: 0.35 + 0.65 * go(t, 1, 1.4) });
    { const p = during(t, HIT - 0.12, HIT + 0.2, 0.12); s.thing([x - 0.3 - p * 0.35, 1.75, 0.6], leftward(knife), { size: 1.5, front: 0.2 }); s.thing([x - 0.28 - p * 0.3, 1.75, 0.58], b => b.circle(0, 0, 0.075, C.dark), { front: 0.25 }); }
    s.crumbs([2.7, 1.8, 0.7], t - HIT, [C.red, C.redDark], { spread: 0.8, size: 0.05 }); s.effect([2.4, 1.7], t - NOW);
  },
};
