// A trap flies after a player and locks up the first one it touches
import { COLORS as C, during, go, land, mix, part, shake, wave } from '../kit.js';
import { gift } from '../things.js';

export default {
  seconds: 4.8, still: 1.5,
  draw(s, t) {
    const CATCH = 2, p = part(t, 0.7, CATCH), run = go(t, 0.8, CATCH), x = mix(3, 4.1, run), y = mix(2.3, 1.1, run), on = t >= CATCH && t < 4;
    s.boss([0.8, 1.7], { look: 0.8, reach: during(t, 0.5, 0.9, 0.2) });
    if (!on) s.man([x, y], { kind: 'medic', look: t < CATCH ? 0.6 : -0.6, step: run > 0 && run < 1 ? wave(t, 0.26) : 0, arms: during(t, 0.9, 1.9) * 0.7 }, { squash: land(t - 4) });
    if (t > 0.7 && t < CATCH) s.thing([mix(1.6, x, p), mix(1.7, y, p), 0.45 + Math.sin(p * 3.14) * 0.4], gift, { shadow: 0.18, turn: wave(t, 0.4, 0.3), front: 0.4 });
    if (on) { s.thing([x + shake(t % 0.6 - 0.2, 0.25, 0.04), y], gift, { shadow: 0.4, size: 2.3, squash: land(t - CATCH) + land((t - CATCH) % 0.6) * 0.3 }); }
    s.puff([x, y], t - CATCH, C.purple); s.puff([x, y], t - 4, C.purple);
  },
};
