// The round starts
import { COLORS as C, during, go, land, wave } from '../kit.js';

export default {
  seconds: 4, still: 1.7,
  draw(s, t) {
    const OPEN = 1.2, NOW = 1.6, up = go(t, OPEN, OPEN + 0.5);
    s.boss([1.4, 1.7], { look: 0.8, arms: during(t, NOW, 2.7) }, { squash: land(t - NOW) });
    s.man([4.2, 1.4], { kind: 'soldier', look: -0.8, step: t > OPEN + 0.3 && t < 2.4 ? wave(t, 0.3) : 0 }); s.man([4.4, 2.3], { kind: 'medic', look: -0.8 });
    // The gate of a spawn room goes up
    s.thing([2.8, 1.75], b => { b.box(-0.16, -2, 0.12, 2, C.metalDark, 0.02).box(0.36, -1.7, 0.12, 2, C.metalDark, 0.02); });
    s.thing([2.9, 1.8, up * 1.8], b => { for (let i = 0; i < 5; i++) b.shape([[-0.12, -0.36 * i], [0.38, -0.36 * i + 0.3], [0.38, -0.36 * i + 0.02], [-0.12, -0.36 * i - 0.28]], i % 2 ? C.metalLight : C.fire, 0.01); }, { front: 0.1 });
    s.effect([1.4, 1.7], t - NOW);
  },
};
