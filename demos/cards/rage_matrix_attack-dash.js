// Every attack dashes to an enemy and hits them
import { COLORS as C, clamp, during, ease, mix, part } from '../kit.js';

export default {
  seconds: 4.4, still: 1.6,
  draw(s, t) {
    const HITS = [[1.1, 2.1, 1.2], [1.9, 3.9, 1.2], [2.7, 3.2, 2.5]], WHO = ['soldier', 'medic', 'scout'], from = [0.8, 1.7];
    const n = HITS.filter(h => t >= h[0]).length, a = n > 1 ? [HITS[n - 2][1] + 0.55, HITS[n - 2][2]] : from, b = n ? [HITS[n - 1][1] + 0.55, HITS[n - 1][2]] : from, p = n ? ease(part(t, HITS[n - 1][0], HITS[n - 1][0] + 0.2)) : 0;
    for (const i of [3, 2, 1, 0]) { const q = clamp(p - i * 0.2); if (!i || (p > 0 && p < 1)) s.boss([mix(a[0], b[0], q), mix(a[1], b[1], q)], { look: b[0] >= a[0] ? 0.8 : -0.8, reach: b[0] >= a[0] && n && t < HITS[n - 1][0] + 0.35 ? 1 : 0, reachLeft: b[0] < a[0] && t < HITS[n - 1][0] + 0.35 ? 1 : 0, arms: i || n ? 0 : during(t, 0.4, 0.9) }, { alpha: i ? 0.25 : 1, tint: i ? [C.ice, 0.7] : null, shadow: i ? 0 : 0.32, front: 0.1 - i * 0.01 }); }
    HITS.forEach(([h, x, y], i) => s.fling([x, y], { kind: WHO[i], look: -0.8 }, t - h - 0.12, i === 2 ? -1 : 1));
  },
};
