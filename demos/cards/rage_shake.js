// The screen of a player shakes, less and less
import { chance, part } from '../kit.js';
import { rock } from '../things.js';

export default {
  seconds: 4, still: 1.2,
  draw(s, t) {
    const NOW = 0.9, left = t > NOW ? 1 - part(t, NOW, 3.4) : 0, n = Math.floor(t / 0.05), x = (chance(n) - 0.5) * 0.24 * left, z = (chance(n + 50) - 0.5) * 0.16 * left;
    s.gives([1.1 + x, 1.7, Math.max(0, z)], [3.7 + x, 1.7, 0], t, NOW - 0.1);
    s.man([3.7 + x, 1.7, Math.max(0, -z)], { kind: 'soldier', look: -0.6, arms: left * 0.7 }, { turn: x * 0.8 });
    for (let i = 0; i < 14; i++) { const p = (t * 1.6 + chance(i)) % 1; s.thing([0.3 + chance(i + 20) * 4.4 + x, 0.4 + chance(i + 40) * 2.3, 0.7 * left * p * (1 - p) * 4], b => rock(b, 0.05), { shadow: 0.06 }); }
  },
};
