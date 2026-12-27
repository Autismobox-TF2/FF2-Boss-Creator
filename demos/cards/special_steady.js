// Bullets of a Sentry gun don't push the boss back
import { COLORS as C, go, mix, sentry, wave } from '../kit.js';

export default {
  seconds: 3.8, still: 1.8,
  draw(s, t) {
    const on = t > 0.5 && t < 3, x = mix(1, 2.6, go(t, 0.7, 2.9));
    s.boss([x, 1.7], { look: 0.8, step: t > 0.7 && t < 2.9 ? wave(t, 0.6) : 0, arms: 0.1 });
    s.thing([4.3, 1.7], b => sentry(b, { aim: 3.14, kick: on ? (t * 12) % 1 : 0 }), { shadow: 0.36 });
    if (on) for (const i of [0, 1, 2]) { const p = (t * 3 + i / 3) % 1; s.thing([mix(3.8, x + 0.4, p), 1.7, 0.55], b => b.line([[0, 0], [0.12, 0]], 0.035, C.fireLight), { front: 0.3 }); }
    if (on) s.crumbs([x + 0.35, 1.7, 0.6], (t - 0.6) % 0.33, [C.fireLight, C.metalLight], { seed: Math.floor(t * 3), spread: 0.35, count: 5 });
  },
};
