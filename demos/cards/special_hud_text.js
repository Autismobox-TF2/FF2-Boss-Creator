// The boss always sees a text at the bottom of their screen
import { COLORS as C, wave } from '../kit.js';

export default {
  loop: true, seconds: 3.2, still: 1.5,
  draw(s, t) {
    s.boss([2.5, 1.5], { look: wave(t, 3.2, 0.8), arms: 0 }, { squash: Math.max(0, wave(t, 1.6, 0.03)) });
    s.screen(b => { b.c.globalAlpha = 0.65; b.box(120, 200, 240, 42, C.black, 6); b.c.globalAlpha = 1; b.at(240, 221, c => { c.line([[-96, 0], [-40, 0]], 12, C.white).line([[-22, 0], [30, 0]], 12, C.white).line([[48, 0], [96, 0]], 12, C.fireLight); }, { size: 1 + wave(t, 1.6, 0.03) }); });
  },
};
