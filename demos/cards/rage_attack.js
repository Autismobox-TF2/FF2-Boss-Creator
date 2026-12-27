// The boss swings at once and keeps swinging, one fist after the other
import { during, land } from '../kit.js';

const HITS = [0.9, 1.3, 1.7, 2.1, 2.5];

export default {
  seconds: 3.6, still: 1.3,
  draw(s, t) {
    const last = HITS.findLastIndex(h => t >= h - 0.15), blow = last < 0 ? 0 : during(t, HITS[last] - 0.15, HITS[last] + 0.05, 0.12);
    s.boss([1.7, 1.7], { look: 0.8, reach: last % 2 ? 0 : blow, right: last % 2 ? blow * 0.3 : 0, left: last % 2 ? blow * 0.9 : 0, reachLeft: 0 }, { squash: land(t - 0.4) * 0.5, front: 0.1 });
    s.hurt([2.95, 1.7], { kind: 'soldier' }, HITS.map(h => t - h));
  },
};
