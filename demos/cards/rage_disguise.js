// The boss looks like one of the enemies
import { COLORS as C, during, go, land, mix, wave } from '../kit.js';

export default {
  seconds: 4.2, still: 1.9,
  draw(s, t) {
    const NOW = 1, OUT = 3.4, on = t >= NOW && t < OUT, at = [mix(1.2, 2.6, go(t, 1.4, 2.6)), 1.8], step = t > 1.4 && t < 2.6 ? wave(t, 0.4) : 0;
    if (on) s.man(at, { kind: 'heavy', look: 0.6, step }, { squash: land(t - NOW) }); else s.boss(at, { look: 0.6, right: during(t, 0.5, NOW), arms: t > OUT ? during(t, OUT, 3.9) : 0 }, { squash: -land(t - OUT) });
    s.puff(at, t - NOW + 0.06, C.smoke, 1.2); s.puff(at, t - OUT + 0.06, C.smoke, 1.2);
    [[3.5, 1.3, 'heavy'], [4.2, 2.2, 'medic']].forEach(([x, y, kind]) => s.man([x, y], { kind, look: t > OUT + 0.1 ? -0.8 : 0.5, arms: go(t, OUT + 0.1, OUT + 0.3) }, { squash: land(t - OUT - 0.1) }));
  },
};
