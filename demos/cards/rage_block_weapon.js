// A player can't use one of their weapons, and has to take another
import { during, land } from '../kit.js';
import { axe, boxes, cross, gun, launcher } from '../things.js';

export default {
  seconds: 4.2, still: 1.9,
  draw(s, t) {
    const NOW = 1.2, BACK = 3.4, on = t > NOW && t < BACK, at = [3.5, 1.6];
    s.boss([1.1, 1.6], { look: 0.8, reach: during(t, 0.6, 1.2) }, { squash: land(t - 0.9) * 0.4 });
    s.man(at, { kind: 'soldier', look: -0.8, reachLeft: 0, reach: 1, arms: 0, hold: on ? axe : launcher }, { squash: land(t - NOW) + land(t - BACK) * 0.5 });
    s.thing([3.5, 2.75], b => { boxes(b, [launcher, gun, axe].map(w => c => c.at(-0.06, 0, w, { size: 0.75 })), on ? 2 : 0, { size: 0.55 }); if (on) b.at(-0.616, 0, cross, { size: 1.3 }); }, { front: 2, squash: land(t - NOW) * 0.5 });
  },
};
