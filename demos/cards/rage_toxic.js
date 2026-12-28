// A cloud around a player hurts the enemies who come close
import { COLORS as C, chance, during, go, land, wave } from '../kit.js';

export default {
  seconds: 4.6, still: 2.4,
  draw(s, t) {
    const x = go(t, 1.2, 2.2, 1, 3), on = during(t, 0.7, 4), at = [x, 1.8];
    s.effect([1, 1.8], t - 0.6);
    s.man(at, { kind: 'soldier', look: 0.8, step: t > 1.2 && t < 2.2 ? wave(t, 0.3) : 0 }, { squash: land(t - 0.7) * 0.5 });
    for (let i = 0; i < 14; i++) { const a = i * 2.4 + t * 0.8, r = 0.35 + chance(i) * 0.55; s.thing([x + Math.cos(a) * r, 1.8 + Math.sin(a) * r, 0.2 + chance(i + 9) * 0.6], b => b.circle(0, 0, 0.17 + chance(i + 5) * 0.1, i % 2 ? C.healDark : C.heal), { alpha: on * 0.45 }); }
    s.hurt([4, 1.7], { kind: 'heavy', team: 'blu' }, [2.1, 2.5, 2.9, 3.3, 3.7].map(h => t - h));
    s.bar([4, 1.7], 1 - 0.18 * [2.1, 2.5, 2.9, 3.3, 3.7].filter(h => t > h).length, C.heal, 1.3);
  },
};
