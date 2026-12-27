// The menu changes to other spells, but this one stays in it
import { COLORS as C, during, land } from '../kit.js';
import { bolt, boxes, eye, heart, padlock, skull, snow } from '../things.js';

export default {
  seconds: 4.8, still: 2.4,
  draw(s, t) {
    const NOW = [1.3, 3], n = NOW.filter(v => t >= v).length, list = [[bolt, snow], [skull, eye], [bolt, snow]][n], since = Math.min(...NOW.map(v => Math.abs(t - v)));
    s.boss([1.1, 1.7], { look: 0.8, right: NOW.reduce((m, v) => m + during(t, v - 0.4, v + 0.3, 0.2), 0) }, { squash: NOW.reduce((m, v) => m + land(t - v) * 0.6, 0) });
    [2.55, 3.4].forEach((x, i) => s.thing([x, 1.7, 0.8], b => b.at(0, 0, c => boxes(c, [list[i]], -1, { size: 0.76 }), { wide: Math.max(0.05, Math.min(1, since / 0.22)), high: 1 })));
    s.thing([4.25, 1.7, 0.8], b => { boxes(b, [heart], 0, { size: 0.76 }); b.at(0.32, -0.36, padlock, { size: 1.1 }); }, { squash: NOW.reduce((m, v) => m + land(t - v) * 0.5, 0) });
    NOW.forEach(v => s.effect([1.1, 1.7], t - v, C.purple));
  },
};
