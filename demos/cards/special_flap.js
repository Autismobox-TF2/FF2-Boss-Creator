// Every press of jump in the air takes the boss higher, and costs rage
import { COLORS as C, during, ease, go, land, mix, part } from '../kit.js';

export default {
  unit: 64, seconds: 4.4, still: 2,
  draw(s, t) {
    const FLAPS = [0.8, 1.3, 1.8, 2.3], n = FLAPS.filter(f => t >= f).length, z = t < 0.4 ? 0 : t < 0.8 ? 0.35 * ease(part(t, 0.4, 0.8)) : t < 2.8 ? 0.35 + FLAPS.reduce((m, f) => m + 0.32 * go(t, f, f + 0.22) - 0.09 * part(t, f + 0.22, f + 0.5), 0) : 1.25 * (1 - part(t, 2.8, 3.4) ** 2);
    const beat = FLAPS.reduce((m, f) => Math.max(m, during(t, f - 0.1, f + 0.02, 0.1)), 0), x = mix(1, 3.8, part(t, 0.4, 3.4)), air = t > 0.4 && t < 3.4;
    s.boss([x, 1.7, z], { look: 0.8, left: air ? beat : 0, right: air ? beat : 0 }, { squash: land(t - 3.4) });
    for (const f of FLAPS) { const q = part(t, f, f + 0.35); if (q > 0 && q < 1) s.thing([x, 1.7, z - 0.1 - q * 0.3], b => { for (const w of [-0.25, 0, 0.25]) b.line([[w - 0.07, 0], [w + 0.07, 0]], 0.05, C.white); }, { alpha: 0.8 * (1 - q) }); }
    s.bar([x, 1.7, z], 1 - n * 0.17, C.fire, 1.5);
  },
};
