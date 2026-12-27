// Other music starts for everyone, and they move to it
import { COLORS as C, during, land, wave } from '../kit.js';
import { note } from '../things.js';

export default {
  seconds: 5, still: 3.2,
  draw(s, t) {
    const NOW = 1.7, on = t >= NOW, beat = on ? 0.45 : 0.9, b1 = Math.abs(wave(t - NOW, beat * 2)), color = on ? C.fire : C.iceDark;
    s.boss([2.5, 1.5], { left: on ? 0.5 + wave(t, beat * 2, 0.4) : during(t, 1.3, 1.7), right: on ? 0.5 - wave(t, beat * 2, 0.4) : during(t, 1.3, 1.7) }, { squash: land(t - NOW) + b1 * (on ? 0.1 : 0.03) });
    [[1, 1.3, 'soldier'], [4, 1.3, 'heavy'], [1.4, 2.5, 'scout'], [3.7, 2.5, 'medic']].forEach(([x, y, kind], n) => s.man([x, y, on ? b1 * 0.12 : 0], { kind, look: x < 2.5 ? 0.6 : -0.6, arms: on ? 0.3 + b1 * 0.3 : 0 }, { turn: wave(t, beat * 2, on ? 0.1 : 0.05), squash: land(t - NOW) * 0.5 }));
    for (let i = 0; i < 5; i++) { const p = (t * (on ? 0.7 : 0.35) + i / 5) % 1; s.thing([0.5 + i, 1, 1 + p * 0.7], b => note(b, color), { size: 1.1, alpha: Math.sin(p * 3.14) * (1 - during(t, NOW - 0.2, NOW, 0.15)), front: 3, turn: wave(t + i, 1.2, 0.2) }); }
  },
};
