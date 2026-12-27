// The boss turns into another model
import { COLORS as C, during, land, wave } from '../kit.js';
import { buster } from '../things.js';

export default {
  seconds: 3.8, still: 0.7,
  draw(s, t) {
    const NOW = 1.5, at = [2.5, 1.7];
    if (t < NOW) s.boss(at, { arms: during(t, 0.7, NOW) }, { squash: during(t, 1.1, NOW, 0.3) * 0.2 });
    else s.thing(at, b => buster(b, { step: t > 2.3 ? wave(t, 0.5) : 0 }), { shadow: 0.36, size: 1.05, squash: -land(t - NOW) });
    s.puff(at, t - NOW + 0.08, C.smoke, 1.5);
  },
};
