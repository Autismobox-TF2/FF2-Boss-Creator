// An arrow explodes where it hits, and hurts everyone there
import { COLORS as C, land, mix, part } from '../kit.js';
import { bow } from '../things.js';

export default {
  seconds: 4, still: 1.75,
  draw(s, t) {
    const SHOT = 1.2, HIT = 1.7, p = part(t, SHOT, HIT);
    s.effect([0.9, 1.7], t - 0.4);
    s.man([0.9, 1.7], { kind: 'sniper', look: 0.8, reach: 1, hold: bow }, { squash: land(t - SHOT) * 0.4 });
    if (p > 0 && p < 1) s.thing([mix(1.5, 3.7, p), 1.7, 0.55], b => b.line([[-0.25, 0], [0.12, 0]], 0.03, C.leatherLight).shape([[0.12, -0.04], [0.22, 0], [0.12, 0.04]], C.metalLight, 0.01));
    s.explosion([3.8, 1.75, 0.45], t - HIT, 1.7);
    for (const [n, [x, y, kind]] of [[3.9, 1.7, 'heavy'], [3.1, 1.1, 'scout'], [4.4, 2.4, 'pyro']].entries()) s.hurt([x, y], { kind, team: 'blu' }, t - HIT - n * 0.03);
  },
};
