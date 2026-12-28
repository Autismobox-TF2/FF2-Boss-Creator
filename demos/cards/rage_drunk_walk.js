// A player walks in a strange way, sometimes slow and sometimes fast
import { COLORS as C, wave } from '../kit.js';

export default {
  loop: true, seconds: 5, still: 1.2,
  draw(s, now) {
    const t = now + 0.13;
    const a = t / 5 * 2 * Math.PI, w = a + Math.sin(a * 3) * 0.28, x = 2.5 + Math.cos(w) * 1.5 + Math.sin(a * 5) * 0.18, y = 1.7 + Math.sin(w) * 0.75;
    for (let i = 1; i < 12; i++) { const b = a - i * 0.17, v = b + Math.sin(b * 3) * 0.28; s.spotOn([2.5 + Math.cos(v) * 1.5 + Math.sin(b * 5) * 0.18, 1.7 + Math.sin(v) * 0.75], 0.055, C.groundDark, 0.9 - i * 0.07); }
    s.man([x, y], { kind: 'demoman', look: -Math.sin(a), step: wave(t, 0.5), left: 0.3 + wave(t, 1, 0.25), right: 0.3 - wave(t, 1, 0.25) }, { turn: wave(t, 1, 0.2) });
    for (const i of [0, 1, 2]) { const p = (t * 0.8 + 0.1 + i / 3) % 1; s.thing([x + Math.sin(p * 6 + i) * 0.16, y, 1 + p * 0.5], b => b.circle(0, 0, 0.05 + p * 0.03, C.ice), { alpha: 1 - p, front: 1 }); }
  },
};
