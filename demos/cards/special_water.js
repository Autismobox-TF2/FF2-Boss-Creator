// The boss is in water
import { COLORS as C, during, go, land, mix, wave } from '../kit.js';

export default {
  seconds: 4.4, still: 2,
  draw(s, t) {
    const x = mix(0.6, 3.1, go(t, 0.3, 1.2)), wet = x > 2;
    s.spotOn([3.4, 1.75], 1.7, C.iceDark); s.spotOn([3.4, 1.72], 1.55, C.ice, 0.7);
    s.boss([x, 1.7], { look: 0.8, step: t > 0.3 && t < 1.2 ? wave(t, 0.35) : 0, arms: Math.max(...[1.4, 2.3, 3.2].map(v => during(t, v, v + 0.4, 0.15))) * 0.7 }, { squash: [1.4, 2.3, 3.2].reduce((m, v) => m + land(t - v) * 0.7, 0) });
    if (wet) { s.ring([x, 1.72], 0.35 + (t * 1.1 % 1) * 0.4, C.white, 1 - t * 1.1 % 1, 0.035); s.thing([x, 1.78, 0], b => b.oval(0, 0, 0.42, 0.12, C.ice), { front: 0.2, alpha: 0.85 }); }
    for (const v of [1.4, 2.3, 3.2]) s.effect([x, 1.7], t - v);
  },
};
