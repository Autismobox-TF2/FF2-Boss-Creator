// The boss calls for a Medic, and that starts another ability
import { COLORS as C, during, go, land } from '../kit.js';
import { speech } from '../things.js';

export default {
  seconds: 4.8, still: 2.2,
  draw(s, t) {
    const READY = 0.7, CALL = 1.6, NOW = 2.3, at = [1.8, 1.8], wait = go(t, READY, READY + 0.2) * (1 - go(t, CALL, CALL + 0.2));
    s.boss(at, { look: 0.8, left: during(t, CALL, 2.2), arms: during(t, NOW, 3.4) }, { squash: land(t - READY) * 0.5 + land(t - CALL) * 0.4 + land(t - NOW), outline: wait > 0.5 ? C.fireLight : null });
    s.sign([at[0] + 0.95, at[1]], b => speech(b, c => c.line([[0, -0.13], [0, 0.13]], 0.09, C.red).line([[-0.13, 0], [0.13, 0]], 0.09, C.red)), t - CALL, { long: 1.7, high: 1.35, size: 1.4 });
    s.effect(at, t - NOW);
    s.hurt([4, 1.8], { kind: 'soldier', look: -0.8 }, t - NOW - 0.25);
    if (t > NOW) s.zap([2.3, 1.8, 0.8], [3.85, 1.8, 0.5], t, 3, t < NOW + 0.7 ? 0.1 : 0, C.purple);
  },
};
