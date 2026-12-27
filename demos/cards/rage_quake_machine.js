// A machine drops down and pounds the ground, and the players around it bounce
import { COLORS as C, during, go, hop, land, part } from '../kit.js';
import { pounder } from '../things.js';

export default {
  seconds: 4.8, still: 2,
  draw(s, t) {
    const DOWN = 0.95, HITS = [1.5, 2.1, 2.7, 3.3], next = HITS.find(h => t < h) ?? 9, up = t < HITS[0] - 0.4 ? 0 : t < 3.3 ? 1 - part(t, next - 0.12, next) : 0;
    s.boss([0.7, 1.8], { look: 0.8, right: during(t, 0.4, 1) });
    s.thing([2.8, 1.6, 3 * (1 - part(t, 0.5, DOWN) ** 2)], b => pounder(b, t > 1.1 && t < 3.3 ? up : 0), { shadow: 0.4, size: 1.05, squash: land(t - DOWN), alpha: t > 0.5 ? 1 : 0 });
    const last = HITS.findLast(h => t >= h) ?? 99;
    for (const h of HITS) { s.ring([2.8, 1.6], go(t, h, h + 0.45) * 1.7, C.groundDark, 1 - part(t, h + 0.2, h + 0.5), 0.1); s.crumbs([2.8, 1.75], t - h, [C.groundLight, C.earth], { seed: h * 9, spread: 0.7, size: 0.05 }); }
    [[1.8, 2.5, 'medic', 0.8], [4.1, 0.9, 'soldier', -0.8], [4.2, 2.3, 'scout', -0.8]].forEach(([x, y, kind, look]) => s.hurt([x, y, hop(t, last, last + 0.45, 0.5)], { kind, look }, HITS.map(h => t - h)));
  },
};
