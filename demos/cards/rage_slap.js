// Players get a slap that throws them up and to a random side, without damage
import { COLORS as C, during, ease, go, land, mix, part } from '../kit.js';
import { hand } from '../things.js';

export default {
  seconds: 4.4, still: 1.68,
  draw(s, t) {
    const NOW = 1.4, LOT = [[2.6, 1, 'soldier', 1, 0], [4.1, 1.8, 'heavy', 1, 0.15], [3.1, 2.6, 'scout', -1, 0.3]];
    s.boss([1, 1.7], { look: 0.8, reach: during(t, NOW - 0.15, NOW + 0.1, 0.12) }, { squash: land(t - NOW) * 0.4 });
    s.effect([1, 1.7], t - NOW + 0.3);
    LOT.forEach(([x, y, kind, way, late], n) => {
      const now = NOW + late, p = part(t, now, now + 0.6), fly = way * ease(p) * 0.65;
      s.man([x + fly, y, p * (1 - p) * 2.6], { kind, look: t < now ? -0.8 : -way * 0.8, arms: p > 0 ? 1 - go(t, now + 0.8, now + 1.1) : 0 }, { turn: way * Math.sin(p * Math.PI) * 0.6, squash: land(t - now) * (t < now + 0.3 ? 1 : 0) + land(t - now - 0.6) });
      const q = part(t, now - 0.25, now), off = mix(0.85, 0.3, q * q) + part(t, now, now + 0.3) * 0.1, seen = go(t, now - 0.3, now - 0.15) * (1 - part(t, now + 0.12, now + 0.32));
      if (seen > 0) s.thing([x - way * off, y, 0.6], b => hand(b, C.white), { front: 0.3, size: 1.5, alpha: seen, turn: way * mix(-0.6, 0.25, q) });
      s.crumbs([x - way * 0.2, y, 0.6], t - now, [C.white, C.fireLight], { seed: n + 3, spread: 0.5 });
    });
  },
};
