// A setting of another ability changes: the same jump goes higher
import { COLORS as C, go, hop, land, mix } from '../kit.js';

export default {
  seconds: 5, still: 3.2,
  draw(s, t) {
    const NOW = 1.9, a = hop(t, 0.5, 1.1, 0.45), c = hop(t, 2.7, 3.8, 1.25), v = mix(0.25, 0.85, go(t, NOW - 0.2, NOW + 0.2));
    s.boss([1.6, 1.7, a + c], { arms: Math.min(1, (a + c) * 1.2), look: t > 1.5 && t < 2.4 ? 0.8 : 0 }, { squash: land(t - 1.1) * 0.6 + land(t - 3.8) });
    s.thing([3.8, 1.9, 0.6], b => { b.line([[-0.6, 0], [0.6, 0]], 0.14, C.metalDark).line([[-0.6, 0], [-0.6 + v * 1.2, 0]], 0.14, C.fire).circle(-0.6 + v * 1.2, 0, 0.17, C.white); }, { front: 1, squash: land(t - NOW - 0.2) });
  },
};
