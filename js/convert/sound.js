// Turns sounds into ones that TF2 plays: .mp3 and .wav at 11025, 22050 or 44100 Hz, and .wav with 8 or 16 bits or MS ADPCM.
// A .wav stays a .wav, because only those can loop in the game. Everything else becomes an .mp3, which is a small download.
// Sounds that already play in TF2 are left as they are.
import { SOUNDS, VIDEOS } from './kinds.js';

const RATES = [11025, 22050, 44100], RATE = 44100;
const view = b => new DataView(b.buffer, b.byteOffset, b.byteLength);
const word = (b, p) => String.fromCharCode(...b.subarray(p, p + 4));

// The pieces of a .wav or .aiff: { name: [start, size] }. size can be more than there is, when the file was cut off
function chunks(b, little) {
  const out = {}, v = view(b);
  for (let p = 12; p + 8 <= b.length;) {
    const size = v.getUint32(p + 4, little);
    out[word(b, p)] ??= [p + 8, size];
    p += 8 + size + (size & 1);
  }
  return out;
}

function wavPlays(b) {
  if (word(b, 0) !== 'RIFF' || word(b, 8) !== 'WAVE') return false;
  const { 'fmt ': fmt, data, bext } = chunks(b, true), v = view(b);
  if (!fmt || !data || bext || fmt[0] + 16 > b.length || data[0] + data[1] > b.length) return false;
  const at = n => v.getUint16(fmt[0] + n, true), kind = at(0), bits = at(14);
  return (kind === 1 ? bits === 8 || bits === 16 : kind === 2 && bits === 4) && at(2) <= 2 && RATES.includes(v.getUint32(fmt[0] + 4, true));
}

// An .mp3 has no header for the whole file, so this looks for three frames right after each other, or fewer up to the end
const BITRATES = [[0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]];
function mp3Frame(b, p) {
  if (b[p] !== 0xff || (b[p + 1] & 0xe6) !== 0xe2) return null; // layer 3 only
  const version = (b[p + 1] >> 3) & 3, rate = [44100, 48000, 32000][(b[p + 2] >> 2) & 3] / [4, 0, 2, 1][version], bits = BITRATES[version === 3 ? 0 : 1][b[p + 2] >> 4];
  return Number.isFinite(rate) && bits ? { rate, next: p + Math.floor((version === 3 ? 144000 : 72000) * bits / rate) + ((b[p + 2] >> 1) & 1) } : null;
}
function mp3Plays(b) {
  if (/^(RIFF|OggS|fLaC|FORM)$/.test(word(b, 0)) || word(b, 4) === 'ftyp') return false; // another kind of sound with the wrong name
  let p = 0;
  while (word(b, p).startsWith('ID3')) p += 10 + (b[p + 6] << 21 | b[p + 7] << 14 | b[p + 8] << 7 | b[p + 9]) + (b[p + 5] & 16 ? 10 : 0); // title, artist and cover
  for (; p < b.length - 4; p++) {
    const one = mp3Frame(b, p), two = one && mp3Frame(b, one.next), three = two && mp3Frame(b, two.next);
    if (one && (three || (two ?? one).next === b.length)) return [one, two, three].every(f => !f || RATES.includes(f.rate));
  }
  return false;
}

// Most browsers don't open .aiff. It has the same samples as a .wav, only with the bytes the other way around
function aiffToWav(b) {
  const { COMM: comm, SSND: ssnd } = chunks(b, false), v = view(b);
  if (!comm || !ssnd) return b;
  const channels = v.getUint16(comm[0]), bits = v.getUint16(comm[0] + 6), rate = Math.round(v.getUint32(comm[0] + 10) * 2 ** (v.getUint16(comm[0] + 8) - 16383 - 31));
  const packed = word(b, 8) === 'AIFC' ? word(b, comm[0] + 18) : 'NONE', bytes = Math.ceil(bits / 8), from = ssnd[0] + 8 + v.getUint32(ssnd[0]);
  if (!['NONE', 'twos', 'sowt', 'fl32', 'FL32'].includes(packed)) return b;
  const data = b.slice(from, ssnd[0] + ssnd[1]);
  if (bytes === 1) data.forEach((x, n) => { data[n] = x ^ 128; });
  else if (packed !== 'sowt') for (let p = 0; p + bytes <= data.length; p += bytes) data.subarray(p, p + bytes).reverse();
  return wav(data, { kind: /^fl32$/i.test(packed) ? 3 : 1, channels, rate, bits: bytes * 8 });
}

// more: other pieces to put in the file, [[name, bytes]]
function wav(data, { kind = 1, channels, rate, bits }, more = []) {
  const fmt = new Uint8Array(16), f = view(fmt), size = channels * bits / 8;
  [[0, kind], [2, channels], [12, size], [14, bits]].forEach(([p, x]) => f.setUint16(p, x, true));
  f.setUint32(4, rate, true);
  f.setUint32(8, rate * size, true);
  const all = [['fmt ', fmt], ...more, ['data', data]], out = new Uint8Array(all.reduce((n, [, d]) => n + 8 + d.length + (d.length & 1), 12)), v = view(out);
  const put = (p, text) => out.set([...text].map(c => c.charCodeAt(0)), p);
  put(0, 'RIFF');
  v.setUint32(4, out.length - 8, true);
  put(8, 'WAVE');
  let p = 12;
  for (const [name, d] of all) { put(p, name); v.setUint32(p + 4, d.length, true); out.set(d, p + 8); p += 8 + d.length + (d.length & 1); }
  return out;
}

