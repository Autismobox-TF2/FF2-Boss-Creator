// The boss gets another skin: the same clothes in other colors
import { COLORS as C, during, land, mix } from '../kit.js';

export default {
  seconds: 3.8, still: 2,
  draw(s, t) {
    const NOW = 1.3, on = t >= NOW, at = [2.5, 1.7], arms = during(t, 0.7, 1.7);
    s.boss(at, { arms }, { squash: land(t - NOW) });
    // The other skin has a dark hat, and blue trousers and gloves
    if (on) s.thing(at, b => { const k = land(t - NOW); b.at(0, 0, c => { c.shape([[-0.13, -1.17], [-0.1, -1.33], [0.1, -1.33], [0.13, -1.17]], C.bluDark, 0.03).oval(0, -1.16, 0.3, 0.055, C.bluDark).box(-0.15, -1.215, 0.3, 0.045, C.white, 0.01); for (const x of [-1, 1]) { c.line([[x * 0.12, -0.42], [x * 0.14, -0.32]], 0.2, C.blu); c.circle(x * mix(0.42, 0.44, arms), mix(-0.46, -1.24, arms), 0.115, C.blu); } }, { wide: 1 + k * 0.8, high: 1 - k }); }, { front: 0.1 });
    s.effect(at, t - NOW, C.blu);
  },
};
