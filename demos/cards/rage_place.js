// The boss saves its spot, walks away, and goes back to it at once
import { COLORS as C, during, go, land, mix, wave } from '../kit.js';

export default {
  seconds: 4.8, still: 1.7,
  draw(s, t) {
    const GO = 3, walk = go(t, 1.1, 2.4), back = t >= GO, mark = go(t, 0.5, 0.7) * (1 - go(t, 3.6, 3.9));
    s.ring([1.1, 1.8], 0.42 + wave(t, 0.8, 0.02), C.iceDark, mark, 0.07); s.ring([1.1, 1.8], 0.22, C.ice, mark, 0.05);
    s.boss(back ? [1.1, 1.75] : [mix(1.1, 3.9, walk), 1.75], { look: back ? 0.6 : 0.8, step: walk > 0 && walk < 1 ? wave(t, 0.45) : 0, crouch: during(t, 0.3, 0.6, 0.15) * 0.7, right: during(t, 2.6, GO, 0.2) * (back ? 0 : 1) }, { squash: -land(t - GO) });
    s.puff([3.9, 1.75], t - GO + 0.05, C.ice); s.puff([1.1, 1.75], t - GO + 0.05, C.ice);
  },
};
