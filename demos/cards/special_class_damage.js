// The same shot takes more health from the boss when another class fires it
import { COLORS as C, go, land, mix, part, shake } from '../kit.js';
import { gun, leftward } from '../things.js';

export default {
  seconds: 4.8, still: 2.6,
  draw(s, t) {
    const HITS = [0.9, 2.5], full = 1 - go(t, 0.9, 1.05) * 0.12 - go(t, 2.5, 2.7) * 0.5, last = Math.min(...HITS.map(h => t - h).filter(v => v >= 0), 9);
    s.boss([1.3 + shake(last), 1.7], { look: 0.8 }, { squash: land(t - 0.9) * 0.4 + land(t - 2.5) });
    s.bar([1.3, 1.7], full, full > 0.5 ? C.heal : C.gold, 1.65, 1, 1.4);
    [['scout', 0.9, 1.1, 0.06], ['engineer', 2.5, 2.3, 0.13]].forEach(([kind, h, y, big]) => {
      s.man([4, y], { kind, look: -0.8, reach: 1, hold: leftward(gun) }, { squash: land(t - h + 0.25) * 0.5 });
      const p = part(t, h - 0.25, h); if (p > 0 && p < 1) s.thing([mix(3.6, 1.6, p), mix(y, 1.7, p), 0.6], b => b.line([[0, 0], [big * 2.5, 0]], big, C.fireLight), { front: 0.3 });
    });
    s.crumbs([1.5, 1.8, 0.7], t - 0.9, C.red, { count: 4, spread: 0.4 }); s.crumbs([1.5, 1.8, 0.7], t - 2.5, [C.red, C.redDark], { spread: 0.9, size: 0.06, count: 14 });
  },
};
