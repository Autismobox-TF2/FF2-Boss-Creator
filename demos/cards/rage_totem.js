// The boss puts down a Dispenser that makes its team stronger and enemies weaker
import { COLORS as C, during, go, land } from '../kit.js';
import { dispenser, drop } from '../things.js';

export default {
  seconds: 4.8, still: 2.4,
  draw(s, t) {
    const on = go(t, 1.2, 1.5) * (1 - go(t, 4, 4.3));
    s.boss([1.1, 1.3], { look: 0.8, reach: during(t, 0.5, 1, 0.25) }, { outline: on > 0.5 ? C.gold : null, squash: land(t - 1.5) * 0.7 });
    if (t > 1) s.thing([2.3, 1.6], b => dispenser(b, { team: 'blu' }), { shadow: 0.36, squash: land(t - 1) });
    s.puff([2.3, 1.6], t - 0.95, C.metalLight);
    for (const i of [0, 1]) { const p = (t * 0.8 + i / 2) % 1; if (on) s.ring([2.3, 1.6], 0.3 + p * 1.7, C.purple, on * (1 - p), 0.06); }
    s.man([1.5, 2.4], { kind: 'soldier', team: 'blu', look: 0.8 }, { outline: on > 0.5 ? C.gold : null, squash: land(t - 1.6) * 0.7 });
    [[3.7, 1.1, 'scout'], [3.9, 2.2, 'heavy']].forEach(([x, y, kind], n) => { s.man([x, y], { kind, look: -0.8 }, { tint: [C.purple, on * 0.45], squash: land(t - 1.7) }); if (on > 0.5) for (const i of [0, 1]) { const p = (t + i / 2 + n * 0.3) % 1; s.thing([x + 0.25 - i * 0.5, y, 0.9 - p * 0.6], b => drop(b, C.purple), { size: 0.5, alpha: 1 - p, front: 0.2 }); } });
  },
};
