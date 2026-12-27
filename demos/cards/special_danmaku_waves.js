// Players have to stay alive until the clock runs out, wave after wave
import { COLORS as C, during, land, mix, part, wave } from '../kit.js';
import { clock } from '../things.js';

export default {
  seconds: 5.2, still: 2.6,
  draw(s, t) {
    const WAVE = 2.4, shots = [0.3, 0.8, 1.3, 1.8, 2.7, 3, 3.3, 3.6, 3.9, 4.2];
    s.boss([0.8, 1.7], { look: 0.8, reach: Math.max(...shots.map(v => during(t, v - 0.05, v + 0.12, 0.08))) }, { squash: land(t - WAVE) });
    s.man([3.4, 1.7 + wave(t, 1.1, 0.8)], { kind: 'scout', look: -0.8, step: wave(t, 0.26), arms: 0.2 });
    shots.forEach((v, n) => { const p = part(t, v, v + 0.9), y = 1.7 - wave(v + 0.55, 1.1, 0.8) * (n % 2 ? 1 : 0.6); if (p > 0 && p < 1) s.thing([mix(1.7, 6, p), mix(1.7, y, Math.min(1, p * 2)), 0.45], b => b.circle(0, 0, 0.11, C.purple).circle(0, 0, 0.06, C.white), { shadow: 0.1 }); });
    s.thing([2.5, 0.5, 1.15], b => clock(b, t < WAVE ? t / WAVE : (t - WAVE) / 2.8, t < WAVE ? C.fire : C.red), { front: 4, size: 1.2, squash: land(t - WAVE) });
  },
};
