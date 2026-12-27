// Jumps have no sound, until this turns the sounds on for a while
import { COLORS as C, during, hop, land } from '../kit.js';
import { cross, note, speaker } from '../things.js';

export default {
  seconds: 5, still: 3.2,
  draw(s, t) {
    const NOW = 1.8, JUMPS = [0.4, 2.4, 3.4], z = JUMPS.reduce((m, j) => m + hop(t, j, j + 0.6, 0.6), 0), on = during(t, NOW, 4.6, 0.15);
    s.boss([2, 1.7, z], { arms: z + during(t, 1.4, 2.1) }, { squash: JUMPS.reduce((m, j) => m + land(t - j - 0.6), 0) });
    s.effect([2, 1.7], t - NOW);
    s.thing([4.1, 1.7, 0.9], b => { speaker(b, on > 0.5 ? C.white : C.metal); if (on < 0.5) b.at(0, 0, cross, { size: 1.1 }); }, { size: 1.9, front: 2, squash: land(t - NOW) });
    JUMPS.slice(1).forEach(j => s.sign([2.7, 1.7, 0.3], note, t - j, { long: 0.8, high: 1.1, size: 1.4 }));
  },
};
