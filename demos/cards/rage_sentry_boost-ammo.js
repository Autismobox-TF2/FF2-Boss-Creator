// An empty Sentry gun of the boss gets new ammo and shoots again
import { COLORS as C, during, go, land, mix, part, sentry } from '../kit.js';
import { ammo } from '../things.js';

export default {
  seconds: 4.2, still: 2.3,
  draw(s, t) {
    const full = go(t, 1.1, 1.6), on = t > 1.9 && t < 3.3;
    s.boss([0.8, 1.7], { look: 0.8, right: during(t, 0.4, 1.1) }, { squash: land(t - 0.65) * 0.5 });
    s.thing([2.5, 1.7], b => sentry(b, { team: 'blu', aim: t < 1.1 ? 0.45 : mix(0.45, 0, full), kick: on ? (t * 12) % 1 : 0 }), { shadow: 0.36, squash: land(t - 1.2), tint: [C.black, 0.4 * (1 - full)] });
    s.thing([2.5, 1.7, 1.2 - part(t, 0.7, 1.1) ** 2 * 0.6], ammo, { alpha: t > 0.65 && t < 1.1 ? 1 : 0, front: 0.2 });
    s.bar([2.5, 1.7], full, C.gold, 1.25);
    if (on) for (const i of [0, 1, 2]) { const p = (t * 3 + i / 3) % 1; s.thing([mix(3, 4, p), 1.7, 0.55], b => b.line([[0, 0], [0.12, 0]], 0.035, C.fireLight), { front: 0.3 }); }
    s.hurt([4.2, 1.7], { kind: 'scout' }, [2, 2.4, 2.8, 3.2].map(h => t - h));
  },
};
