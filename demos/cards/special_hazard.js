// The boss falls in a pit, and jumps out of it
import { COLORS as C, boss, go, land, mix, part, wave } from '../kit.js';

export default {
  unit: 66, seconds: 4.4, still: 1.7,
  draw(s, t) {
    const IN = 1.2, NOW = 1.6, x = t < IN ? mix(0.7, 2.9, go(t, 0.3, IN)) : 2.9, out = part(t, 2, 2.7), fall = part(t, 1.1, 1.5);
    s.spotOn([3, 1.75], 1, C.earth); s.spotOn([3, 1.82], 0.88, C.black);
    if (t < 1.5) s.thing([x, 1.7, 0], b => { b.c.save(); b.c.beginPath(); b.c.rect(-1.5, -2, 3, 2.05 + 0.18); b.c.clip(); b.at(0, fall * fall * 1.7, c => boss(c, { arms: fall, look: 0.8, step: t < IN ? wave(t, 0.35) : 0 })); b.c.restore(); }, { shadow: fall ? 0 : 0.32 });
    s.effect([3, 1.75], t - NOW); s.crumbs([3, 1.8, 0.2], t - NOW, [C.red, C.redDark], { spread: 0.9 });
    if (t > 2) s.boss([mix(3, 0.9, out), 1.7, 5 * out * (1 - out) * 0.9], { look: -0.6, arms: out < 1 ? 1 : 0 }, { squash: land(t - 2.7), size: 0.6 + 0.4 * Math.min(1, out * 3), shadow: out > 0.4 ? 0.32 : 0 });
  },
};
