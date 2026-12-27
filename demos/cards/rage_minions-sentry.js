// Minions come out of the boss's Sentry guns
import { COLORS as C, during, go, land, sentry, wave } from '../kit.js';

export default {
  seconds: 4.4, still: 2.3,
  draw(s, t) {
    const NOW = 1.4, LOT = [[2.8, 1.1, 'heavy'], [3.6, 2.3, 'soldier']];
    s.boss([1, 1.7], { look: 0.8, arms: during(t, 0.7, 1.8) }, { squash: land(t - NOW) });
    LOT.forEach(([x, y, kind], n) => { const from = NOW + n * 0.2; if (t < from) s.thing([x, y], b => sentry(b, { team: 'blu', aim: 0.4 }), { shadow: 0.36, squash: during(t, from - 0.4, from, 0.35) * 0.25 }); else s.man([x + go(t, 2.8, 3.6) * 0.7, y], { kind, team: 'blu', look: 0.8, arms: during(t, from, from + 0.9), step: t > 2.8 && t < 3.6 ? wave(t, 0.3) : 0 }, { squash: -land(t - from) }); s.puff([x, y], t - from + 0.06, C.blu, 1.2); });
  },
};
