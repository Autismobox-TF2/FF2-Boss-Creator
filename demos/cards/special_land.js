// The boss lands after a jump, and that starts another ability
import { COLORS as C, during, hop, land, mix, part } from '../kit.js';

export default {
  unit: 64, seconds: 4.2, still: 1.95,
  draw(s, t) {
    const JUMP = [0.6, 1.6], NOW = JUMP[1], at = [mix(1.2, 2.6, part(t, ...JUMP)), 1.7], z = hop(t, ...JUMP, 1.3);
    s.boss([...at, z], { look: 0.8, crouch: during(t, 0.2, 0.5, 0.15) * 0.6, arms: z > 0.05 ? 0.8 : during(t, NOW + 0.15, 2.8) }, { squash: land(t - NOW) * 1.2 });
    s.crumbs([2.6, 1.8, 0.1], t - NOW, [C.groundLight, C.earth], { spread: 1, size: 0.07 });
    s.effect([2.6, 1.7], t - NOW - 0.1);
    [[4.3, 1.2, 'soldier'], [4.7, 2.4, 'medic']].forEach(([x, y, kind], n) => { s.hurt([x, y], { kind, look: -0.8 }, t - NOW - 0.35); if (t > NOW + 0.3 && t < NOW + 0.8) s.zap([3, 1.7, 0.8], [x - 0.1, y, 0.5], t, n + 2, 0.1, C.purple); });
  },
};
