// The boss is launched into the air, and keeps going the way it was going
import { COLORS as C, during, ease, hop, land, mix, part } from '../kit.js';

export default {
  unit: 62, seconds: 4, still: 1.75,
  draw(s, t) {
    const NOW = 1.1, END = 2.5, p = part(t, NOW, END), x = t < NOW ? mix(0.6, 1.5, part(t, 0, NOW)) : mix(1.5, 5, p), z = hop(t, NOW, END, 1.3), on = p > 0 && p < 1;
    if (on) for (const i of [1, 2, 3]) { const q = Math.max(0, p - i * 0.07); s.thing([mix(1.5, 5, q), 1.7, 1.3 * 4 * q * (1 - q) + 0.4], b => b.circle(0, 0, 0.16 - i * 0.03, C.white), { alpha: 0.5 - i * 0.1, front: -0.2 }); }
    s.boss([x, 1.7, z], { look: 0.8, step: t < NOW ? Math.sin(t * 9) : 0, arms: on ? 1 - ease(p) * 0.5 : 0 }, { squash: on ? -0.14 * (1 - p) : land(t - END) });
    s.effect([1.5, 1.7], t - NOW); s.crumbs([1.5, 1.8, 0.1], t - NOW, [C.groundLight, C.earth], { spread: 1, size: 0.07 }); s.crumbs([5, 1.8, 0.1], t - END, [C.groundLight, C.earth], { spread: 0.8, size: 0.05, seed: 4 });
    s.man([3.3, 2.5], { kind: 'scout', look: mix(-0.8, 0.8, part(t, 1.4, 2.2)), arms: during(t, 1.4, 2.6) * 0.8 });
  },
};
