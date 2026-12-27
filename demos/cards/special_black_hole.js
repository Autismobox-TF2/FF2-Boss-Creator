// Where a rocket of the boss lands, a black hole pulls enemies in
import { COLORS as C, during, go, mix } from '../kit.js';
import { launcher } from '../things.js';

export default {
  seconds: 4.8, still: 2.2,
  draw(s, t) {
    const HIT = 1.4, on = go(t, HIT, HIT + 0.3) * (1 - go(t, 3.6, 3.9)), at = [3.3, 1.7, 0.45], pull = go(t, 1.6, 2.9);
    s.boss([0.8, 1.7], { look: 0.8, reach: during(t, 0.3, 1.2), hold: launcher });
    s.rocket([1.9, 1.7, 0.8], at, t, 0.9, HIT, { blast: 0.7 });
    s.thing(at, b => { for (let i = 0; i < 3; i++) { b.c.beginPath(); b.c.ellipse(0, 0, 0.42 + i * 0.13, 0.42 + i * 0.13, 0, t * 5 + i * 2, t * 5 + i * 2 + 2.2); b.c.lineWidth = 0.06; b.c.lineCap = 'round'; b.c.strokeStyle = C.purple; b.c.stroke(); } b.circle(0, 0, 0.36, '#4b2a6e').circle(0, 0, 0.28, '#0b0810'); }, { size: on, front: 0.4 });
    [[4.6, 1, 'soldier', 1], [4.5, 2.4, 'medic', 1], [2.3, 2.5, 'pyro', -1]].forEach(([x, y, kind, side], n) => s.man([mix(x, at[0] + side * 0.2, pull), mix(y, 1.7, pull), pull * 0.25 + go(t, 3.6, 3.9) * -0.25], { kind, look: -side * 0.8, arms: during(t, 1.7, 3.6) }, { turn: side * -0.5 * pull * (1 - go(t, 3.6, 3.9)), size: 1 - pull * 0.25 * on }));
  },
};
