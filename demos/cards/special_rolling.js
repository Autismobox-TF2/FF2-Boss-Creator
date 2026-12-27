// The boss keeps rolling, and hurts everyone it rolls into
import { COLORS as C, during, part } from '../kit.js';

export default {
  loop: true, seconds: 3.6, still: 1.6,
  draw(s, t) {
    const p = t / 3.6, x = p * 7.4 - 1.2, turn = p * 7.4 / 0.5;
    if (x > -1.1 && x < 6.1) {
      s.thing([x, 1.8, 0.5], b => { b.circle(0, 0, 0.52, C.leather).circle(0, 0, 0.45, C.tan); for (let i = 0; i < 3; i++) { const a = i * 2.09; b.at(Math.cos(a) * 0.26, Math.sin(a) * 0.26, () => b.box(-0.1, -0.07, 0.2, 0.14, [C.khaki, C.hair, C.leatherLight][i], 0.05), { turn: a }); } b.circle(0, 0, 0.1, C.tanDark); }, { turn, shadow: 0 });
      s.thing([x, 1.8], b => b.oval(0, 0, 0.45, 0.16, '#000'), { alpha: 0.22, front: -1 });
    }
    for (const [n, [px, kind]] of [[1.6, 'soldier'], [3.6, 'engineer']].entries()) { const h = (px - 0.5 + 1.2) / 7.4 * 3.6, back = part(t, 3.2, 3.5); if (t < h + 0.6) s.fling([px, 1.75], { kind, look: -0.8, arms: during(t, h - 0.5, h) }, t - h, 1); else if (back) s.man([px, 1.75], { kind, look: -0.8 }, { alpha: back }); }
  },
};
