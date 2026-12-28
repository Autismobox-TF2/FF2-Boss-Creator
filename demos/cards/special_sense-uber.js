// An enemy near the boss becomes invulnerable, and becomes the target
import { COLORS as C, during, land, wave } from '../kit.js';
import { crosshair, medigun } from '../things.js';

export default {
  seconds: 4.6, still: 2,
  draw(s, t) {
    const NOW = 1.5, at = [3.1, 1.7], on = during(t, NOW, 3.6, 0.15);
    s.boss([1.2, 1.7], { look: 0.8, arms: during(t, NOW + 0.1, 2.6) * 0.5 }, { squash: land(t - NOW - 0.1) });
    s.man([4.4, 1.7], { kind: 'medic', look: -0.8, hold: medigun });
    if (t > 0.5 && t < 3.8) s.beam([3.95, 1.75, 0.38], [3.3, 1.75, 0.4], 0.07 + on * 0.04, C.red, C.white, 0.85);
    s.man(at, { kind: 'heavy', look: -0.8, arms: during(t, NOW + 0.2, 3.3) }, { tint: [on * (0.5 + wave(t, 0.3, 0.12)) > 0.5 ? '#f0686b' : C.red, on * 0.75], outline: on > 0.5 ? '#ff9a9c' : null, squash: -land(t - NOW) });
    s.crumbs([3.1, 1.7, 0.5], t - NOW, [C.white, '#ff9a9c'], { spread: 0.9 });
    s.effect(at, t - NOW - 0.3); s.sign(at, c => crosshair(c, C.red), t - NOW - 0.3, { long: 1.9, high: 1.3, size: 1.6 });
  },
};
