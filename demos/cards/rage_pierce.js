// A hit takes away the ÜberCharge of a player, and the next one hurts
import { COLORS as C, during, go, land, player, shake, wave } from '../kit.js';
import { medigun } from '../things.js';

export default {
  seconds: 3.5, still: 1.6,
  draw(s, t) {
    const POP = 1.2, HIT = 2.2, over = t < POP;
    s.boss([1.5, 1.7], { look: 0.8, reach: during(t, POP - 0.15, POP + 0.1, 0.13) + during(t, HIT - 0.15, HIT + 0.1, 0.13) }, { front: 0.1, squash: land(t - 0.4) * 0.5, outline: go(t, 0.35, 0.6) > 0.5 && t < 2.6 ? C.fire : null });
    if (over) s.man([2.8, 1.7], { kind: 'heavy', look: -0.8 }, { tint: ['#ff5a4a', 0.55 + wave(t, 0.4, 0.15)] });
    else s.fling([2.8 + shake(t - POP), 1.7], { kind: 'heavy', look: -0.8, arms: during(t, POP, POP + 0.4, 0.1) }, t - HIT, 1, { squash: land(t - POP) });
    s.thing([4.1, 1.5], b => player(b, { kind: 'medic', look: -0.8, reach: 1, hold: b => b.at(0, 0, medigun, { wide: -1, high: 1 }), arms: go(t, POP, POP + 0.2) * 0.5 }), { shadow: 0.24 });
    s.crumbs([2.8, 1.7, 0.5], t - POP, ['#ff8a7a', C.white], { spread: 0.9, size: 0.06, count: 12 });
  },
};
