// The boss copies the class and weapon of a player
import { COLORS as C, ease, go, land, mix, part } from '../kit.js';
import { launcher, leftward } from '../things.js';

export default {
  seconds: 4.2, still: 2,
  draw(s, t) {
    const NOW = 1.4, has = t >= NOW;
    s.man([3.7, 1.7], { kind: 'soldier', look: -0.8, reach: 1, hold: leftward(launcher) });
    if (t > 0.8 && !has) { const p = part(t, 0.8, NOW); s.thing([mix(4, 1.9, ease(p)), 1.7, 0.5 + Math.sin(p * 3.14) * 0.6 + p * 0.3], launcher, { tint: [C.ice, 0.6], alpha: 0.75, front: 1, size: 1 + p * 0.3 }); }
    s.boss([1.3, 1.7], { look: 0.8, reach: go(t, 0.5, 0.8), hold: has ? b => b.at(0, 0, launcher, { size: 1.35 }) : null }, { squash: land(t - NOW) + land(t - 2.4) * 0.3 });
    // The Soldier's helmet, for the copied class
    if (has) s.thing([1.35, 1.7, 1.12], b => { b.c.beginPath(); b.c.arc(0, 0, 0.28, Math.PI, 0); b.fill('#6c6a55').box(-0.31, -0.04, 0.62, 0.08, '#54523f', 0.03); }, { squash: land(t - NOW), front: 0.2 });
    s.puff([1.3, 1.7], t - NOW + 0.06, C.smoke); s.rocket([2.7, 1.5, 0.8], [5.9, 1.5, 0.8], t, 2.4, 3.1);
  },
};
