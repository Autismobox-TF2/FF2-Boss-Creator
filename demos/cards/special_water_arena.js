// The whole map fills up with water, and everyone swims
import { COLORS as C, chance, go, wave } from '../kit.js';

export default {
  unit: 70, seconds: 5, still: 2.8,
  draw(s, t) {
    const up = go(t, 0.6, 1.8) * (1 - go(t, 4.1, 4.6)), deep = go(t, 1.6, 2.1) * (1 - go(t, 4, 4.4));
    s.boss([1.2, 1.6, deep * (0.45 + wave(t, 1.8, 0.1))], { look: 0.8, arms: deep * (0.4 + wave(t, 1.1, 0.3)), step: deep * wave(t, 0.8) }, { turn: deep * 0.3 });
    [[2.9, 1, 'soldier', 0], [3.9, 2.2, 'scout', 0.7]].forEach(([x, y, kind, d]) => s.man([x, y, deep * (0.55 + wave(t + d, 1.6, 0.12))], { kind, look: -0.8, arms: deep * (0.45 + wave(t + d, 1, 0.35)), step: deep * wave(t + d, 0.7) }, { turn: -deep * 0.3 }));
    s.screen(b => { const y = 256 - up * 236; b.c.globalAlpha = 0.45; b.box(0, y, 480, 260, C.iceDark, 0); b.c.globalAlpha = 0.9 * Math.min(1, up * 5); for (let i = 0; i < 9; i++) b.line([[i * 60 - 10 + wave(t, 2.4, 14), y + 2], [i * 60 + 22 + wave(t, 2.4, 14), y + 2]], 4, C.ice); });
    if (deep > 0.2) for (let i = 0; i < 10; i++) { const p = (t * 0.4 + chance(i)) % 1; s.thing([0.4 + chance(i + 7) * 4.2, 0.6 + chance(i + 17) * 2, p * 2], b => b.circle(0, 0, 0.05, C.ice), { alpha: deep * (1 - p), front: 0.4 }); }
  },
};
