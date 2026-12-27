// The boss raises both fists, and rockets rain down around the boss
import { boss, player, go, land, part, chance } from '../kit.js';

// Where and when every rocket lands
const HITS = [[0.8, 2.2], [4.1, 0.6], [1.5, 0.5], [4.2, 2.3], [0.5, 1.2], [3.4, 0.4], [4.5, 1.4], [1.2, 1.7], [3.6, 2.5]].map(([x, y], n) => ({ x, y, t: 1.25 + n * 0.27 }));
const PLAYERS = [{ kind: 'soldier', x: 4.05, y: 2.25 }, { kind: 'pyro', x: 0.8, y: 1.05 }, { kind: 'heavy', x: 4.2, y: 0.55 }];

export default {
  tiles: [5, 3], unit: 78, seconds: 4.8, still: 2.4,
  draw(s, t) {
    const up = go(t, 0.3, 0.6) * (1 - go(t, 3.7, 4.1));
    s.thing([2.5, 1.7], b => boss(b, { arms: up }), { shadow: 0.32, squash: land(t - 0.55) * 0.7 });
    PLAYERS.forEach((p, n) => {
      const hit = HITS.find(h => Math.hypot(h.x - p.x, h.y - p.y) < 0.45).t, out = part(t, hit, hit + 0.55), way = Math.sign(p.x - 2.5);
      s.thing([p.x + way * out * 0.5, p.y, out * (1 - out) * 3], b => player(b, { kind: p.kind, look: out ? 0 : -way, arms: Math.max(up * 0.8, out) }), { shadow: 0.24, turn: way * out * 1.5, alpha: 1 - part(t, hit + 0.35, hit + 0.6), squash: land(t - 0.7 - chance(n) * 0.2) * 0.6 });
    });
    HITS.forEach((h, n) => s.rocket([h.x - 1.3, h.y, 3.2], [h.x, h.y, 0.05], t, h.t - 0.42, h.t, { size: 1.15, blast: 1, seed: n + 1 }));
  },
};
