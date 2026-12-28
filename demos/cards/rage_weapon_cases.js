// The weapons of a player fly off in cases. Breaking one gives the weapon back
import { COLORS as C, go, hop, land, mix, part, wave } from '../kit.js';
import { launcher, shovel } from '../things.js';

export default {
  seconds: 5.2, still: 1.7,
  draw(s, t) {
    const NOW = 0.9, HIT = 3.2, x = go(t, 1.9, 2.8, 1.3, 2.7), back = t > HIT + 0.15, box = b => b.box(-0.3, -0.3, 0.6, 0.3, C.metalDark, 0.04).box(-0.3, -0.3, 0.6, 0.14, C.metal, 0.04).box(-0.06, -0.22, 0.12, 0.1, C.gold, 0.02);
    s.effect([1.3, 1.7], t - NOW + 0.1);
    s.man([x, 1.7], { kind: 'soldier', look: 0.8, reach: back || t < NOW ? 1 : t > 2.8 ? 0.6 : 0.2, right: t > 2.8 && !back ? 0.8 - part(t, 3, HIT) * 0.8 : 0, step: t > 1.9 && t < 2.8 ? wave(t, 0.3) : 0, hold: t < NOW || back ? launcher : shovel }, { squash: land(t - HIT - 0.15) });
    for (const [n, to] of [[3.4, 1.7], [0.6, 2.4]].entries()) { const p = part(t, NOW, NOW + 0.7); if (p > 0 && (n || t < HIT)) s.thing([mix(1.3, to[0], p), mix(1.7, to[1], p), 0.4 * (1 - p) + hop(t, NOW, NOW + 0.7, 0.9)], box, { shadow: 0.28, turn: p < 1 ? p * 6.283 * (n ? -1 : 1) : 0, squash: land(t - NOW - 0.7) }); }
    s.crumbs([3.4, 1.7, 0.2], t - HIT, [C.metal, C.metalDark, C.gold], { spread: 0.9, size: 0.07 });
  },
};
