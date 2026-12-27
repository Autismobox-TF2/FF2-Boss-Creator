// The boss grows, and the players shrink
import { during, go, land } from '../kit.js';

export default {
  seconds: 4.4, still: 2,
  draw(s, t) {
    const on = go(t, 1.1, 1.5) * (1 - go(t, 3.3, 3.7));
    s.boss([2.2, 1.7], { arms: during(t, 0.6, 1.5) }, { size: 1 + on * 0.55, squash: -land(t - 1.3) * 0.7, shadow: 0.32 + on * 0.15 });
    [[3.7, 1.2, 'heavy'], [4, 2.3, 'soldier']].forEach(([x, y, kind]) => s.man([x, y], { kind, look: -0.8, arms: on * 0.8 }, { size: 1 - on * 0.5, squash: land(t - 1.3) * 0.7, shadow: 0.24 - on * 0.1 }));
  },
};
