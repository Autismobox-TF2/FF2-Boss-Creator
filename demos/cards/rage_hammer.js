// A giant hammer falls on a player, and throws everyone nearby away
import { COLORS as C, during, go, land, part } from '../kit.js';
import { hammer, skull } from '../things.js';

export default {
  unit: 66, seconds: 4.6, still: 1.62,
  draw(s, t) {
    const NOW = 1.6, at = [3.5, 1.7], fall = part(t, 1.25, NOW) ** 2, up = go(t, 2.7, 3.3), swing = (1 - fall) * 1.25 + up * 1.25, away = part(t, NOW, NOW + 0.55), show = go(t, 0.9, 1.15) * (1 - part(t, 3, 3.3)), after = t > NOW ? go(t, NOW, NOW + 0.1) * (1 - go(t, 2.9, 3.4)) : 0;
    s.boss([0.95, 1.7], { look: 0.8, right: during(t, 0.5, 1.3), left: during(t, 0.5, 1.3) }, { squash: land(t - 0.8) * 0.5 + land(t - NOW) * 0.4 });
    s.effect([0.95, 1.7], t - 0.8);
    s.spotOn(at, 0.62 * go(t, 0.9, 1.5), '#000000', 0.25 * (1 - up));
    if (t < NOW) s.man(at, { kind: 'heavy', look: -0.8, arms: go(t, 1.1, 1.3) });
    [[2.65, 1.1, 'scout', -1], [4.5, 1, 'medic', 1], [4.4, 2.5, 'soldier', 1], [2.6, 2.5, 'pyro', -1]].forEach(([x, y, kind, way], n) => s.man([x + way * away * (way < 0 ? 0.45 : 0.6), y, away * (1 - away) * 3.4], { kind, look: -way * 0.8, arms: t > NOW ? 1 - go(t, 2.3, 2.6) : 0 }, { turn: way * Math.sin(away * Math.PI) * 0.7, squash: land(t - NOW - 0.55) }));
    if (show > 0) s.thing([at[0] + 2.3, at[1], 0.45], b => b.at(0, 0, c => c.at(-2.3, 0.45, hammer), { turn: swing }), { front: 0.4, alpha: show, squash: 0 });
    s.ring(at, go(t, NOW, NOW + 0.4) * 2.1, C.white, t > NOW ? 1 - part(t, NOW + 0.1, NOW + 0.45) : 0, 0.1);
    s.crumbs([at[0], at[1] + 0.3, 0.1], t - NOW, [C.earth, C.groundLight], { spread: 1.5, size: 0.08, count: 18 });
    if (after > 0 && t > 2.8) s.thing([at[0], at[1], 0.35], skull, { size: 1.2 * go(t, 2.8, 3), alpha: 1 - part(t, 4.1, 4.4) });
  },
};
