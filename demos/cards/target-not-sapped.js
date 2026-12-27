// The spell doesn't work while a sapper is on the boss, and works once it is off
import { COLORS as C, during, land, mix, part } from '../kit.js';
import { bolt, sapper, spell } from '../things.js';

export default {
  unit: 72, seconds: 4.8, still: 1.2,
  draw(s, t) {
    const OFF = 2.1, YES = 3.1, on = t < OFF, p = part(t, OFF, OFF + 0.45);
    s.boss([1.3, 1.8], { look: 0.8, reach: Math.max(during(t, 0.85, 1.2, 0.15), during(t, YES - 0.2, YES + 0.3, 0.2)), arms: during(t, OFF - 0.1, OFF + 0.25, 0.15) }, { squash: land(t - OFF) * 0.7 + land(t - YES) * 0.5 });
    s.thing([1.3 - p * 0.75, 1.85, mix(0.62, 0.13, p * p) + p * (1 - p) * 1.4], b => sapper(b, on ? t : 0), { front: 1, turn: p * -4.5, size: 1.25, alpha: 1 - part(t, 2.9, 3.2), squash: land(t - OFF - 0.45) });
    if (on) for (const n of [0, 1, 2]) { const q = (t * 2.2 + n / 3) % 1; s.thing([1.3 + Math.cos(n * 2.1 + Math.floor(t * 2.2 + n / 3)) * (0.2 + q * 0.4), 1.85, 0.75 + Math.sin(n * 2.6) * 0.3 + q * 0.2], b => b.at(0, 0, c => bolt(c, C.ice), { size: 0.5 * (1 - q) }), { front: 2 }); }
    spell(s, [1.3, 1.8, 1.85], bolt, t, { no: [1], yes: YES });
    s.effect([1.3, 1.8], t - YES);
    if (t > YES && t < YES + 0.45) s.zap([2.1, 1.8, 0.8], [3.9, 1.8, 0.6], t, 3);
    s.hurt([4, 1.8], { kind: 'spy' }, t - YES - 0.05);
  },
};
