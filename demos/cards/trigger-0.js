// The boss has full rage, and uses it
import { COLORS as C, during, go, land, part } from '../kit.js';

export default {
  seconds: 4, still: 2,
  draw(s, t) {
    const NOW = 1.8, full = t < NOW ? 0.55 + part(t, 0.2, 1.3) * 0.45 : 1 - go(t, NOW, NOW + 0.3);
    s.boss([2.5, 1.7], { arms: during(t, 1.5, 2.9) }, { squash: land(t - NOW), size: 1.1, tint: [C.fire, during(t, 1.3, 2.1) * 0.25] });
    s.bar([2.5, 1.7], full, full >= 1 ? C.fireLight : C.fire, 1.75, 1, 1.7);
    s.effect([2.5, 1.7], t - NOW); for (const i of [0, 1]) s.ring([2.5, 1.7], go(t, NOW + i * 0.2, NOW + 0.6 + i * 0.2) * 2.6, C.fireLight, t > NOW + i * 0.2 ? 1 - part(t, NOW + 0.3 + i * 0.2, NOW + 0.7 + i * 0.2) : 0, 0.08);
  },
};
