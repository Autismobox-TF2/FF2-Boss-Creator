// The boss rolls a die twice. What happens depends on the number
import { boss, COLORS as C, go, land, part, chance } from '../kit.js';
import { bomb, medkit, die } from '../things.js';

const ROLLS = [{ from: 0.5, number: 2 }, { from: 3.1, number: 5 }], TIME = 1.05, END = [2.9, 1.85];

export default {
  seconds: 6, still: 1.9,
  draw(s, t) {
    const roll = t < ROLLS[1].from ? 0 : 1, { from, number } = ROLLS[roll], since = t - from, stop = from + TIME;
    const throwing = go(t, from - 0.3, from - 0.05) * (1 - go(t, from, from + 0.3));
    s.thing([0.75, 1.5], b => boss(b, { right: throwing, look: 0.8 }), { shadow: 0.32, squash: land(since) * 0.5 || land(t - ROLLS[1].from - TIME - 0.65) * 0.7 });

    if (since >= 0) {
      // Two bounces, and the last quarter turn ends flat
      const p = part(since, 0, TIME), x = 1.2 + (END[0] - 1.2) * (1 - (1 - p) ** 1.6), hops = [[0, 0.42, 1], [0.42, 0.76, 0.5], [0.76, 1, 0.16]];
      const [a, b, high] = hops.find(h => p <= h[1]), q = (p - a) / (b - a), z = a ? high * 4 * q * (1 - q) : 1.1 * (1 - q * q) + q * (1 - q);
      const shown = p > 0.7 ? number : 1 + Math.floor(chance(Math.floor(p * 9) + roll * 20) * 6);
      s.thing([x, END[1], z], d => die(d, shown, (p - 1) * 7 * (1 - p * 0.3)), { shadow: 0.26, squash: land(since - TIME * 0.42) * 0.7 || land(since - TIME), alpha: roll ? 1 : 1 - part(t, stop + 1.1, stop + 1.3) });
      s.crumbs([x, END[1]], since - TIME * 0.42, [C.groundLight, C.groundDark], { spread: 0.35 });
    }

    // The bomb goes off after the first roll, and is back before the end
    const boom = ROLLS[0].from + TIME + 0.55, light = part(t, boom - 0.45, boom);
    if (t < boom) s.thing([4.25, 0.8], b => { bomb(b); if (light) b.circle(0.2, -0.48, 0.05 + chance(Math.floor(t * 20)) * 0.03, C.fireLight); }, { shadow: 0.24, squash: land(t - boom + 0.45) - light * 0.1 });
    s.explosion([4.25, 0.8, 0.2], t - boom, 1.5, 3);

    // The medkit hops to the boss
    const heal = ROLLS[1].from + TIME + 0.15, q = part(t, heal, heal + 0.5);
    s.thing([4.25 + (0.95 - 4.25) * q, 2.3 - 0.7 * q, 0.45 * q + 4 * q * (1 - q)], medkit, { shadow: 0.26, squash: land(t - heal) * 0.6, alpha: q < 1 ? 1 : 0, front: q > 0.7 ? 1 : 0 });
    // The green crosses of healing rise from the boss
    for (let i = 0; i < 8; i++) {
      const age = t - heal - 0.5 - i * 0.05;
      if (age > 0 && age < 0.6) s.thing([0.75 + (chance(i + 3) - 0.5) * 1, 1.5, 0.35 + chance(i + 30) * 0.7 + age * 0.7], b => b.box(-0.03, -0.09, 0.06, 0.18, C.heal, 0.01).box(-0.09, -0.03, 0.18, 0.06, C.heal, 0.01), { front: 1, alpha: 1 - part(age, 0.35, 0.6) });
    }
  },
};
