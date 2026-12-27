// The boss gets faster as it loses health
import { COLORS as C, chance, go, land, part } from '../kit.js';

export default {
  seconds: 4.8, still: 3.4,
  draw(s, t) {
    const u = t + Math.max(0, t - 1.2) ** 1.7 * 0.55, x = (1.1 + u * 0.62) % 7.4 - 1.2, left = 1 - go(t, 0.8, 1.1) * 0.3 - go(t, 1.9, 2.2) * 0.3 - go(t, 3, 3.3) * 0.25, fast = part(t, 1.2, 4.8);
    s.boss([x, 1.7], { look: 0.8, step: Math.sin(u * 10), arms: fast * 0.2 }, { turn: fast * 0.14, squash: (land(t - 0.8) + land(t - 1.9) + land(t - 3)) * 0.4 });
    s.bar([x, 1.7], left, left > 0.5 ? C.heal : left > 0.3 ? C.gold : C.red, 1.5);
    for (const h of [0.8, 1.9, 3]) s.crumbs([x, 1.7, 0.7], t - h, C.red, { seed: h * 9, spread: 0.6 });
    if (fast > 0.3) for (let i = 0; i < 5; i++) s.thing([x - 0.55 - chance(i + Math.floor(t * 9)) * 0.4, 1.7, 0.15 + i * 0.25], b => b.line([[0, 0], [-0.45 * fast, 0]], 0.035, C.white), { alpha: 0.8 * fast });
  },
};
