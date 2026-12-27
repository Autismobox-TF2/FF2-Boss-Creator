// The spell to bring someone back only works once a player is dead
import { COLORS as C, during, ease, go, land, mix, part } from '../kit.js';
import { skull, spell } from '../things.js';

export default {
  unit: 72, seconds: 5.6, still: 3,
  draw(s, t) {
    const HIT = 2, YES = 3.6, fall = part(t, HIT, HIT + 0.35), up = go(t, YES + 0.2, YES + 0.6), down = fall * (1 - up);
    s.boss([1.3, 1.8], { look: 0.8, right: Math.max(during(t, 0.8, 1.3, 0.2), during(t, YES - 0.3, YES + 0.5, 0.2)), reach: during(t, HIT - 0.15, HIT + 0.15, 0.1) }, { squash: land(t - HIT) * 0.4 + land(t - YES) * 0.5 });
    s.man([mix(2.5, 3.2, ease(fall)) + down * 0.35, 1.8, down * 0.18 + fall * (1 - fall) * 1.2], { kind: 'soldier', team: up > 0.1 ? 'blu' : 'red', look: up > 0.5 ? 0.8 : -0.8, arms: up > 0 ? during(t, YES + 0.6, YES + 1.4) : fall * (1 - up) * 0.5 }, { turn: down * 1.5, tint: [up > 0 ? C.heal : C.metal, up > 0 ? 0.5 * (1 - part(t, YES + 0.7, YES + 1.1)) : fall * 0.5], squash: land(t - YES - 0.6) });
    s.crumbs([2.5, 1.8, 0.5], t - HIT, [C.red, C.redDark], { spread: 0.6 });
    if (t > HIT + 0.4 && t < YES + 0.2) s.thing([3.2, 1.8, 0.95], b => skull(b), { front: 2, squash: land(t - HIT - 0.45) });
    spell(s, [1.3, 1.8, 1.85], b => b.box(-0.05, -0.17, 0.1, 0.34, C.heal, 0.02).box(-0.17, -0.05, 0.34, 0.1, C.heal, 0.02), t, { no: [1], yes: YES });
    s.effect([1.3, 1.8], t - YES); s.heal([3.2, 1.8], t - YES - 0.2, 0.8);
  },
};
