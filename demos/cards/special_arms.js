// In first person, the boss has the arms of another class
import { COLORS as C, during, go, land, wave } from '../kit.js';

export default {
  seconds: 4, still: 2.4,
  draw(s, t) {
    const NOW = 1.4, down = during(t, NOW - 0.25, NOW + 0.05, 0.22), on = t >= NOW, punch = during(t, 2.2, 2.45, 0.12), sway = wave(t, 1.6, 3);
    s.man([2.5, 0.9], { kind: 'soldier', look: wave(t, 1.6, 0.4), arms: go(t, 2.4, 2.5) * (1 - go(t, 3, 3.3)) }, { squash: land(t - 2.4), size: 0.9 });
    s.crumbs([2.5, 1, 0.5], t - 2.4, C.red);
    s.screen(b => { for (const x of [-1, 1]) { const p = x > 0 ? punch : 0, y = sway * x + down * 110; b.at(240 + x * (118 - p * 80), 262 + y - p * 60, c => { c.line([[x * 60, 60], [0, -40]], 62, on ? C.skin : C.tan).line([[x * 60, 60], [x * 25, 2]], 70, on ? C.red : C.tan); if (on) c.line([[x * 14, -18], [x * 3, -36]], 60, C.white); c.box(-36, -96, 72, 62, on ? C.skin : C.tan, 22); for (const f of [-16, 1, 18]) c.line([[f, -90], [f, -66]], 4, on ? C.skinDark : C.tanDark); }); } });
  },
};
