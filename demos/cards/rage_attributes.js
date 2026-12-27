// A weapon gets stronger for a while, and one hit takes much more health
import { COLORS as C, during, go, land, mix } from '../kit.js';
import { sword } from '../things.js';

export default {
  seconds: 4.6, still: 2.2,
  draw(s, t) {
    const HITS = [0.7, 2.4], on = during(t, 1.4, 3.8), hit = HITS.reduce((m, h) => Math.max(m, during(t, h - 0.12, h + 0.15, 0.12)), 0);
    s.boss([1.5, 1.7], { look: 0.8, reach: hit, left: during(t, 1.2, 1.7, 0.2), hold: b => b.at(0, 0, c => { if (on > 0.4) { const old = c.tint; c.tint = [C.fire, on * 0.7]; sword(c); c.tint = old; } else sword(c); }, { size: 1 + on * 0.45 }), aim: mix(-0.9, 0.1, hit) }, { squash: land(t - 1.5) * 0.7 });
    s.effect([1.5, 1.7], t - 1.4);
    s.hurt([2.95, 1.7], { kind: 'heavy' }, HITS.map(h => t - h));
    s.bar([2.95, 1.7], 1 - go(t, 0.7, 0.8) * 0.15 - go(t, 2.4, 2.55) * 0.6, C.heal, 1.2);
  },
};
