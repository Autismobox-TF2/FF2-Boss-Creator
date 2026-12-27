// Every few seconds it starts again
import { during, land } from '../kit.js';
import { clock } from '../things.js';

export default {
  loop: true, seconds: 3, still: 1,
  draw(s, t) {
    const p = (t / 1.5 + 0.5) % 1;
    s.boss([1.7, 1.8], { arms: during(p, 0, 0.3, 0.12), look: 0.4 }, { squash: land(p * 1.5) });
    s.thing([3.6, 1.8, 0.75], b => clock(b, p), { size: 2.2, squash: land(p * 1.5) * 0.7 });
    s.effect([1.7, 1.8], p * 1.5);
  },
};
