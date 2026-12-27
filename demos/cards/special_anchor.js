// While the boss crouches, a rocket doesn't push it away
import { go, hop, land, mix, wave } from '../kit.js';
import { launcher } from '../things.js';

export default {
  seconds: 4.8, still: 3.3,
  draw(s, t) {
    const A = 1, B = 3.2, down = go(t, 2.1, 2.5) * (1 - go(t, 4, 4.4)), pushed = hop(t, A, A + 0.5, 0.45), x = mix(2.6, 1.3, go(t, A, A + 0.5)) + go(t, 1.6, 2.1) * 1.3;
    s.boss([x, 1.7, pushed], { look: 0.8, crouch: down, arms: pushed * 1.6, step: t > 1.6 && t < 2.1 ? wave(t, 0.3) : 0 }, { squash: land(t - A - 0.5) + land(t - B) * 0.35, turn: -pushed * 0.5 });
    s.man([4.5, 1.7], { kind: 'soldier', look: -0.8, reach: 1, hold: b => b.at(0, 0, launcher, { wide: -1, high: 1 }) }, { squash: Math.max(land(t - 0.6), land(t - 2.8)) * 0.4 });
    s.rocket([3.9, 1.7, 0.6], [3, 1.7, 0.4], t, 0.6, A, { seed: 2 }); s.rocket([3.9, 1.7, 0.6], [3, 1.7, 0.4], t, 2.8, B, { seed: 6 });
  },
};
