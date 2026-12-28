// The boss takes an effect away from players, here an ÜberCharge, and can hurt them again
import { COLORS as C, during, go, land, part, wave } from '../kit.js';

export default {
  seconds: 5, still: 2,
  draw(s, t) {
    const NOW = 1.7, HITS = [0.6, 3], at = [2.7, 1.7], on = 1 - go(t, NOW, NOW + 0.12);
    s.boss([1.6, 1.7], { look: 0.8, reach: HITS.reduce((m, h) => m + during(t, h - 0.13, h + 0.12, 0.12), 0), arms: during(t, 1.3, 2.1) }, { front: 0.1, squash: land(t - NOW) });
    s.ring([1.6, 1.7], go(t, NOW - 0.05, NOW + 0.35) * 2.4, C.fire, t > NOW - 0.05 ? 1 - part(t, NOW + 0.15, NOW + 0.5) : 0, 0.08);
    [at, [4.1, 1.7]].forEach((p, n) => {
      const how = { tint: ['#f0686b', on * (0.7 + wave(t + n, 0.3, 0.1))], outline: on > 0.5 ? '#ff9a9c' : null };
      if (!n && t > HITS[1]) s.fling(p, { kind: 'heavy', look: -0.8 }, t - HITS[1]); else s.man(p, { kind: n ? 'medic' : 'heavy', look: -0.8, arms: during(t, NOW, NOW + 0.8) }, { ...how, squash: land(t - NOW) });
      s.crumbs([...p, 0.5], t - NOW, ['#ff9a9c', C.white], { seed: n + 4, spread: 1.1, size: 0.06, count: 14 });
    });
    s.crumbs([2.4, 1.8, 0.8], t - HITS[0], [C.white, C.fireLight], { spread: 0.4 }); s.crumbs([2.6, 1.8, 0.6], t - HITS[1], [C.red, C.redDark], { spread: 0.7 });
  },
};
