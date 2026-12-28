// The ÜberCharge of a Medic is always full
import { COLORS as C, during, go, land } from '../kit.js';
import { medigun } from '../things.js';

export default {
  seconds: 4.8, still: 2.6,
  draw(s, t) {
    const USE = 1.9, full = t < 0.8 ? 0.3 : t < 1.1 ? go(t, 0.8, 1.05, 0.3, 1) : 1, on = during(t, USE, 4);
    s.effect([1.5, 1.7], t - 0.7, C.iceDark);
    s.beam([2.05, 1.7, 0.45], [3.3, 1.7, 0.5], 0.09, C.red, C.white, during(t, 0.4, 4.2, 0.15) * 0.9);
    s.man([1.5, 1.7], { kind: 'medic', look: 0.8, reach: 1, hold: medigun }, { squash: land(t - 0.8) * 0.5 + land(t - USE) * 0.6, tint: [C.red, on * 0.4] });
    s.man([3.5, 1.7], { kind: 'heavy', look: 0.6 }, { squash: land(t - USE) * 0.6, tint: [C.red, on * 0.4] });
    s.bar([1.5, 1.7], full, full === 1 && Math.floor(t * 6) % 2 ? C.ice : C.iceDark, 1.35);
  },
};
