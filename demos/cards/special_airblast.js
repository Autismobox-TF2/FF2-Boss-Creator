// The boss blows a player away with a flamethrower
import { COLORS as C, during, go, hop, land, mix, part } from '../kit.js';
import { flamer } from '../things.js';

export default {
  seconds: 4, still: 1.4,
  draw(s, t) {
    const NOW = 1.1, p = go(t, NOW, NOW + 0.5), at = [mix(2.9, 4.3, p), 1.7, hop(t, NOW, NOW + 0.5, 0.5)];
    s.boss([1.2, 1.7], { look: 0.8, reach: 1, hold: b => b.at(0, 0, flamer, { size: 1.4 }) }, { squash: land(t - NOW) * 0.6 });
    for (let i = 0; i < 5; i++) { const q = part(t, NOW - 0.05 + i * 0.03, NOW + 0.3 + i * 0.03); if (q > 0 && q < 1) s.thing([mix(2.5, 3.9, q), 1.7 + (i - 2) * 0.18 * q, 0.75], b => { b.c.beginPath(); b.c.arc(-0.2, 0, 0.18 + q * 0.3, -0.9, 0.9); b.c.lineWidth = 0.07; b.c.strokeStyle = C.white; b.c.stroke(); }, { alpha: 0.8 * (1 - q), front: 0.5 }); }
    s.man(at, { kind: 'soldier', look: -0.8, arms: during(t, NOW, 2.2) }, { turn: Math.sin(p * 3.14) * 0.5, squash: land(t - NOW - 0.5) });
    s.effect([4.3, 1.7], t - NOW - 0.55);
  },
};
