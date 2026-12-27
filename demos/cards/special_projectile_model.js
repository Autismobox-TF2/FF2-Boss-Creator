// The boss's launcher fires something else than rockets
import { COLORS as C, land, mix, part } from '../kit.js';
import { egg, launcher } from '../things.js';

export default {
  seconds: 3.8, still: 1.4,
  draw(s, t) {
    const SHOTS = [0.6, 1.5, 2.4];
    s.boss([0.9, 1.7], { look: 0.8, reach: 1, hold: b => b.at(0, 0, launcher, { size: 1.35 }) }, { squash: Math.max(...SHOTS.map(v => land(t - v))) * 0.5 });
    SHOTS.forEach((v, n) => { const p = part(t, v, v + 0.75), at = [mix(2.3, 4.4, p), 1.7, 0.8 - p * 0.3 + Math.sin(p * 3.14) * 0.3]; if (p > 0 && p < 1) s.thing(at, b => b.at(0, 0.16, c => egg(c, [C.fireLight, C.heal, '#e8638c'][n]), { size: 1.6 }), { turn: p * 9, shadow: 0.2 }); s.explosion([4.4, 1.7, 0.5], t - v - 0.75, 1, n); });
  },
};
