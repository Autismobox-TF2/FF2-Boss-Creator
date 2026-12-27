// An enemy Sentry gun goes dark, and then fights for the boss
import { COLORS as C, during, go, land, mix, sentry } from '../kit.js';

export default {
  seconds: 5, still: 3.2,
  draw(s, t) {
    const off = during(t, 1, 2, 0.2), mine = t > 2.1, on = t > 2.7 && t < 4;
    s.boss([0.8, 1.7], { look: 0.8, reach: during(t, 0.4, 1.9) }, { squash: land(t - 0.7) * 0.4 });
    if (t > 0.7 && t < 2.1) s.zap([1.65, 1.7, 0.8], [2.7, 1.6, 0.55], t, 4, 0.06, C.iceDark);
    s.thing([2.9, 1.6], b => sentry(b, { team: mine ? 'blu' : 'red', aim: go(t, 2.2, 2.6) < 1 ? mix(2.9, 0.3, go(t, 2.2, 2.6)) : 0.3, kick: on ? (t * 12) % 1 : 0 }), { shadow: 0.36, tint: [C.black, off * 0.65], squash: land(t - 2.1) });
    if (on) for (const i of [0, 1]) { const q = (t * 4 + i / 2) % 1; s.thing([mix(3.3, 4.1, q), mix(1.7, 2.2, q), 0.52], b => b.line([[0, 0], [0.1, 0.03]], 0.035, C.fireLight), { front: 0.3 }); }
    s.hurt([4.3, 2.3], { kind: 'engineer', arms: go(t, 1.1, 1.3) }, [2.8, 3.2, 3.6].map(h => t - h));
  },
};
