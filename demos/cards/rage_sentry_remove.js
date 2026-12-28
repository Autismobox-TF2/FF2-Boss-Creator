// The boss's own Sentry guns vanish
import { COLORS as C, during, go, land, sentry, wave } from '../kit.js';

export default {
  seconds: 4.4, still: 1.75,
  draw(s, t) {
    const NOW = 1.6, LOT = [[3, 1.2], [4.1, 2.2]];
    s.boss([1.2, 1.7], { look: 0.8, right: during(t, 1, 2), left: during(t, 1, 2) }, { squash: land(t - NOW + 0.2) });
    s.effect([1.2, 1.7], t - NOW + 0.2);
    LOT.forEach(([x, y], n) => { const now = NOW + n * 0.15, gone = go(t, now, now + 0.18); if (gone < 1) s.thing([x, y], b => sentry(b, { team: 'blu', aim: 0.3 + wave(t + n, 2.4, 0.25) }), { shadow: 0.36, size: 1 - gone * 0.8, alpha: 1 - gone * 0.7, squash: -gone * 0.4 }); s.puff([x, y], t - now, C.smoke); s.crumbs([x, y, 0.4], t - now, [C.blu, C.white], { seed: n + 2, spread: 0.7 }); });
  },
};
