// A Sniper throws one jar after the other
import { hop, land, mix, part } from '../kit.js';
import { jar } from '../things.js';

export default {
  seconds: 4.4, still: 2,
  draw(s, t) {
    const THROWS = [1.1, 1.6, 2.1, 2.6, 3.1], last = Math.min(...THROWS.map(h => t - h).filter(v => v >= 0), 9), left = 6 - THROWS.filter(h => t > h).length;
    s.effect([1.1, 1.7], t - 0.5);
    s.man([1.1, 1.7], { kind: 'sniper', look: 0.8, right: last < 0.25 ? 0.2 : 0.8, reach: last < 0.25 ? 1 : 0 }, { squash: land(t - 0.6) * 0.5 });
    for (const [n, h] of THROWS.entries()) { const p = part(t, h, h + 0.55), to = [3.2 + (n % 3) * 0.6, 1.1 + (n * 2 % 3) * 0.55]; if (p > 0 && p < 1) s.thing([mix(1.5, to[0], p), mix(1.7, to[1], p), 0.8 * (1 - p) + hop(t, h, h + 0.55, 0.7)], jar, { turn: p * 9, size: 0.8, shadow: 0.1 }); s.crumbs([...to, 0.1], t - h - 0.55, ['#e8bd3c', '#f6dc7f'], { spread: 0.8, size: 0.06, seed: n }); }
    if (t > 0.6) for (let i = 0; i < left; i++) s.thing([0.5 + i * 0.26, 1.7, 1.25], jar, { front: 3, size: 0.6, squash: land(t - 0.6) });
  },
};
