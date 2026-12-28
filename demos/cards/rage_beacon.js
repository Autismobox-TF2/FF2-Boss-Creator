// A ring and a beep show where a hiding player is, again and again
import { COLORS as C, during, land, part } from '../kit.js';
import { crate, speaker } from '../things.js';

export default {
  seconds: 4.4, still: 1.5,
  draw(s, t) {
    const BEEPS = [0.9, 1.7, 2.5, 3.3];
    s.thing([2.6, 2.2], b => crate(b), { shadow: 0.3, size: 1.5 }); s.thing([3.3, 2.3], b => crate(b), { shadow: 0.3, size: 1.2 });
    s.man([2.9, 1.5], { kind: 'spy' }, { squash: Math.min(...BEEPS.map(h => t - h).filter(v => v >= 0), 9) < 0.5 ? land(Math.min(...BEEPS.map(h => t - h).filter(v => v >= 0))) * 0.4 : 0 });
    for (const h of BEEPS) { const p = part(t, h, h + 0.7); if (p > 0 && p < 1) s.ring([2.9, 1.5], p * 1.9, C.red, 1 - p, 0.09); s.sign([2.9, 1.5], speaker, t - h, { long: 0.6, high: 1.2, size: 0.8 }); }
    s.boss([0.8, 1.9], { look: 0.9, right: during(t, 1.9, 3.6, 0.2) * 0.5, reach: during(t, 1.9, 3.6, 0.2) * 0.6 }, { squash: land(t - 1.9) * 0.5 });
  },
};
