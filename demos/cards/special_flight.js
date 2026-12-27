// The boss flies up on fuel, and comes down when it runs out
import { COLORS as C, flame, go, land, mix, part } from '../kit.js';

export default {
  unit: 68, seconds: 4.8, still: 1.7,
  draw(s, t) {
    const up = go(t, 0.6, 1.8), down = part(t, 2.5, 3.3), z = 1.15 * up * (1 - down * down), fuel = 1 - part(t, 0.6, 2.4) + part(t, 3.5, 4.4), on = t > 0.6 && t < 2.4, x = mix(1.1, 3.7, go(t, 0.8, 3.3));
    s.boss([x, 1.7, z], { look: 0.8, arms: up * (1 - down) * 0.25 }, { squash: land(t - 3.3) });
    if (on) for (const w of [-0.16, 0.16]) s.thing([x + w, 1.7, z], b => b.at(0, 0, c => flame(c, t + w), { turn: Math.PI, size: 1.2 }), { front: -0.1 });
    if (on) for (const i of [0, 1, 2]) { const q = (t * 2.5 + i / 3) % 1; s.thing([x - q * 0.15, 1.7, z - 0.3 - q * 0.5], b => b.circle(0, 0, 0.07 + q * 0.09, C.smoke), { alpha: 0.7 * (1 - q), front: -0.2 }); }
    s.bar([x, 1.7, z], fuel, C.gold, 1.5);
  },
};
