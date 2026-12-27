// Enemies, rockets and Sentry guns freeze in time, and only the boss still moves
import { COLORS as C, during, go, land, mix, sentry, wave } from '../kit.js';
import { launcher } from '../things.js';

export default {
  seconds: 5.4, still: 2.5,
  draw(s, t) {
    const FROM = 1.3, TO = 3.9, g = t < FROM ? t : Math.max(FROM, t - (TO - FROM)), on = during(t, FROM, TO - 0.1, 0.15), walk = go(t, 1.8, 3.5);
    s.boss([mix(0.9, 3, walk), mix(1.5, 2.45, walk)], { look: 0.8, step: walk > 0 && walk < 1 ? wave(t, 0.5) : 0, arms: during(t, 0.8, 1.5) }, { squash: land(t - 1.25) * 0.6 });
    s.cover('#808a96', on * 0.22);
    s.man([4.1 - g * 0.12, 0.7], { kind: 'soldier', look: -0.8, step: g < 1.6 ? wave(g, 0.32) : 0, reach: 1, hold: b => b.at(0, 0, launcher, { wide: -1, high: 1 }) }, { tint: [C.metal, on * 0.6] });
    s.thing([4.2, 1.7], b => sentry(b, { aim: 3.1 + wave(g, 1.6, 0.4) }), { shadow: 0.36, tint: [C.metal, on * 0.6] });
    s.rocket([3.4, 0.7, 0.6], [0.5, 0.75, 0.5], g, 0.85, 1.9, { seed: 4 });
  },
};
