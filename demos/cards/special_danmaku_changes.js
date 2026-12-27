// The weapons of players work differently against this boss
import { COLORS as C, land } from '../kit.js';
import { gun, launcher } from '../things.js';

export default {
  seconds: 4.4, still: 2.3,
  draw(s, t) {
    const NOW = 1.4, on = t > NOW;
    s.boss([0.9, 1.7], { look: 0.8 }, { squash: land(t - 2.5) * 0.3 + land(t - 0.9) * 0.2 });
    [[3.2, 1.1, 'soldier', launcher], [4.3, 2.2, 'medic', gun]].forEach(([x, y, kind, weapon], n) => {
      s.man([x, y], { kind, look: -0.8, reach: 1, hold: b => { b.tint = on ? [C.purple, 0.65] : null; b.at(0, 0, weapon, { wide: on ? -1.35 : -1, high: on ? 1.35 : 1 }); b.tint = null; } }, { squash: land(t - NOW - n * 0.1) });
      s.crumbs([x + 0.5, y, 0.5], t - NOW - n * 0.1, [C.purple, C.white], { seed: n + 1 });
    });
    s.rocket([2.6, 1.1, 0.5], [1.4, 1.6, 0.6], t, 0.5, 0.9, { size: 0.8, blast: 0.6 });
    for (const i of [-1, 0, 1]) s.rocket([2.6, 1.1, 0.5], [1.4, 1.6 + i * 0.5, 0.6 + i * 0.1], t, 2.1, 2.5, { size: 0.8, blast: 0.6, seed: i + 5 });
  },
};
