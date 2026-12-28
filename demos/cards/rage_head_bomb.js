// The head of a player is a bomb that explodes between the enemies
import { COLORS as C, go, land, part, wave } from '../kit.js';
import { bomb } from '../things.js';

export default {
  seconds: 4.4, still: 1.9,
  draw(s, t) {
    const NOW = 0.7, B = 2.8, x = go(t, 1.1, 2.2, 0.9, 3.1), beep = t > NOW && t < B && (t * (2 + t * 1.5)) % 1 < 0.35;
    s.effect([0.9, 1.7], t - NOW + 0.1);
    if (t < B) { s.man([x, 1.7], { kind: 'soldier', look: 0.8, arms: 0.7 * part(t, NOW, NOW + 0.3), step: t > 1.1 && t < 2.2 ? wave(t, 0.28) : 0 }, { squash: land(t - NOW) }); if (t > NOW) s.thing([x, 1.7, 0.56], bomb, { size: 1.35, front: 0.2, squash: land(t - NOW), tint: [C.red, beep ? 0.55 : 0] }); }
    s.explosion([3.1, 1.75, 0.4], t - B, 2);
    s.fling([3.9, 1.3], { kind: 'heavy', team: 'blu', look: -0.8 }, t - B); s.fling([2.4, 2.3], { kind: 'scout', team: 'blu', look: 0.8 }, t - B, -1); s.fling([4.3, 2.3], { kind: 'pyro', team: 'blu', look: -0.8 }, t - B);
  },
};
