// The boss throws a rope in the air, and swings on it
import { COLORS as C, ease, go, land, mix, part } from '../kit.js';

export default {
  unit: 60, seconds: 4.6, still: 2,
  draw(s, t) {
    const HOOK = [2.6, 1.6, 2.9], on = t > 0.95 && t < 2.9, a = on ? mix(-0.95, 0.95, ease(part(t, 0.95, 2.9))) : 0, L = 1.75, up = 1.25;
    const x = t <= 0.95 ? mix(0.7, HOOK[0] - Math.sin(0.95) * L, go(t, 0.4, 0.95)) : on ? HOOK[0] + Math.sin(a) * L : mix(HOOK[0] + Math.sin(0.95) * L, 4.3, part(t, 2.9, 3.4)), low = HOOK[2] - Math.cos(0.95) * L - up, z = t <= 0.95 ? low * ease(part(t, 0.4, 0.95)) : on ? HOOK[2] - Math.cos(a) * L - up : low * (1 - part(t, 2.9, 3.4) ** 2);
    s.boss([x, 1.6, z], { look: 0.8, right: go(t, 0.5, 0.8) * (1 - go(t, 2.9, 3.2)) }, { squash: land(t - 3.4), turn: on ? -a * 0.25 : 0 });
    if (t > 0.75 && t < 2.95) { const p = part(t, 0.75, 0.95); s.beam([x + 0.42, 1.6, z + 1.24], [mix(x + 0.42, HOOK[0], p), 1.6, mix(z + 1.24, HOOK[2], p)], 0.05, C.khakiDark, C.khaki, 1, 0.2); }
    s.thing([HOOK[0], 1.6, HOOK[2] - 0.05], b => b.box(-0.6, -0.16, 1.2, 0.16, C.metal, 0.03).box(-0.6, -0.04, 1.2, 0.05, C.metalDark, 0.02), { front: 0.3 });
  },
};
