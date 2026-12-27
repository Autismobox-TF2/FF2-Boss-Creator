// A player presses the key to go right, and walks to the left
import { COLORS as C, during, go, land, mix, wave } from '../kit.js';
import { key } from '../things.js';

export default {
  seconds: 4.6, still: 2.6,
  draw(s, t) {
    const on = go(t, 1.8, 2), x = t < 1.8 ? mix(2.9, 3.6, go(t, 0.5, 1.2)) : mix(3.6, 2.2, go(t, 2.4, 3.6)), press = during(t, 0.4, 1.1, 0.1) + during(t, 2.3, 3.5, 0.1);
    s.boss([0.8, 1.6], { look: 0.8, right: during(t, 1.3, 1.9) }, { squash: land(t - 1.6) * 0.5 });
    s.man([x, 1.6], { kind: 'scout', look: t > 2.3 ? 0.8 : 0.8, step: (t > 0.5 && t < 1.2) || (t > 2.4 && t < 3.6) ? wave(t, 0.3) : 0, arms: on * during(t, 2.6, 3.7) * 0.6 }, { tint: [C.purple, on * 0.35], squash: land(t - 1.8) });
    // The A and D keys, without their letters. The right one is pressed both times
    [[3.05, 0], [3.65, press]].forEach(([kx, down]) => s.thing([kx, 2.75], b => key(b, down, down > 0.5 ? C.fireLight : C.white), { size: 1.2, front: 1 }));
  },
};
