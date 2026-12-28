// A few rockets become a lot of rockets
import { land, rocket } from '../kit.js';
import { launcher } from '../things.js';

export default {
  seconds: 3.8, still: 2,
  draw(s, t) {
    const NOW = 1.3, many = t > NOW ? 15 : 3;
    s.effect([1.6, 1.7], t - NOW + 0.1);
    s.man([1.6, 1.7], { kind: 'soldier', look: 0.8, reach: 0.8, hold: launcher }, { squash: land(t - NOW) * 0.7 });
    for (let i = 0; i < many; i++) { const since = t - NOW - Math.floor(i / 5) * 0.12, up = i < 3 || since > 0; if (up) s.thing([2.9 + (i % 5) * 0.36, 1.9 - Math.floor(i / 5) * 0.4, 0.05], b => b.at(0, -0.22, rocket, { turn: -1.57 }), { shadow: 0.12, squash: i < 3 ? 0 : land(since) }); }
  },
};
