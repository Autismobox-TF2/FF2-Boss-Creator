// The boss always sees a text at the bottom of their screen
import { COLORS as C } from '../kit.js';

export default {
  loop: true, seconds: 3.2, still: 1.5,
  draw(s, t) {
    s.boss([2.5, 1.5], { look: Math.cos(t / 3.2 * 2 * Math.PI) * 0.8 }, { squash: 0.02 + Math.cos(t / 1.6 * 2 * Math.PI) * 0.02 });
    s.screen(b => { b.c.globalAlpha = 0.65; b.box(120, 200, 240, 42, C.black, 6); b.c.globalAlpha = 1; b.at(240, 221, c => { c.line([[-96, 0], [-40, 0]], 12, C.white).line([[-22, 0], [30, 0]], 12, C.white).line([[48, 0], [96, 0]], 12, C.fireLight); }, { size: 1 + Math.cos(t / 1.6 * 2 * Math.PI) * 0.03 }); });
  },
};
