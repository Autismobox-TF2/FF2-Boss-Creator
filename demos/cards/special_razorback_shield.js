// A Razorback takes the damage for the boss, until it breaks
import { COLORS as C, during, land, mix, part, shake } from '../kit.js';
import { leftward, minigun, razorback } from '../things.js';

export default {
  seconds: 5, still: 1.8,
  draw(s, t) {
    const HITS = [0.8, 1.5, 2.2, 2.9], BREAK = 2.9, last = Math.min(...HITS.map(h => t - h).filter(v => v >= 0), 9), hurtAt = 3.9;
    s.boss([1.5 + shake(t - hurtAt), 1.7], { look: 0.6, arms: during(t, hurtAt, 4.4) * 0.5 }, { squash: land(t - hurtAt) });
    if (t < BREAK) s.thing([2.05 + shake(last, 0.25, 0.04), 1.75, 0.65], b => razorback(b), { size: 1.9, front: 0.3, squash: land(last) * 0.7, tint: [C.red, HITS.filter(h => t >= h).length * 0.13] });
    for (let i = 0; i < 6; i++) { const p = part(t, BREAK, BREAK + 0.6); if (p > 0 && p < 1) s.thing([2.05 + (i - 2.5) * 0.35 * p, 1.8 + (i % 2) * 0.4 * p, 0.7 * (1 - p) + 2 * p * (1 - p)], b => b.box(-0.1, -0.1, 0.2, 0.18, i % 2 ? C.leather : '#5f7a4a', 0.03), { turn: p * (i - 3) * 2, alpha: 1 - part(p, 0.7, 1) }); }
    s.man([4.4, 1.7], { kind: 'heavy', look: -0.8, reach: 1, hold: leftward(minigun) });
    [...HITS, hurtAt].forEach((h, n) => { const p = part(t, h - 0.3, h); if (p > 0 && p < 1) s.thing([mix(4, n < 4 ? 2.3 : 1.8, p), 1.7, 0.6], b => b.line([[0, 0], [0.18, 0]], 0.05, C.fireLight), { front: 0.4 }); s.crumbs([n < 4 ? 2.35 : 1.8, 1.8, 0.65], t - h, n < 4 ? [C.metalLight, C.fireLight] : [C.red, C.redDark], { seed: n, spread: 0.5 }); });
  },
};
