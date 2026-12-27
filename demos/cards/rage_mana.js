// The boss gets mana
import { COLORS as C, during, ease, go, land, mix, part } from '../kit.js';
import { drop } from '../things.js';

export default {
  seconds: 3.6, still: 1.6,
  draw(s, t) {
    const NOW = 1.3, full = 0.2 + go(t, NOW, NOW + 0.4) * 0.6;
    s.boss([2.5, 1.7], { arms: during(t, 0.9, 2) }, { squash: land(t - NOW), size: 1.1 });
    s.effect([2.5, 1.7], t - NOW, C.iceDark); s.bar([2.5, 1.7], full, C.iceDark, 1.75, 1, 1.7);
    for (let i = 0; i < 9; i++) { const p = part(t, 0.7 + i * 0.06, NOW + i * 0.05); if (p > 0 && p < 1) s.thing([mix(2.5 + Math.cos(i * 0.7) * 2, 2.5, ease(p)), 1.7, mix(1 + Math.sin(i * 0.7) * 1.2, 1.7, ease(p))], b => drop(b), { front: 4, size: 0.9 }); }
  },
};
