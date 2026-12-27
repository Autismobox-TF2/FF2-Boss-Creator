// Rockets of the boss trail burning particles
import { COLORS as C, chance, land, mix, part, rocket, star } from '../kit.js';
import { launcher } from '../things.js';

export default {
  seconds: 3.8, still: 1.5,
  draw(s, t) {
    const SHOTS = [0.7, 2];
    s.boss([0.9, 1.7], { look: 0.8, reach: 1, hold: b => b.at(0, 0, launcher, { size: 1.35 }) }, { squash: Math.max(...SHOTS.map(v => land(t - v))) * 0.5 });
    SHOTS.forEach((v, n) => { const q = part(t, v, v + 1), at = p => [mix(2.3, 6.2, p), 1.7, 0.8]; for (let i = 0; i < 26; i++) { const made = v + i * 0.035, age = t - made; if (made < v + 1 && age > 0 && age < 0.55) s.thing([at(part(made, v, v + 1))[0] - 0.15, 1.7 + (chance(i) - 0.5) * 0.3, 0.8 + (chance(i + 30) - 0.5) * 0.35 + age * 0.3], b => i % 3 ? b.circle(0, 0, 0.11 * (1 - age / 0.55), i % 2 ? C.purple : C.heal) : star(b, 0.12 * (1 - age / 0.7), C.fireLight), { front: 0.1 }); } if (q > 0 && q < 1) s.thing(at(q), b => rocket(b), { size: 1.4, front: 0.2 }); });
  },
};
