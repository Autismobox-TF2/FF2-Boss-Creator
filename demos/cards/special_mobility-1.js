// The boss crouches to charge, and jumps onto a roof
import { boss, player, COLORS as C, go, land, part, ease, mix } from '../kit.js';

const UP = 1.5, OFF = 1.3, DOWN = 2.35, HOUSE = 1.05;

export default {
  tiles: [6, 2], unit: 66, seconds: 4.2, still: 1.8,
  draw(s, t) {
    const p = part(t, OFF, DOWN), air = p > 0 && p < 1;
    s.thing([4.5, 1.72], b => {
      b.box(-1.2, -HOUSE, 2.4, HOUSE, '#8d4a32', 0.04);
      for (let i = 1; i < 6; i++) b.line([[-1.2 + i * 0.4, -HOUSE + 0.1], [-1.2 + i * 0.4, -0.04]], 0.02, '#743a26');
      b.box(-0.3, -0.85, 0.6, 0.85, '#5d2f20', 0.03).line([[-0.24, -0.78], [0.24, -0.06]], 0.05, '#8d4a32').line([[0.24, -0.78], [-0.24, -0.06]], 0.05, '#8d4a32');
      b.box(-1.28, -HOUSE - 0.55, 2.56, 0.6, C.metalDark, 0.05).box(-1.28, -HOUSE - 0.55, 2.56, 0.5, C.metal, 0.05);
      for (let i = 1; i < 8; i++) b.line([[-1.28 + i * 0.32, -HOUSE - 0.48], [-1.28 + i * 0.32, -HOUSE - 0.12]], 0.02, C.metalLight);
    });
    const crouch = t < OFF ? go(t, 0.35, 1.1) : 0, x = mix(1.3, 4.5, p), z = mix(0, HOUSE + 0.2, p) + 4 * UP * 0.55 * p * (1 - p);
    // In the air the boss is in front of the house
    s.thing([x, 1.3, z], b => boss(b, { crouch, look: go(t, 0.35, 0.8) * (1 - go(t, DOWN, DOWN + 0.4)), arms: air ? 1 - ease(p) * 0.6 : crouch * -0.1 }), { shadow: t < OFF ? 0.32 : 0, squash: t < OFF ? crouch * 0.06 : air ? -0.16 * (1 - p) : land(t - DOWN), front: 1 });
    s.crumbs([1.3, 1.35], t - OFF, [C.groundLight, C.groundDark], { spread: 0.8, size: 0.05 });
    s.crumbs([4.5, 1.4, HOUSE + 0.2], t - DOWN, [C.metalLight, C.smoke], { spread: 0.7, size: 0.04 });
    const seen = go(t, OFF + 0.1, OFF + 0.4);
    s.thing([2.55, 1.55], b => player(b, { kind: 'scout', look: mix(-1, 1, seen), arms: seen * 0.7 }), { shadow: 0.24, squash: land(t - OFF - 0.1) * 0.5 });
  },
};
