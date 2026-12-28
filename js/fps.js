// Measures how smooth the preview is, on the page itself. Only there with ?fps in the address.
// camera() returns the angle of the camera around the boss
import { el } from './dom.js';

const SECONDS = 5;
export function showFps(host, camera) {
  const box = Object.assign(el('p.fps'), { camera }), pictures = []; // tools/check_fps.mjs asks for the angle
  host.append(box);
  let last = performance.now(), angle = camera(), signals = 0, said = 0;
  host.addEventListener('pointermove', () => { signals++; });
  requestAnimationFrame(function look() {
    const now = performance.now(), to = camera(), turn = Math.atan2(Math.sin(to - angle), Math.cos(to - angle));
    pictures.push({ now, gap: now - last, turn, signals });
    [last, angle, signals] = [now, to, 0];
    while (now - pictures[0].now > SECONDS * 1000) pictures.shift();
    if (now - said > 500) { said = now; box.textContent = text(); }
    requestAnimationFrame(look);
  });
  function text() {
    const gaps = pictures.map(p => p.gap).sort((a, b) => a - b), mean = list => list.reduce((sum, x) => sum + x, 0) / list.length;
    const uneven = unevenness(pictures.map(p => p.turn)), moved = pictures.filter(p => p.signals).map(p => p.signals);
    return [`${Math.round(1000 / mean(gaps))} fps`, `Slowest picture ${Math.round(gaps.at(-1))} ms`, `Slower than twice the usual ${gaps.filter(g => g > 2 * gaps[gaps.length >> 1]).length}`,
      `Camera ${uneven === null ? 'stands still' : `${Math.round(uneven * 100)}% uneven`}`, moved.length && `Mouse signals per picture up to ${Math.max(...moved)}`].filter(Boolean).join('\n');
  }
}
// How much the turn of the camera differs from one picture to the next, compared with the turn itself. 0 is perfectly even
export function unevenness(turns) {
  let size = 0, change = 0, n = 0;
  for (let i = 1; i < turns.length; i++) if (turns[i] && turns[i - 1]) { size += Math.abs(turns[i]); change += Math.abs(turns[i] - turns[i - 1]); n++; }
  return n > 20 ? change / size : null;
}
