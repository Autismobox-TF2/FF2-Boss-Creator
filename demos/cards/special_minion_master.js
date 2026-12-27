// When the boss dies, their minions are stunned
import { COLORS as C, boss, during, ease, land, part, shake, wave } from '../kit.js';

export default {
  seconds: 4.4, still: 2.2,
  draw(s, t) {
    const HIT = 1.1, on = t > HIT + 0.2, LOT = [[0.9, 1.2, 'soldier'], [1.2, 2.5, 'heavy'], [3.6, 2.4, 'scout']];
    s.rocket([5.8, 1.4, 0.8], [2.6, 1.5, 0.7], t, 0.5, HIT);
    { const p = part(t, HIT, HIT + 0.5); s.thing([2.4 + shake(t - HIT), 1.5, 0.2 * p], b => boss(b, { arms: during(t, HIT, HIT + 0.7) * 0.8 }), { shadow: 0.32, turn: -ease(p) * 1.5, tint: [C.metal, p * 0.4] }); }
    LOT.forEach(([x, y, kind], n) => { s.man([x, y], { kind, team: 'blu', look: on ? wave(t + n, 1, 0.5) : 0.8, reach: on ? 0 : x < 2 ? 0 : 0, step: on ? 0 : wave(t + n, 0.4) * 0.5 }, { squash: land(t - HIT - 0.25), turn: on ? wave(t + n, 1, 0.08) : 0 }); if (on) s.stars([x, y], t + n, 1.03); });
  },
};
