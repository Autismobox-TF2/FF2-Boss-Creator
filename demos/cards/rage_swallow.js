// The boss breathes players in, swallows them and spits them out again
import { COLORS as C, chance, during, ease, go, land, mix, part, wave } from '../kit.js';

export default {
  seconds: 5, still: 1.6,
  draw(s, t) {
    const IN = [1.7, 2], OUT = [3.2, 3.4], full = go(t, 1.7, 2.1) * (1 - go(t, 3.1, 3.4)), suck = during(t, 0.7, 2, 0.2);
    s.boss([1.3, 1.7], { look: 0.8, left: suck * 0.2, right: suck * 0.2 }, { squash: land(t - 1.7) + land(t - 2) * 0.7 + full * wave(t, 0.5, 0.05) - land(t - 3.2) * 0.8, size: 1 + full * 0.22 });
    if (suck) for (let i = 0; i < 7; i++) { const p = (t * 1.6 + i / 7) % 1, y = (chance(i) - 0.5) * 0.9; s.thing([mix(4, 1.7, p), 1.7, 0.95 + y * (1 - p)], b => b.line([[0, 0], [0.3 * (1 - p) + 0.06, y * 0.05]], 0.03, C.white), { alpha: suck * p * 0.8, front: 1 }); }
    [[3.6, 1.2, 'scout'], [3.9, 2.2, 'medic']].forEach(([x, y, kind], n) => {
      const p = ease(part(t, 0.9 + n * 0.2, IN[n])), q = part(t, OUT[n], OUT[n] + 0.6);
      if (p < 1) s.man([mix(x, 1.6, p), mix(y, 1.75, p), p * 0.75], { kind, look: -0.6, arms: go(t, 0.7, 1) }, { size: 1 - p * 0.8, turn: -p * 1.2, front: 0.3 });
      else if (q > 0) s.man([mix(1.8, x, q), mix(1.75, y, q), (1 - q) * 0.8 + 2.4 * q * (1 - q)], { kind, arms: q < 1 ? 1 : 1 - go(t, OUT[n] + 0.8, OUT[n] + 1.1) }, { size: 0.4 + 0.6 * Math.min(1, q * 2), turn: q * 6.283, squash: land(t - OUT[n] - 0.6), tint: [C.heal, 0.35] });
    });
  },
};
