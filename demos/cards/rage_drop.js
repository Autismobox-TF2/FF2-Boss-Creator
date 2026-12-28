// The boss is in midair, and suddenly falls fast to the ground
import { COLORS as C, ease, go, land, part } from '../kit.js';

export default {
  unit: 62, seconds: 3.8, still: 1.6,
  draw(s, t) {
    const NOW = 1.5, HIT = 1.75, high = 1.35, z = t < NOW ? high * ease(part(t, 0.3, 1.1)) : high * (1 - part(t, NOW, HIT) ** 1.6), falls = t > NOW && t < HIT;
    s.boss([3, 1.7, z], { look: 0.4, arms: t > 0.3 && t < HIT ? 1 - go(t, NOW, NOW + 0.1) * 0.4 : 0 }, { squash: falls ? -0.18 : t < 0.8 ? land(t - 0.3) * 0.5 : land(t - HIT) });
    if (t > NOW - 0.1 && t < NOW + 0.5) s.ring([3, 1.7, high], 0.25 + go(t, NOW - 0.1, NOW + 0.3) * 0.6, C.fire, 1 - part(t, NOW + 0.1, NOW + 0.45), 0.09);
    if (falls) for (const x of [-0.4, 0, 0.4]) s.thing([3 + x, 1.7, z + 1.35], b => b.line([[0, 0], [0, -0.6]], 0.05, C.white), { alpha: 0.85, front: 1 });
    s.sign([4.1, 1.7], b => b.line([[0, -0.3], [0, 0.18]], 0.12, C.fireLight).line([[-0.18, 0.02], [0, 0.22], [0.18, 0.02]], 0.12, C.fireLight), t - NOW + 0.15, { long: 0.9, high: 1, size: 1.4 });
    s.crumbs([3, 1.8, 0.1], t - HIT, [C.groundLight, C.earth], { spread: 1.2, size: 0.08, count: 14 }); s.ring([3, 1.7], go(t, HIT, HIT + 0.4) * 1.4, C.groundDark, t > HIT ? 1 - part(t, HIT + 0.2, HIT + 0.5) : 0, 0.1);
  },
};
