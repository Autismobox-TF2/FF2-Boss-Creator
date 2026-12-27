// The boss makes a sound
import { COLORS as C, during, go, land, part, wave } from '../kit.js';
import { speaker } from '../things.js';

export default {
  seconds: 3, still: 0.9,
  draw(s, t) {
    const NOW = 0.7, on = during(t, NOW, 2.1);
    s.boss([2.5, 1.8], { arms: on * 0.5 }, { squash: land(t - NOW) + on * wave(t, 0.25, 0.04) });
    s.thing([3.45, 1.8, 1.25], speaker, { size: 2 * go(t, NOW - 0.1, NOW + 0.1) * (1 - go(t, 2.2, 2.4)), front: 2, squash: land(t - NOW) });
    for (const i of [0, 1, 2]) { const p = part(t, NOW + i * 0.4, NOW + 0.8 + i * 0.4); if (p < 1) s.ring([2.5, 1.8], p * 2.6, C.white, p ? 0.7 * (1 - p) : 0, 0.06); }
  },
};
