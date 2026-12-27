// A block of ice closes around a player, and breaks after a while
import { COLORS as C, clamp, during, land, mix, part, wave } from '../kit.js';
import { ice, snow } from '../things.js';

export default {
  seconds: 4.4, still: 2,
  draw(s, t) {
    const NOW = 1.1, OUT = 3.1, at = [3.4, 1.7], on = t >= NOW && t < OUT;
    s.boss([1.2, 1.7], { look: 0.8, reach: during(t, 0.5, 1.2, 0.2) }, { squash: land(t - 0.7) * 0.4 });
    if (t > 0.7 && t < NOW) for (const i of [0, 1, 2]) { const p = clamp(part(t, 0.7, NOW) - i * 0.12); s.thing([mix(2.1, 3.3, p), 1.7, 0.8 - p * 0.2 + (i - 1) * 0.12], snow, { front: 1, turn: t * 6 + i, size: 0.5 }); }
    s.man(at, { kind: 'scout', look: -0.8, step: on ? 0.7 : t < NOW ? wave(t, 0.4) : 0, arms: on ? 0.5 : 0 }, { tint: [C.ice, on ? 0.55 : 0] });
    if (on) s.thing(at, ice, { squash: land(t - NOW), front: 0.1, size: 1.1 });
    s.crumbs([at[0], at[1], 0.5], t - NOW, [C.white, C.ice], { spread: 0.8 });
    s.crumbs([at[0], at[1], 0.5], t - OUT, [C.white, C.ice, C.iceDark], { spread: 1.1, size: 0.08, count: 12 });
  },
};
