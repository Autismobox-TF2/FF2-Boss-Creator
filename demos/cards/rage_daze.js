// A stunned player can't fight, and sees stars
import { COLORS as C, during, go, land, part, wave } from '../kit.js';
import { launcher } from '../things.js';

export default {
  seconds: 4, still: 1.7,
  draw(s, t) {
    const at = [3.4, 1.7], on = t > 1 && t < 3;
    s.boss([1.2, 1.7], { look: 0.8, arms: during(t, 0.4, 1) }, { squash: land(t - 0.75) * 0.7 });
    s.ring([1.2, 1.7], go(t, 0.75, 1.1) * 2.4, C.fireLight, 1 - part(t, 0.95, 1.3));
    s.man([at[0] + (on ? wave(t, 1, 0.05) : 0), at[1]], { kind: 'soldier', look: on ? wave(t, 1, 0.5) : -0.8, reach: on ? 0 : 1, hold: on ? null : b => b.at(0, 0, launcher, { wide: -1, high: 1 }) }, { squash: land(t - 1) + land(t - 3) * 0.5, turn: on ? wave(t, 1, 0.08) : 0 });
    if (on) { s.stars(at, t, 1.03); s.thing([at[0] + 0.7, at[1] + 0.2], b => launcher(b), { shadow: 0.2, squash: land(t - 1.1) }); }
  },
};
