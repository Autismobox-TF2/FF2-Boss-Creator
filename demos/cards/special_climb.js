// The boss clings to a wall, climbs up along it, and leaps off
import { go, hop, land, mix, part, wave } from '../kit.js';
import { wall } from '../things.js';

export default {
  unit: 60, seconds: 4.6, still: 2,
  draw(s, t) {
    const WALL = [3.9, 1.7], up = go(t, 1.3, 2.7) * 1.05, off = part(t, 3, 3.6), x = t < 0.9 ? mix(1, 2.9, go(t, 0.3, 0.9)) : off ? mix(2.9, 1, off) : 2.9;
    s.thing(WALL, b => wall(b, 1.2, 2.1));
    s.boss([x, 1.75, t < 0.9 ? hop(t, 0.45, 1.35, 0.35) : off ? mix(1.4, 0, off) + 1.6 * off * (1 - off) : 0.35 + up], { look: off ? -0.6 : 0.8, reach: t > 0.8 && !off ? 0.55 + wave(t, 0.5, 0.3) * (up > 0 && up < 1.05) : 0, right: t > 0.8 && !off ? 0.6 : 0, step: up > 0.02 && up < 1.04 ? wave(t, 0.5) : 0, left: off && off < 1 ? 0.8 : 0 }, { squash: land(t - 0.9) * 0.6 + land(t - 3.6), front: 0.3 });
  },
};
