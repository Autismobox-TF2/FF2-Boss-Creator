// With less gravity, every jump goes much higher
import { chance, during, hop, land } from '../kit.js';
import { rock } from '../things.js';

export default {
  unit: 62, seconds: 4.6, still: 2.8,
  draw(s, t) {
    const low = t > 1.5, on = during(t, 1.5, 3.8);
    s.boss([1.6, 1.7, hop(t, 0.3, 0.75, 0.35) + hop(t, 1.9, 3.7, 1.35)], { arms: hop(t, 1.9, 3.7, 0.8) }, { squash: land(t - 0.75) * 0.6 + land(t - 3.7) });
    s.man([3.8, 1.7, hop(t, 0.4, 0.8, 0.3) + hop(t, 2.05, 3.6, 1.2)], { kind: 'scout', look: -0.5, arms: hop(t, 2.05, 3.6, 0.8) }, { squash: land(t - 0.8) * 0.6 + land(t - 3.6) });
    if (low) for (let i = 0; i < 12; i++) { const p = (t * 0.35 + chance(i)) % 1; s.thing([0.4 + chance(i + 20) * 4.2, 0.4 + chance(i + 40) * 2.2, p * 1.5], b => rock(b, 0.05), { alpha: on * (1 - p), shadow: 0.05, turn: t + i }); }
  },
};
