// Lightning from the boss's fist jumps from one enemy to the next, weaker every time
import { boss, player, go, land, part, chance } from '../kit.js';

const PLAYERS = [{ kind: 'heavy', x: 2.05, y: 0.75 }, { kind: 'soldier', x: 2.9, y: 2.3 }, { kind: 'engineer', x: 3.75, y: 0.8 }, { kind: 'scout', x: 4.6, y: 2.1 }];
const FIRST = 1, NEXT = 0.32, LIGHT = '#ffd9ff', PURPLE = '#f46cf4';

function bolt(s, from, to, since, width, seed) {
  if (since < 0 || since > 0.42) return;
  const [x1, y1] = s.spot(from), [x2, y2] = s.spot(to), n = 7, now = Math.floor(since / 0.07), far = part(since, 0, 0.09);
  const points = Array.from({ length: n + 1 }, (_, i) => {
    const p = i / n * far, off = i % n ? (chance(seed * 90 + now * 13 + i) - 0.5) * 0.5 : 0, long = Math.hypot(x2 - x1, y2 - y1) || 1;
    return [(x1 + (x2 - x1) * p - x1) / s.unit - (y2 - y1) / long * off, (y2 - y1) * p / s.unit + (x2 - x1) / long * off];
  });
  const thin = 1 - part(since, 0.25, 0.42);
  s.thing(from, b => b.line(points, width * thin, PURPLE).line(points, width * 0.4 * thin, LIGHT), { front: 3 });
}

export default {
  tiles: [5, 3], unit: 78, seconds: 4, still: 1.4,
  draw(s, t) {
    const up = go(t, 0.45, 0.75) * (1 - go(t, 2.1, 2.5)), hand = [1.09, 1.75, 1.18];
    s.thing([0.65, 1.75], b => boss(b, { right: up, look: 0.8 }), { shadow: 0.32, squash: land(t - 0.7) * 0.6 });
    PLAYERS.forEach((p, n) => {
      const since = t - FIRST - n * NEXT, shake = since > 0 && since < 0.45 ? (Math.floor(since / 0.04) % 2 - 0.5) * 0.06 : 0;
      s.thing([p.x + shake, p.y], b => player(b, { kind: p.kind, look: -0.8, arms: since > 0 ? 1 - go(since, 0.45, 0.8) : 0 }), { shadow: 0.24, squash: land(since) });
      const from = n ? [PLAYERS[n - 1].x, PLAYERS[n - 1].y, 0.5] : hand;
      bolt(s, from, [p.x, p.y, 0.5], since + 0.08, 0.13 * 0.8 ** n, n + 1);
      s.crumbs([p.x, p.y, 0.45], since, [LIGHT, PURPLE], { seed: n * 20 + 3, spread: 0.55 * 0.85 ** n });
    });
  },
};
