// The Sentry gun that the boss built shoots
import { COLORS as C, during, land, mix, sentry } from '../kit.js';

export default {
  seconds: 4.4, still: 2.3,
  draw(s, t) {
    const PUT = 0.9, SHOT = 2, on = t > SHOT;
    s.boss([1.2, 1.7], { look: 0.8, reach: during(t, 0.5, 1.1), arms: during(t, SHOT, 2.8) }, { squash: land(t - SHOT - 0.1) });
    s.puff([2.5, 1.8], t - PUT + 0.06); if (t > PUT) s.thing([2.5, 1.8], b => sentry(b, { team: 'blu', aim: 0, kick: on && t < 3.2 ? t * 8 % 1 : 0 }), { shadow: 0.36, squash: -land(t - PUT) });
    if (on && t < 3.2) for (const i of [0, 1, 2]) { const p = (t * 3 + i / 3) % 1; s.thing([mix(3, 4.3, p), 1.8, 0.55], b => b.line([[0, 0], [0.14, 0]], 0.04, C.fireLight), { front: 0.3 }); }
    s.hurt([4.5, 1.8], { kind: 'pyro' }, [2.15, 2.55, 2.95].map(h => t - h));
    s.effect([1.2, 1.7], t - SHOT - 0.1);
  },
};
