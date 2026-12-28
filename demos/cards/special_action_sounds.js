// Jumps, attacks and kills of the boss each make their own sound
import { COLORS as C, during, go, hop, land, mix, wave } from '../kit.js';
import { axe, note } from '../things.js';

export default {
  seconds: 5, still: 2.6,
  draw(s, t) {
    const JUMP = [0.5, 1.2], SWING = 1.9, HIT = 3.4, z = hop(t, ...JUMP, 0.7), hit = during(t, SWING - 0.12, SWING + 0.15, 0.12) + during(t, HIT - 0.12, HIT + 0.15, 0.12);
    s.boss([1.7, 1.7, z], { look: 0.8, left: z, right: z, reach: hit, hold: t > 1.3 ? axe : null, aim: mix(-1.5, 0.25, hit) }, { squash: land(t - 1.2) });
    s.sign([1.2, 1.7], b => note(b, C.iceDark), t - JUMP[0], { size: 1.5 }); s.sign([2.4, 1.7], b => note(b, C.fireLight), t - SWING, { size: 1.5, high: 1.4 }); s.sign([3.1, 1.7], b => note(b, C.red), t - HIT, { size: 1.5, high: 1.4 });
    s.fling([mix(4.9, 3.1, go(t, 2.3, 3.1)), 1.7], { kind: 'soldier', look: -0.8, step: t > 2.3 && t < 3.1 ? wave(t, 0.3) : 0 }, t - HIT);
  },
};
