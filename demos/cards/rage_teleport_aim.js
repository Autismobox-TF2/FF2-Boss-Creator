// The boss disappears, and appears where it looks
import { COLORS as C, during, go, land } from '../kit.js';
import { crosshair } from '../things.js';

export default {
  seconds: 3.6, still: 1.1,
  draw(s, t) {
    const NOW = 1.5, over = t >= NOW, A = [0.9, 1.8], B = [4, 1.4];
    s.boss(over ? B : A, { look: 0.8, right: over ? 0 : during(t, 0.7, 1.4) }, { squash: -land(t - NOW) });
    if (!over) s.thing([...B, 0.05], crosshair, { size: 1.5 * go(t, 0.4, 0.7), front: -5 });
    s.puff(A, t - NOW + 0.06, C.purple); s.puff(B, t - NOW + 0.06, C.purple);
  },
};
