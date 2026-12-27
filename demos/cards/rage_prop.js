// A locker appears on the boss
import { during, land, part, wave } from '../kit.js';
import { locker } from '../things.js';

export default {
  seconds: 3.8, still: 1.8,
  draw(s, t) {
    const NOW = 1.3, OUT = 3.1, at = [2.5, 1.7], on = t >= NOW && t < OUT;
    s.boss(at, { arms: during(t, 0.7, NOW + 0.1) * (on ? 0 : 1), look: on ? wave(t, 0.9, 0.7) : 0 }, { squash: land(t - NOW) * 0.5 });
    if (t > 0.95 && t < OUT) s.thing([at[0], at[1], 0.55 + 1.8 * (1 - part(t, 0.95, NOW) ** 2)], b => b.at(0, 0.45, c => locker(c), { size: 0.95 }), { front: -0.1, squash: 0 });
    if (on) s.thing([at[0], 1.75, 0.18 + wave(t, 0.9, 0.02)], b => locker(b), { front: 0.2, size: 0.85, squash: land(t - NOW), shadow: 0.36 });
    s.puff(at, t - NOW + 0.06); s.puff(at, t - OUT + 0.06);
  },
};
