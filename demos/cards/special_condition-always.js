// The boss always has a condition, such as crits, from the moment they spawn
import { COLORS as C, chance, during, land, mix, star, wave } from '../kit.js';
import { axe } from '../things.js';

export default {
  seconds: 4, still: 2.4,
  draw(s, t) {
    const IN = 0.6, HIT = 2.4, hit = during(t, HIT - 0.12, HIT + 0.15, 0.12), beat = 0.5 + wave(t, 0.6, 0.5);
    s.puff([1.7, 1.7], t - IN + 0.06, C.ice);
    if (t > IN) { s.boss([1.7, 1.7], { look: 0.8, reach: hit, hold: b => b.at(0, 0, c => { c.tint = [C.iceDark, 0.5 + beat * 0.4]; axe(c); c.tint = null; }, { size: 1.4 }), aim: mix(-0.9, 0.1, hit) }, { outline: C.ice, squash: -land(t - IN) });
      for (const i of [0, 1, 2]) { const p = (t * 1.2 + i / 3) % 1; s.thing([1.7 + (chance(i + 3) - 0.5) * 0.9, 1.7, 0.3 + p], b => star(b, 0.06, C.iceDark), { alpha: 1 - p, front: 0.5 }); } }
    s.fling([3.1, 1.7], { kind: 'soldier', look: -0.8 }, t - HIT);
  },
};