// Where a .wav loops, moved along with the new rate. Valve's games read both kinds of markers
function loops(b, length) {
  if (word(b, 0) !== 'RIFF') return [];
  const { 'fmt ': fmt, 'cue ': cue, smpl } = chunks(b, true), out = [];
  if (!fmt) return out;
  const scale = RATE / view(b).getUint32(fmt[0] + 4, true);
  const copy = (name, [start, size], head, count, places) => {
    const d = b.slice(start, start + size), v = view(d);
    if (d.length < head) return;
    for (let n = 0, p = head; n < v.getUint32(count, true) && p + 24 <= d.length; n++, p += 24)
      for (const at of places) v.setUint32(p + at, Math.min(Math.round(v.getUint32(p + at, true) * scale), length - 1), true);
    if (name === 'smpl') v.setUint32(8, Math.round(1e9 / RATE), true);
    out.push([name, d]);
  };
  if (cue) copy('cue ', cue, 4, 0, [4, 20]);
  if (smpl) copy('smpl', smpl, 36, 28, [8, 12]);
  return out;
}

// The samples of any sound this browser can open, at 44100 Hz and with one or two channels
async function decode(b) {
  const bytes = word(b, 0) === 'FORM' ? aiffToWav(b) : b;
  let sound = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(bytes.slice().buffer);
  if (sound.numberOfChannels > 2) {
    const mix = new OfflineAudioContext(2, sound.length, RATE), source = mix.createBufferSource();
    source.buffer = sound;
    source.connect(mix.destination);
    source.start();
    sound = await mix.startRendering();
  }
  return Array.from({ length: sound.numberOfChannels }, (_, n) => sound.getChannelData(n));
}

function makeWav(channels, old) {
  const length = channels[0].length, data = new Int16Array(length * channels.length);
  channels.forEach((c, n) => { for (let k = 0; k < length; k++) data[k * channels.length + n] = Math.max(-32768, Math.min(32767, Math.round(c[k] * 32768))); });
  return wav(new Uint8Array(data.buffer), { channels: channels.length, rate: RATE, bits: 16 }, loops(old, length));
}

async function loadEncoder() {
  const { createEncoder } = await import('../../vendor/libs/wasm-media-encoders.js'), r = await fetch(new URL('../../vendor/libs/lame.wasm', import.meta.url));
  if (!r.ok) throw new Error(r.status);
  return createEncoder('audio/mpeg', await r.arrayBuffer());
}
async function makeMp3(channels, encoder) {
  encoder.configure({ sampleRate: RATE, outputSampleRate: RATE, channels: channels.length, bitrate: channels.length === 1 ? 96 : 160 });
  const out = [];
  let rest = performance.now();
  for (let p = 0; p < channels[0].length; p += RATE) {
    out.push(encoder.encode(channels.map(c => c.subarray(p, p + RATE))).slice());
    if (performance.now() - rest > 40) { await new Promise(r => setTimeout(r)); rest = performance.now(); } // the page keeps working
  }
  out.push(encoder.finalize().slice());
  return new Uint8Array(await new Blob(out).arrayBuffer());
}

// list: [[path, bytes]] of everything that was dropped in. say gets a text while it works.
// Returns { list, converted: how many, skipped: [names], kept: [names] }. kept are the .mp3 and .wav files that TF2 may not
// play and that could not be converted. They stay as they are, because a boss that came with them names them
export async function convertSounds(list, say) {
  const out = [], skipped = [], kept = [], boss = list.some(([p]) => /\.(cfg|mdl)$/i.test(p)); // a video next to a boss only shows it
  const work = new Set(list.filter(([p, b]) => SOUNDS.test(p) && !(boss && VIDEOS.test(p)) && !(/\.wav$/i.test(p) ? wavPlays(b) : /\.mp3$/i.test(p) && mp3Plays(b))));
  const taken = new Set(list.map(([p]) => p.toLowerCase()));
  let n = 0, converted = 0, encoder;
  for (const file of list) {
    if (!work.has(file)) { out.push(file); continue; }
    const [path, bytes] = file;
    say(work.size === 1 ? 'Converting the sound…' : `Converting sound ${++n} of ${work.size}…`);
    const name = path.replace(/^.*[\\/]/, ''), isWav = /\.wav$/i.test(path);
    const leave = why => { if (/\.(mp3|wav)$/i.test(path)) { out.push(file); kept.push(name); } else skipped.push(`${name} (${why})`); };
    let channels;
    try { channels = await decode(bytes); } catch { /* damaged, or a kind that this browser doesn't know */ }
    if (!channels?.[0].length) { leave("this browser can't open it, save it as .mp3 first"); continue; }
    if (!isWav && encoder === undefined) encoder = await loadEncoder().catch(() => null);
    if (!isWav && !encoder) { leave('the converter did not load, try again later'); continue; }
    converted++;
    if (isWav) { out.push([path, makeWav(channels, bytes)]); continue; }
    const stem = path.replace(/\.\w+$/, '');
    let to = /\.mp3$/i.test(path) ? path : `${stem}.mp3`;
    if (to !== path) for (let k = 2; taken.has(to.toLowerCase()); k++) to = `${stem}_${k}.mp3`;
    taken.add(to.toLowerCase());
    out.push([to, await makeMp3(channels, encoder)]);
  }
  return { list: out, converted, skipped, kept };
}
