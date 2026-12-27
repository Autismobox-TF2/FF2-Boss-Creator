// The boss roars, and a Sentry gun spins around and fires rockets everywhere
import { boss, player, sentry, go, land, wave, clamp } from '../kit.js';

// When it fires, and where: a direction in quarter turns and how far the rocket goes
const SHOTS = [[1.25, 1.35, 1.5], [1.8, 3.7, 1.6], [2.35, 6.5, 1.75], [2.9, 9.6, 1.6], [3.45, 12.3, 1.7]];
const START = 0.15, X = 2.9, Y = 1.55;

export default {
  tiles: [5, 3], unit: 78, seconds: 5, still: 1.5,
  draw(s, t) {
    let turn = START, kick = 0;
    for (const [when, to] of SHOTS) { turn = turn + (to - turn) * go(t, when - 0.42, when - 0.05); if (t >= when) kick = clamp(1 - (t - when) / 0.25); }
    turn += (16 + START - turn) * go(t, 3.8, 4.4); // back to where it was
    s.thing([0.6, 1.6], b => boss(b, { arms: go(t, 0.3, 0.55) * (1 - go(t, 1.3, 1.7)), look: 0.8 }), { shadow: 0.32, squash: land(t - 0.5) });
    s.thing([X, Y], b => sentry(b, { aim: turn * Math.PI / 2, kick }), { squash: Math.max(...SHOTS.map(([w]) => land(t - w) * 0.6), t < 0.9 ? land(t - 0.65) * 0.6 : 0), shadow: 0.36 });
    const afraid = go(t, 1.2, 1.5) * (1 - go(t, 4.1, 4.5));
    s.thing([4.45, 0.62, Math.abs(wave(t, 0.5, 0.09)) * afraid], b => player(b, { kind: 'engineer', look: -1, arms: afraid }), { shadow: 0.24 });
    SHOTS.forEach(([when, to, far], n) => {
      const a = to * Math.PI / 2, at = r => [X + Math.cos(a) * r, Y + Math.sin(a) * r];
      s.rocket([...at(0.35), 0.8], [...at(far), 0.1], t, when, when + 0.3, { seed: n + 4 });
    });
  },
};
