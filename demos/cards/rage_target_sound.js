// A sound comes from a player, not from the boss
import { COLORS as C, during, land, part, wave } from '../kit.js';
import { speaker } from '../things.js';

export default {
  seconds: 3.8, still: 1.6,
  draw(s, t) {
    const NOW = 1.2, at = [3.7, 1.7];
    s.boss([1.2, 1.7], { look: 0.8, reach: during(t, 0.6, 1.5) }, { squash: land(t - 0.9) * 0.5 });
    s.man(at, { kind: 'spy', look: t < NOW ? -0.8 : wave(t, 0.6, 0.8), arms: during(t, NOW, 2.9) * 0.8 }, { squash: land(t - NOW) });
    s.sign(at, speaker, t - NOW, { long: 1.8, high: 1.25, size: 1.8 });
    for (const i of [0, 1, 2]) { const p = part(t, NOW + i * 0.4, NOW + 0.8 + i * 0.4); if (p > 0 && p < 1) s.ring(at, p * 2, C.white, 0.7 * (1 - p), 0.06); }
  },
};
