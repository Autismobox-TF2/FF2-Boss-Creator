// The boss puts down a Sentry gun, which shoots at players
import { COLORS as C, during, land, mix, sentry } from '../kit.js';

export default {
  seconds: 4.4, still: 2.4,
  draw(s, t) {
    s.boss([1, 1.7], { look: 0.8, crouch: during(t, 0.5, 1, 0.25), reach: during(t, 0.5, 1, 0.25) });
    s.puff([2.1, 1.8], t - 0.95, C.metalLight);
    if (t > 1) s.thing([2.1, 1.8], b => sentry(b, { team: 'blu', aim: 0, kick: t > 1.7 && t < 3 ? (t * 12) % 1 : 0 }), { shadow: 0.36, squash: land(t - 1.05) });
    if (t > 1.7 && t < 3) for (const i of [0, 1, 2]) { const p = (t * 3 + i / 3) % 1; s.thing([mix(2.6, 4, p), 1.8, 0.55], b => b.line([[0, 0], [0.12, 0]], 0.035, C.fireLight), { front: 0.3 }); }
    s.hurt([4.2, 1.8], { kind: 'soldier' }, [1.8, 2.15, 2.5, 2.85].map(h => t - h));
  },
};
