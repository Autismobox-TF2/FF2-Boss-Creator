// TF2's own animations, models and sounds, from the folder tf2/, and the default bosses, from the folder ff2ot/.
// A file is only fetched when the boss uses it. Without those folders, everything here says there is nothing, and the rest
// of the site works as usual.

import { fetchFile } from './get.js';
import { readZip } from './zip.js';

const shelf = new Map(); // path as the game knows it -> bytes, or { w, h, data } for a picture
const packs = new Map(); // name -> promise
let index = null, sounds = null, names = null, soundNames = {}, rewrite = { bosses: [], files: [] };
const tidy = path => path.toLowerCase().replace(/\\/g, '/').replace(/\/+/g, '/');
const get = path => fetchFile(path.startsWith('ff2ot/') ? path : `tf2/${path}`).then(r => { if (!r.ok) throw new Error('A file did not load. Try again later'); return r; });

export const CLASS_NAMES = { scout: 'Scout', soldier: 'Soldier', pyro: 'Pyro', demo: 'Demoman', heavy: 'Heavy', engineer: 'Engineer', medic: 'Medic', sniper: 'Sniper', spy: 'Spy' };

// The list of what there is
export async function loadIndex() {
  [index, rewrite] = await Promise.all([get('index.json').then(r => r.json()).catch(() => null), get('ff2ot/index.json').then(r => r.json()).catch(() => rewrite)]);
}
// The names of all models and sounds of TF2, also of those that can't be seen or heard here
export async function loadNames() {
  const text = index && await get('names.bin').then(r => new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).text()).catch(() => null);
  soundNames = (index && await get('sound-names.bin').then(r => new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).json()).catch(() => null)) || {};
  names = new Set([...(text ? text.split('\n') : []), ...rewrite.files]);
}
export const hasTf2 = () => !!index;
let everyMove;
// All animations of a class or of Saxton Hale: [{ pack, file, groups: { Taunt: [name] } }]. A pack is 1 to 3 MB, so it is only fetched when someone picks one of its animations.
// includes are the files that the model gets its animations from
export async function allMoves(includes) {
  if (!index) return [];
  if (includes.some(f => rewrite.more?.some(m => m.file === tidy(f).replace(/\.mdl$/, '_all.mdl')))) return rewrite.more;
  const cls = includes.map(classOfAnimations).find(Boolean);
  if (!cls) return [];
  everyMove ??= get('animations.json').then(r => r.json()).catch(() => { everyMove = undefined; return {}; });
  return (await everyMove)[cls] ?? [];
}
// The default bosses: { name, model, pack, whole }. whole has their files as FF2OT ships them, [path, size, of]. A file for something
// else than the model of the boss has in "of" what the config calls that
export const defaultBosses = () => rewrite.bosses;
// Those files are large, so only the download of a boss loads them
const whole = new Map();
export async function loadWhole({ pack }) {
  if (!whole.has(pack)) whole.set(pack, get(`${pack}_whole.zip`).then(r => r.arrayBuffer()).then(readZip).then(l => new Map(l.map(f => [f.path, f.data]))).catch(e => { whole.delete(pack); throw e; }));
  return whole.get(pack);
}
export const inTf2 = path => shelf.get(tidy(path));

async function picture(bytes) {
  const image = await createImageBitmap(new Blob([bytes], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const c = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height }), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(image, 0, 0);
  return { w: c.width, h: c.height, data: g.getImageData(0, 0, c.width, c.height).data };
}
async function open(name) {
  const stream = (await get(`${name}.bin`)).body.pipeThrough(new DecompressionStream('deflate'));
  const all = new Uint8Array(await new Response(stream).arrayBuffer()), end = all.indexOf(10);
  let p = end + 1;
  const found = [];
  for (const [path, size] of JSON.parse(new TextDecoder().decode(all.subarray(0, end)))) { found.push([path, all.slice(p, p + size)]); p += size; }
  for (const [path, bytes] of found) shelf.set(tidy(path), /\.vtf$/i.test(path) ? await picture(bytes) : bytes);
}

export const isLoaded = name => packs.get(name)?.done === true;
export function loadPack(name) {
  if (!packs.has(name)) {
    const p = open(name).then(() => { p.done = true; }, e => { packs.delete(name); throw e; });
    packs.set(name, p);
  }
  return packs.get(name);
}

// ---------- Which pack has what ----------

