// The menu of the boss gets other spells
import { COLORS as C, clamp, during, land } from '../kit.js';
import { bolt, bomb, boxes, eye, heart, skull, snow } from '../things.js';

const bomb2 = b => b.at(0, 0.15, bomb, { size: 0.8 });

export default {
  seconds: 4, still: 2,
  draw(s, t) {
    const NOW = 1.4, list = t < NOW ? [bolt, snow, heart] : [skull, bomb2, eye], turn = Math.abs(Math.cos(clamp((t - NOW + 0.25) / 0.5) * Math.PI));
    s.boss([1.2, 1.7], { look: 0.8, right: during(t, 0.8, 1.8) }, { squash: land(t - NOW) * 0.7 });
    s.thing([3.4, 1.7, 0.7], b => b.at(0, 0, c => boxes(c, list, -1, { size: 0.8 }), { wide: Math.max(0.05, turn), high: 1 }), { squash: land(t - NOW - 0.25) });
    s.effect([1.2, 1.7], t - NOW, C.purple);
  },
};
