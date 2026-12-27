// The boss, turned into something else, becomes itself again with its own weapon
import { COLORS as C, during, go, land } from '../kit.js';
import { axe, flamer } from '../things.js';

export default {
  seconds: 4, still: 0.8,
  draw(s, t) {
    const NOW = 1.7;
    if (t < NOW) s.man([2.5, 1.7], { kind: 'pyro', team: 'blu', reach: 1, hold: flamer, look: 0.5, left: during(t, 1.2, 1.7) }, { size: 1.15 });
    else s.boss([2.5, 1.7], { look: 0.5, reach: go(t, NOW, NOW + 0.3), hold: b => b.at(0, 0, axe, { size: 1.3 }), left: during(t, 2, 2.8) }, { squash: -land(t - NOW) });
    s.puff([2.5, 1.7], t - NOW + 0.08, C.smoke, 1.3);
  },
};
