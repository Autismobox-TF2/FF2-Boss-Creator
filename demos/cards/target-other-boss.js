// The spell only works while another boss is alive
import { COLORS as C, during, ease, land, mix, part, wave } from '../kit.js';
import { crown, heart, spell } from '../things.js';

export default {
  unit: 72, seconds: 5, still: 3.2,
  draw(s, t) {
    const YES = 3.2, x = mix(5.9, 2.75, ease(part(t, 1.5, 2.6))), walk = t > 1.5 && t < 2.6;
    s.boss([1.3, 1.8], { look: 0.8, right: Math.max(during(t, 0.8, 1.3, 0.2), during(t, YES - 0.2, YES + 0.8, 0.2)) }, { squash: land(t - YES) * 0.5 });
    if (t > 1.5) s.boss([x, 1.8], { look: -0.8, step: walk ? wave(t, 0.4) : 0, arms: during(t, YES + 0.1, YES + 1.1) }, { squash: land(t - 2.6) * 0.4 + land(t - YES), tint: [C.heal, 0.35 * during(t, YES, YES + 0.6)] });
    if (t > 2.6 && t < YES) s.thing([2.75, 1.8, 1.65], b => crown(b), { front: 2, squash: land(t - 2.6) });
    if (t > YES && t < YES + 0.5) s.beam([2.05, 1.8, 0.9], [2.6, 1.8, 0.7], 0.1, C.heal);
    spell(s, [1.3, 1.8, 1.85], b => heart(b, C.heal), t, { no: [1], yes: YES });
    s.effect([1.3, 1.8], t - YES); s.heal([2.75, 1.8], t - YES, 0.9);
  },
};
