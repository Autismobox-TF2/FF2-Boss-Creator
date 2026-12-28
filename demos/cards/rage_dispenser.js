// The boss builds a Dispenser, which heals the boss's teammates
import { COLORS as C, during, land, part } from '../kit.js';
import { dispenser } from '../things.js';

export default {
  seconds: 4.4, still: 2.2,
  draw(s, t) {
    const NOW = 1.1, on = during(t, 1.6, 3.8);
    s.boss([1.1, 1.7], { look: 0.8, arms: during(t, 0.5, 1.2, 0.2) }, { squash: land(t - NOW + 0.05) * 0.5 });
    if (t > NOW) s.thing([2.6, 1.7], b => dispenser(b, { team: 'blu' }), { shadow: 0.35, squash: land(t - NOW), size: 0.4 + part(t, NOW, NOW + 0.12) * 0.6 });
    s.crumbs([2.6, 1.7], t - NOW, [C.groundLight, C.smoke], { spread: 0.8, size: 0.06 });
    s.man([3.9, 1.8], { kind: 'soldier', team: 'blu', look: -0.8 });
    s.beam([2.75, 1.7, 0.6], [3.8, 1.8, 0.5], 0.07, C.blu, C.white, on * 0.8);
    s.heal([3.9, 1.8], t - 1.7, 1.9); s.bar([3.9, 1.8], 0.3 + part(t, 1.7, 3.6) * 0.7, C.heal, 1.3);
  },
};