// models/player/soldier_animations.mdl -> soldier
export function classOfAnimations(path) {
  const name = /^models\/(?:workshop\/)?player\/(?:animations\/)?(\w+?)_animations\.mdl$/i.exec(tidy(path))?.[1];
  return CLASS_NAMES[name] ? name : undefined;
}
// The class that FF2 makes of the text in a config, as TF2Tools_GetClass does. Empty when players keep the class they have
const IDS = ['', 'scout', 'sniper', 'soldier', 'demoman', 'medic', 'heavy', 'pyro', 'spy', 'engineer'];
export const classOf = text => {
  if (text === undefined) return 'scout';
  const want = `${text}`.toLowerCase();
  return (IDS.includes(want) && want) || (want && !'custom'.includes(want) && IDS.find(c => c.includes(want))) || IDS[parseInt(text, 10)] || '';
};
export const classModel = name => `models/player/${name}.mdl`;
export const classOfModel = path => Object.keys(CLASS_NAMES).find(c => classModel(c) === tidy(path ?? ''));
const weaponPack = path => `weapons/${path.replace(/^.*\/|\.mdl$/g, '')}`;
// The packs a model from TF2 needs, or [] when it isn't here
export function packsOf(path) {
  const name = classOfModel(path), boss = rewrite.bosses.find(b => b.model === tidy(path ?? ''));
  if (boss) return [boss.pack, ...(index ? boss.borrowed : [])];
  if (!index) return [];
  if (name) return [`classes/${name}`, `animations/${name}`];
  const hands = /c_models\/c_(\w+)_arms\.mdl$|c_engineer_(gunslinger)\.mdl$/.exec(tidy(path ?? '')), pack = hands ? `hands/${hands[1] ?? hands[2]}` : weaponPack(tidy(path ?? ''));
  return /\/weapons\//.test(path ?? '') && index.sizes[pack] ? [pack] : [];
}
let weapons;
// [{ index, name, class, slot, model, kind }]. The kind says which animations go with it. It can differ per class
export const loadWeapons = () => (weapons ??= !index ? Promise.resolve([]) : get('weapons.json').then(r => r.json()).then(l => l.map(([index, name, cls, slot, model, kind]) => ({ index, name, class: cls, slot, model, kind })), () => { weapons = undefined; return []; }));

let lists;
// Particle effects, models and attributes to choose from: { particles: { group: [[name, title]] }, models, attributes: [[number, text, format, value]] }
export const loadLists = () => (lists ??= !index ? Promise.resolve({ particles: {}, models: {}, attributes: [] }) : get('lists.json').then(r => r.json()).catch(() => { lists = undefined; return { particles: {}, models: {}, attributes: [] }; }));

let firstPerson;
// How weapons look in first person, from tf2/first-person.json
export const loadFirstPerson = () => (firstPerson ??= get('first-person.json').then(r => r.json()).catch(e => { firstPerson = undefined; throw e; }));
export const handsModel = cls => `models/weapons/c_models/${cls === 'gunslinger' ? 'c_engineer_gunslinger' : `c_${cls}_arms`}.mdl`;

let soundList;
export const loadSounds = () => (soundList ??= !index ? Promise.resolve([]) : get('sounds.json').then(r => r.json()).then(groups => {
  sounds = new Map(groups.flatMap((g, n) => g.map(path => [path, n])));
  return [...sounds.keys()].sort();
}, () => { soundList = undefined; return []; }));
const barePath = path => tidy(path).replace(/^[#)*!@<>^~]+/, '').replace(/^sound\//, '');
const soundPath = path => soundNames[barePath(path)] ?? barePath(path); // TF2 also has names for sounds, such as Halloween.HeadlessBossBoo
const bossOfSound = path => rewrite.bosses.find(b => b.whole.some(([f]) => f === `sound/${soundPath(path)}`));
export const knowsSound = path => !!sounds?.has(soundPath(path)) || !!bossOfSound(path);
// A smaller copy of the sound, only for listening
export async function hearSound(path) {
  const p = soundPath(path);
  const boss = bossOfSound(p);
  await loadPack(boss ? `${boss.pack}_sounds` : `sounds/${sounds.get(p)}`);
  return shelf.get(`sound/${p}`);
}
// Files that players and servers already have, from TF2 or from Freak Fortress 2: Overtime. Until the list is there, nothing counts as missing
export const comesWithGame = path => !names || packsOf(path).length > 0 || knowsSound(path) || names.has(tidy(path)) || barePath(path) in soundNames;
