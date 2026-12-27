// A player who looks at the boss is caught
import { COLORS as C, during, go, land, mix, part } from '../kit.js';
import { eye } from '../things.js';

export default {
  seconds: 4.4, still: 2.3,
  draw(s, t) {
    const TURN = 1.4, NOW = 1.8, at = [3.8, 1.7], look = mix(0.9, -0.9, go(t, TURN, TURN + 0.3));
    s.boss([1.3, 1.7], { look: 0.8 }, { squash: land(t - NOW) * 0.5 });
    s.man(at, { kind: 'scout', look, arms: during(t, NOW, 3.6) }, { squash: land(t - NOW) });
    s.thing([at[0] + look * 0.12, at[1], 0.75], b => b.shape([[0, 0], [Math.sign(look) * 1.7, -0.3], [Math.sign(look) * 1.7, 0.3]], C.fireLight), { alpha: 0.4 * Math.abs(look) * (1 - part(t, 2.8, 3.2)), front: -0.1 });
    s.effect(at, t - NOW); s.sign([1.3, 1.7], eye, t - NOW, { long: 1.6, size: 1.6 });
  },
};
