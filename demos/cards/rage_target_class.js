// What happens depends on the class of the player
import { COLORS as C, during, land, wave } from '../kit.js';
import { crosshair, ice } from '../things.js';

export default {
  seconds: 4.8, still: 1.4,
  draw(s, t) {
    const HITS = [1, 2.8], LOT = [[3.6, 1.2, 'heavy', 0], [3.9, 2.4, 'scout', 1]];
    s.boss([1.1, 1.7], { look: 0.8, reach: HITS.reduce((m, h) => m + during(t, h - 0.3, h + 0.2, 0.2), 0) }, { squash: HITS.reduce((m, h) => m + land(t - h) * 0.4, 0) });
    s.man([LOT[0][0], LOT[0][1]], { kind: 'heavy', look: -0.8, arms: during(t, 1, 2.4) }, { squash: land(t - 1), tint: [C.fire, during(t, 1, 2.4) * 0.3] }); if (t > 1 && t < 2.6) s.burn([3.6, 1.2], t, during(t, 1, 2.6, 0.2));
    const cold = t > 2.8 && t < 4.4; s.man([LOT[1][0], LOT[1][1]], { kind: 'scout', look: -0.8, step: cold ? 0.6 : wave(t, 0.5) * 0.5 }, { tint: [C.ice, cold ? 0.6 : 0] }); if (cold) s.thing([LOT[1][0], LOT[1][1]], ice, { front: 0.1, squash: land(t - 2.8) });
    LOT.forEach(([x, y], n) => { s.thing([x, y, 1.1], b => crosshair(b, C.fireLight), { front: 3, size: 1.4, alpha: during(t, HITS[n] - 0.6, HITS[n], 0.15) }); s.crumbs([x, y, 0.5], t - HITS[n], n ? [C.white, C.ice] : [C.fire, C.fireLight], { spread: 0.8 }); });
  },
};
