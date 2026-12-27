// Rings hold a player in place, who can't move, aim or attack
import { COLORS as C, during, go, land, mix, shake, wave } from '../kit.js';

export default {
  seconds: 4, still: 1.9,
  draw(s, t) {
    const on = during(t, 1, 3, 0.2), at = [3.4, 1.7];
    s.boss([1.1, 1.7], { look: 0.8, reach: during(t, 0.4, 2.9) }, { squash: land(t - 0.75) * 0.4 });
    s.man([at[0] + (t < 1 ? wave(t, 1.6, 0.3) : shake(t % 0.9 - 0.5, 0.3, 0.03) * on), at[1]], { kind: 'soldier', look: -0.8, step: t < 1 ? wave(t, 0.4) : 0 }, { squash: land(t - 1.05) });
    for (const [n, z] of [0.15, 0.45, 0.75].entries()) for (const front of [false, true]) s.thing([at[0], at[1], z], b => { b.c.beginPath(); b.c.ellipse(0, 0, mix(0.9, 0.38, go(t, 0.9, 1.15)), mix(0.35, 0.13, go(t, 0.9, 1.15)), 0, front ? 0 : Math.PI, front ? Math.PI : 0); b.c.lineWidth = 0.06; b.c.strokeStyle = n % 2 ? '#50ff5a' : C.heal; b.c.stroke(); }, { alpha: on, front: front ? 0.2 : -0.2 });
  },
};
