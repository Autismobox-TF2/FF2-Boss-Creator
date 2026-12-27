// The boss throws a toolbox, and a Sentry gun stands where it lands
import { COLORS as C, go, land, mix, part, sentry } from '../kit.js';

export default {
  seconds: 4.4, still: 3,
  draw(s, t) {
    const p = part(t, 0.8, 1.6);
    s.boss([0.8, 1.7], { look: 0.8, right: go(t, 0.4, 0.65) * (1 - go(t, 0.75, 1)) });
    if (t < 1.6) s.thing([mix(1.25, 3.2, p), 1.7, mix(1.35, 0, p) + 3 * p * (1 - p)], b => b.box(-0.24, -0.26, 0.48, 0.26, C.bluDark, 0.03).box(-0.24, -0.26, 0.48, 0.17, C.blu, 0.03).line([[-0.08, -0.31], [0.08, -0.31]], 0.04, C.metalLight), { turn: p * 6.283, shadow: 0.2, front: 0.2, alpha: t > 0.4 ? 1 : 0 });
    s.puff([3.2, 1.7], t - 1.65, C.metalLight);
    if (t > 1.7) s.thing([3.2, 1.7], b => sentry(b, { team: 'blu', aim: t < 2.3 ? 0.8 : 0.3, kick: t > 2.3 && t < 3.4 ? (t * 12) % 1 : 0 }), { shadow: 0.36, squash: land(t - 1.72) });
    if (t > 2.3 && t < 3.4) for (const i of [0, 1]) { const q = (t * 4 + i / 2) % 1; s.thing([mix(3.6, 4.3, q), mix(1.8, 2.3, q), 0.52], b => b.line([[0, 0], [0.1, 0.03]], 0.035, C.fireLight), { front: 0.3 }); }
    s.hurt([4.4, 2.35], { kind: 'pyro' }, [2.4, 2.8, 3.2].map(h => t - h));
  },
};
