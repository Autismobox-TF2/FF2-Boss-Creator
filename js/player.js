// Plays sounds: one at a time, with a bar to pause and stop it and for the volume, which is the same everywhere on the site

import { $, el, icon, toast } from './dom.js';

const KEY = 'ff2-boss-creator-volume', audio = new Audio();
let now = null, turn = 0, bar, always = false;
try { audio.volume = Math.min(1, Math.max(0, parseFloat(localStorage.getItem(KEY) ?? '0.5') || 0)); } catch { audio.volume = 0.5; }

const clock = s => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '');
const playing = path => now === path && !audio.paused;
function show() {
  for (const b of document.querySelectorAll('button[data-play]')) { const on = !!b.dataset.play && playing(b.dataset.play); b.textContent = on ? 'Pause' : 'Play'; b.classList.toggle('on', on); }
  if (!bar) return;
  bar.hidden = !now && !always;
  bar.pause.disabled = bar.stop.disabled = bar.at.disabled = !now;
  bar.pause.title = bar.pause.ariaLabel = now && !audio.paused ? 'Pause' : 'Play';
  bar.pause.replaceChildren(icon(now && !audio.paused ? 'pause-button' : 'play-button'));
  bar.name.textContent = now ? now.replace(/^.*\//, '') : 'Nothing is playing';
  bar.name.title = now ?? '';
  tick();
}
function tick() {
  const all = Number.isFinite(audio.duration) ? audio.duration : 0;
  bar.at.max = all || 1;
  bar.at.value = now ? audio.currentTime : 0;
  bar.time.textContent = now && all ? `${clock(audio.currentTime)} / ${clock(all)}` : '';
}
for (const e of ['play', 'pause']) audio.addEventListener(e, show);
audio.addEventListener('timeupdate', () => bar && tick());
audio.addEventListener('durationchange', () => bar && tick());
audio.addEventListener('ended', () => stop());

export function stop() {
  turn++;
  now = null;
  audio.pause();
  if (audio.src) { URL.revokeObjectURL(audio.src); audio.removeAttribute('src'); audio.load(); }
  show();
}
// load(path) gives { data, type }. The same sound again pauses it, or goes on with it
export async function play(path, load) {
  if (now === path && audio.src) { if (audio.paused) audio.play().catch(() => {}); else audio.pause(); return; }
  stop();
  const mine = turn;
  try {
    const { data, type } = await load(path);
    if (mine !== turn) return; // something else was chosen in the meantime
    now = path;
    audio.src = URL.createObjectURL(new Blob([data], { type }));
    await audio.play();
  } catch (e) { if (mine === turn && e.name !== 'AbortError') { stop(); toast('This sound does not play here.'); } }
}
// A button that plays what path() is at that moment
export const playButton = (path, load, props = {}) => el('button', { type: 'button', title: 'Play', dataset: { play: path() }, onclick: e => { e.currentTarget.dataset.play = path(); play(path(), load); }, ...props }, playing(path()) ? 'Pause' : 'Play');

// How many seconds a sound lasts, or undefined when the browser can't tell
export async function lengthOf(path, load) {
  try {
    const { data, type } = await load(path), test = new Audio(), url = URL.createObjectURL(new Blob([data], { type }));
    return await new Promise(done => { test.onloadedmetadata = () => done(Number.isFinite(test.duration) ? test.duration : undefined); test.onerror = () => done(undefined); test.src = url; }).finally(() => URL.revokeObjectURL(url));
  } catch { return undefined; }
}

export function makeBar() {
  bar = el('div.player', { role: 'group', ariaLabel: 'Sound player' });
  bar.pause = el('button', { type: 'button', onclick: () => { if (audio.paused) audio.play().catch(() => {}); else audio.pause(); } });
  bar.stop = el('button', { type: 'button', title: 'Stop', ariaLabel: 'Stop', onclick: stop }, el('i.square'));
  bar.name = el('span.name');
  bar.at = el('input', { type: 'range', min: 0, step: 'any', value: 0, ariaLabel: 'Position in the sound', oninput: e => { audio.currentTime = +e.target.value; } });
  bar.time = el('span.time');
  const volume = el('input', { type: 'range', min: 0, max: 1, step: 0.01, value: audio.volume, ariaLabel: 'Volume', title: 'Volume', oninput: e => { audio.volume = +e.target.value; try { localStorage.setItem(KEY, e.target.value); } catch { /* only for this visit */ } } });
  bar.append(bar.pause, bar.stop, bar.name, bar.at, bar.time, el('label.volume', { title: 'Volume' }, icon('sound-on'), volume));
  document.body.append(bar);
  show();
}
// On the Sounds screen and in the list of TF2's sounds the bar is always there. An open window covers the page, so the bar goes inside it
export function keepBar(on, inside = null) {
  always = on;
  if (inside) inside.lastElementChild.before(bar); else document.body.append(bar);
  show();
}
