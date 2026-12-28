// A player shoots into the sky and bursts into fireworks
import { COLORS as C, chance, flame, part, star } from '../kit.js';

export default {
  unit: 54, tiles: [6, 3], seconds: 4, still: 1.7,
  draw(s, t) {
    const NOW = 0.8, B = 1.4, p = part(t, NOW, B), z = p * p * 2.3, out = part(t, B, B + 1);
    s.effect([3, 1.7], t - NOW + 0.1);
    if (t < B) { s.man([3, 1.7, z], { kind: 'scout', arms: p > 0 ? 1 : 0 }); if (p > 0) for (const i of [-0.1, 0.1]) s.thing([3 + i, 1.7, z], b => b.at(0, 0, c => flame(c, t), { wide: 1.3, high: -1.6 })); }
    if (out > 0 && out < 1) for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283, r = (1 - (1 - out) ** 3) * (i % 3 ? 1.5 : 0.9); s.thing([3 + Math.cos(a) * r, 1.7, 2.8 + Math.sin(a) * r * 0.75 - out * out * 0.5], b => star(b, 0.08, [C.fireLight, C.red, C.gold, C.fire][i % 4]), { alpha: 1 - out, front: 3, turn: t * 4 + i }); }
    s.man([1.2, 2.1], { kind: 'pyro', look: 0.8, arms: part(t, B, B + 0.2) * (0.6 + chance(Math.floor(t * 6)) * 0.4) });
  },
};
