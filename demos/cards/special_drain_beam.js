// A beam from the boss's Medi Gun drains the enemy in front of it
import { COLORS as C, during, go, mix, wave } from '../kit.js';
import { medigun } from '../things.js';

export default {
  seconds: 4, still: 1.8,
  draw(s, t) {
    const on = during(t, 0.8, 2.8, 0.15), at = [3.7, 1.7];
    s.boss([1, 1.7], { look: 0.8, reach: go(t, 0.3, 0.6), hold: b => b.at(0, 0, medigun, { size: 1.3 }) });
    if (on > 0.05) { const wob = i => [mix(2.35, at[0] - 0.1, i / 8), 1.7, 0.8 - i / 8 * 0.3 + wave(t + i * 0.09, 0.4, 0.07) * (i % 8 ? 1 : 0)]; for (let i = 0; i < 8; i++) s.beam(wob(i), wob(i + 1), 0.13 * on, C.red, '#ffb3a8'); for (let i = 0; i < 4; i++) { const p = 1 - (t * 1.4 + i / 4) % 1; s.thing([mix(2.4, 3.6, p), 1.7, 0.8 - p * 0.3], b => b.circle(0, 0, 0.06, C.white), { front: 4 }); } }
    s.hurt(at, { kind: 'soldier' }, [0.95, 1.4, 1.85, 2.3, 2.75].map(h => t - h));
    s.bar(at, 1 - go(t, 0.9, 2.9) * 0.8, C.heal, 1.25);
  },
};
