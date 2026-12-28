// The boss slows down while an enemy looks at it
import { COLORS as C, during, land, mix, part } from '../kit.js';
import { eye } from '../things.js';

export default {
  seconds: 5.4, still: 2.6,
  draw(s, t) {
    const SEE = 1.4, AWAY = 3.6, seen = during(t, SEE, AWAY, 0.15), walk = v => v < SEE ? v * 0.75 : v < AWAY ? SEE * 0.75 + (v - SEE) * 0.12 : SEE * 0.75 + (AWAY - SEE) * 0.12 + (v - AWAY) * 0.75, u = walk(t), x = 0.5 + u;
    s.boss([x, 1.7], { look: 0.8, step: Math.sin(u * 13), arms: (1 - seen) * 0.15 }, { turn: (1 - seen) * 0.1, tint: [C.iceDark, seen * 0.2], squash: land(t - SEE) });
    s.man([4.4, 1.7], { kind: 'sniper', look: mix(0.8, -0.8, seen) }, { squash: land(t - SEE) * 0.4 });
    if (seen > 0.5) { const far = 4.2 - x - 0.35; s.thing([4.2, 1.7, 0.75], b => b.shape([[0, 0], [-far, -0.4], [-far, 0.3]], C.fireLight), { alpha: 0.3 * seen, front: 1 }); s.thing([4.4, 1.7, 1.3], eye, { front: 3, size: 1.5, squash: land(t - SEE) }); }
    if (seen < 0.4) for (let i = 0; i < 4; i++) s.thing([x - 0.6, 1.7, 0.25 + i * 0.27], b => b.line([[0, 0], [-0.3 - (i % 2) * 0.15, 0]], 0.035, C.white), { alpha: 0.7 * part(t, 0.1, 0.4) });
  },
};
