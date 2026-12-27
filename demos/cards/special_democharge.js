// The boss charges with a shield, and rage runs out while it does
import { COLORS as C, go, land, mix, part, wave } from '../kit.js';
import { shield } from '../things.js';

export default {
  seconds: 4.2, still: 1.8,
  draw(s, t) {
    const p = part(t, 0.8, 2.3), x = mix(0.8, 4.1, p), on = p > 0 && p < 1;
    s.boss([x, 1.7], { look: 0.8, reach: go(t, 0.4, 0.7) * (1 - go(t, 2.5, 2.8)), hold: b => b.at(0, 0, shield, { size: 1.7 }), step: on ? wave(t, 0.22) : 0 }, { turn: on ? 0.15 : 0, squash: land(t - 2.3) });
    s.bar([x, 1.7], 1 - p * 0.75, C.fire, 1.5);
    if (on) for (const i of [0, 1, 2]) { const q = (t * 4 + i / 3) % 1; s.thing([x - 0.35 - q * 0.6, 1.8, q * 0.15], b => b.circle(0, 0, 0.09 + q * 0.06, C.groundLight), { alpha: 1 - q }); }
    s.fling([3.6, 1.65], { kind: 'soldier', look: -0.8 }, t - 1.85);
  },
};
