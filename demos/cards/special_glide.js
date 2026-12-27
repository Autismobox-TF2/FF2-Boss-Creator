// The boss jumps off a roof and glides down slowly
import { COLORS as C, during, ease, land, mix, part, wave } from '../kit.js';
import { wall } from '../things.js';

export default {
  unit: 62, seconds: 4.4, still: 2,
  draw(s, t) {
    const off = part(t, 0.8, 3.4), x = t < 0.8 ? 0.9 : mix(0.9, 4.1, off), z = t < 0.8 ? 1.05 : t < 1.1 ? 1.05 + 0.4 * ease(part(t, 0.8, 1.1)) : 1.45 * (1 - part(t, 1.1, 3.4)), on = during(t, 1.1, 3.3, 0.2);
    s.thing([0.9, 1.75], b => wall(b, 1.3, 1));
    s.boss([x, 1.6, z], { look: 0.8, reach: on, reachLeft: on, crouch: t < 0.8 ? during(t, 0.4, 0.6, 0.2) * 0.6 : 0 }, { squash: land(t - 3.4) * 0.6, turn: on * (0.12 + wave(t, 1.2, 0.05)), front: 1, shadow: t > 1.4 ? 0.32 : 0 });
    if (on) for (let i = 0; i < 4; i++) { const q = (t * 1.5 + i / 4) % 1; s.thing([x - 0.7 + i * 0.4, 1.6, z + 0.2 + q * 0.5], b => b.line([[0, 0], [0, 0.18]], 0.025, C.white), { alpha: on * (1 - q) * 0.7, front: 0.9 }); }
  },
};
