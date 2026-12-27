// Every footstep of the boss shakes the ground
import { COLORS as C, go, hop, land, mix, part, shake } from '../kit.js';

export default {
  seconds: 4, still: 1.5,
  draw(s, t) {
    const LONG = 0.65, n = Math.floor(t / LONG), p = t / LONG % 1, d = shake(p * LONG, 0.3, 0.05), x = mix(0.8, 4.2, part(t, 0.2, 3.7));
    s.boss([x, 1.5], { look: 0.8, step: (n % 2 ? 1 : -1) * Math.sin(p * 3.14) }, { size: 1.2, squash: land(p * LONG) * 0.6 });
    s.ring([x, 1.5], 0.3 + go(p, 0, 0.6) * 1.3, C.groundDark, 1 - part(p, 0.3, 0.7), 0.09); s.crumbs([x, 1.6], p * LONG, [C.groundLight, C.earth], { seed: n, spread: 0.9, size: 0.06 });
    [[1.6, 2.6, 'soldier'], [3.6, 2.6, 'engineer']].forEach(([px, y, kind]) => s.man([px + d, y, hop(p, 0, 0.45, 0.13)], { kind, look: x > px ? 0.8 : -0.8, arms: 0.5 }));
  },
};
