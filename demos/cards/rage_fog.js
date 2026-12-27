// Fog covers the map
import { during, land, wave } from '../kit.js';

export default {
  seconds: 4.6, still: 2.2,
  draw(s, t) {
    const on = during(t, 1.1, 3.4, 0.6);
    s.boss([1.5, 1.8], { look: 0.8, arms: during(t, 0.6, 1.5) }, { squash: land(t - 1.1) });
    s.man([3.4, 1.1], { kind: 'soldier', look: -0.6 }); s.man([4.1, 2.2], { kind: 'pyro', look: wave(t, 1.4, 0.8) });
    s.screen(b => { b.c.globalAlpha = on * 0.55; b.box(0, 0, 480, 256, '#d5dade', 0); b.c.globalAlpha = on * 0.5; for (let i = 0; i < 9; i++) { const x = ((i * 97 + t * (14 + i * 3)) % 700) - 110, y = 40 + (i * 53) % 210; b.oval(x, y, 110, 26, '#eceff1').oval(x + 50, y - 14, 60, 22, '#eceff1'); } });
  },
};
