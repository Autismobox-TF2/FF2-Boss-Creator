// The boss runs out of ammo, and gets new ammo
import { COLORS as C, during, go, land, mix, part } from '../kit.js';
import { ammo, minigun } from '../things.js';

export default {
  seconds: 4.2, still: 2.2,
  draw(s, t) {
    const NOW = 1.9, full = t < NOW ? 1 - part(t, 0.3, 1.2) : go(t, NOW, NOW + 0.35) - part(t, 2.5, 3.8) * 0.5, fire = (t > 0.3 && t < 1.2) || (t > 2.5 && t < 3.8), kick = fire ? (t * 10) % 1 : 0;
    s.boss([1.3, 1.7], { look: 0.8, reach: 1, left: during(t, 1.5, 2, 0.2), hold: b => b.at(-kick * 0.05, 0, minigun, { size: 1.4 }) }, { squash: land(t - NOW) });
    if (fire) for (const i of [0, 1, 2]) { const p = (t * 3 + i / 3) % 1; s.thing([mix(2.8, 5.6, p), 1.7, 0.8], b => b.line([[0, 0], [0.16, 0]], 0.04, C.fireLight), { front: 0.3 }); }
    if (t > 1.5 && t < NOW) s.thing([1.3, 1.8, 1.7 * (1 - part(t, 1.5, NOW) ** 2) + 0.6], ammo, { front: 1 });
    s.crumbs([1.3, 1.8, 0.8], t - NOW, [C.gold, C.fireLight]);
    s.bar([1.3, 1.7], full, C.gold, 1.6);
  },
};
