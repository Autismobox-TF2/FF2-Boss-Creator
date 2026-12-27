// The boss can't be hurt for a while
import { COLORS as C, during, land } from '../kit.js';
import { launcher, leftward } from '../things.js';

export default {
  seconds: 4.6, still: 1.9,
  draw(s, t) {
    const on = during(t, 1, 3.5, 0.15), HITS = [1.5, 2.1, 2.7, 3.2];
    s.boss([1.4, 1.7], { look: 0.8, arms: during(t, 0.6, 1.3) + 0 }, { outline: on > 0.5 ? C.iceDark : null, tint: [C.ice, on * 0.65], squash: land(t - 1) });
    s.effect([1.4, 1.7], t - 1, C.iceDark);
    s.man([4.4, 1.7], { kind: 'soldier', look: -0.8, reach: 1, hold: leftward(launcher) }, { squash: Math.max(...HITS.map(h => land(t - h + 0.4))) * 0.3 });
    HITS.forEach((h, n) => { s.rocket([3.8, 1.7, 0.5], [1.9, 1.75, 0.55], t, h - 0.4, h, { blast: 0.8, seed: n }); });
    s.bar([1.4, 1.7], 0.8, C.heal, 1.65);
  },
};
