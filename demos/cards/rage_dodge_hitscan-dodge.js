// Time goes slower, and the boss runs out of the way of every bullet
import { COLORS as C, during, mix, part, wave } from '../kit.js';
import { gun, leftward } from '../things.js';

export default {
  seconds: 4.6, still: 2.2,
  draw(s, t) {
    const on = during(t, 0.8, 3.8, 0.2), sway = on * wave(t - 0.8, 1.1, 0.8), at = [1.4, 1.7 + sway];
    for (const i of [2, 1]) if (on > 0.5) s.boss([1.4, 1.7 + on * wave(t - 0.8 - i * 0.07, 1.1, 0.8)], { look: 0.8 }, { alpha: 0.22, tint: [C.blu, 0.8], shadow: 0, front: -0.05 });
    s.boss(at, { look: 0.8, arms: on * 0.3 + during(t, 0.4, 0.9, 0.2) * 0.7, step: on * wave(t, 0.3) }, { tint: [C.blu, on * 0.25] });
    s.man([4.4, 1.7], { kind: 'sniper', look: -0.8, reach: 1, hold: leftward(gun) });
    for (let i = 0; i < 7; i++) { const from = 0.95 + i * 0.4, p = part(t, from, from + 1); if (p > 0 && p < 1 && from < 3.4) s.thing([mix(4, -0.8, p), 1.7 - Math.sign(wave(from + 0.55 - 0.8, 1.1)) * 0.35, 0.55], b => b.line([[0, 0], [0.45, 0]], 0.02, C.white).line([[0, 0], [0.12, 0]], 0.05, C.fireLight), { shadow: 0.06 }); }
    s.cover(C.iceDark, on * 0.12);
  },
};
