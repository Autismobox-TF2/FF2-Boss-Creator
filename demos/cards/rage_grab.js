// The boss grabs a player, holds them up and throws them away
import { during, ease, go, mix, part, wave } from '../kit.js';

export default {
  unit: 74, seconds: 4.2, still: 1.9,
  draw(s, t) {
    const TAKE = 1, THROW = 2.4, held = t >= TAKE && t < THROW, p = part(t, 0.7, TAKE);
    s.boss([1.4, 1.7], { look: 0.8, reach: during(t, 0.5, TAKE, 0.2) * (t < TAKE ? 1 : 0) + (t >= THROW ? during(t, THROW, THROW + 0.2, 0.05) : 0), right: held ? go(t, TAKE, TAKE + 0.4) : t < THROW ? 0 : 1 - go(t, THROW + 0.2, THROW + 0.5) }, { front: held ? -0.1 : 0 });
    const up = go(t, TAKE, TAKE + 0.4), fly = part(t, THROW, THROW + 0.6);
    if (t < TAKE) s.man([mix(3.2, 2.4, ease(p)), 1.7], { kind: 'soldier', look: -0.8, arms: p });
    else if (held) s.man([mix(2.4, 1.85, up), 1.7, up * 0.95 + wave(t, 0.3, 0.02)], { kind: 'soldier', look: wave(t, 0.4, 0.8), arms: 0.6 + wave(t, 0.3, 0.4), step: wave(t, 0.25) }, { turn: wave(t, 0.5, 0.12) });
    else s.man([mix(1.85, 5.6, fly), 1.7, 0.95 + 0.7 * fly * (1 - fly) - fly * 0.4], { kind: 'soldier', arms: 1 }, { turn: fly * 6, alpha: 1 - part(fly, 0.85, 1) });
  },
};
