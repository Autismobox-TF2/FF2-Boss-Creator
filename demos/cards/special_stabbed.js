// A Spy stabs the boss in the back, and becomes the target
import { COLORS as C, during, go, land, mix, shake, wave } from '../kit.js';
import { crosshair, knife } from '../things.js';

export default {
  seconds: 4.2, still: 2.5,
  draw(s, t) {
    const HIT = 1.4, NOW = 1.8, x = mix(4.6, 3.3, go(t, 0.3, 1.1));
    s.boss([2.4 + shake(t - HIT), 1.7], { look: t < HIT + 0.3 ? -0.8 : 0.8, arms: during(t, HIT, 1.8) }, { squash: land(t - HIT) });
    s.man([x, 1.7], { kind: 'spy', look: -0.8, step: t > 0.3 && t < 1.1 ? wave(t, 0.35) : 0, left: go(t, NOW, NOW + 0.2), right: go(t, NOW, NOW + 0.2), reach: during(t, HIT - 0.12, HIT + 0.2, 0.12), hold: knife, big: 1.5, aim: Math.abs(t - HIT) < 0.3 ? 0 : undefined }, { front: 0.2 });
    s.crumbs([2.7, 1.8, 0.7], t - HIT, [C.red, C.redDark], { spread: 0.8, size: 0.05 });
    s.effect([x, 1.7], t - NOW); s.sign([x, 1.7], crosshair, t - NOW, { long: 1.9, high: 1.25, size: 1.7, color: C.red });
  },
};
