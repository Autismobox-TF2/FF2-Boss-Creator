// TF2's own animations, models and sounds, from the folder tf2/. A file is only fetched when the boss uses it.
// Without that folder, everything here says there is nothing, and the rest of the site works as usual.

const shelf = new Map(); // path as the game knows it -> bytes, or { w, h, data } for a picture
const packs = new Map(); // name -> promise
let index = null, sounds = null;
const tidy = path => path.toLowerCase().replace(/\\/g, '/').replace(/\/+/g, '/');
const get = path => fetch(`tf2/${path}`).then(r => { if (!r.ok) throw new Error('This file from TF2 did not load. Try again later'); return r; });

export const CLASS_NAMES = { scout: 'Scout', soldier: 'Soldier', pyro: 'Pyro', demo: 'Demoman', heavy: 'Heavy', engineer: 'Engineer', medic: 'Medic', sniper: 'Sniper', spy: 'Spy' };

// The list of what there is
export async function loadIndex() { index = await get('index.json').then(r => r.json()).catch(() => null); }
export const hasTf2 = () => !!index;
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
export const classModel = name => `models/player/${name}.mdl`;
export const classOfModel = path => Object.keys(CLASS_NAMES).find(c => classModel(c) === tidy(path ?? ''));
const weaponPack = path => `weapons/${path.replace(/^.*\/|\.mdl$/g, '')}`;
// The packs a model from TF2 needs, or [] when it isn't here
export function packsOf(path) {
  const name = classOfModel(path);
  if (!index) return [];
  if (name) return [`classes/${name}`, `animations/${name}`];
  const pack = weaponPack(tidy(path ?? ''));
  return /\/weapons\//.test(path ?? '') && index.sizes[pack] ? [pack] : [];
}
let weapons;
// [{ index, name, class, slot, model, kind }]. The kind says which animations go with it. It can differ per class
export const loadWeapons = () => (weapons ??= !index ? Promise.resolve([]) : get('weapons.json').then(r => r.json()).then(l => l.map(([index, name, cls, slot, model, kind]) => ({ index, name, class: cls, slot, model, kind })), () => { weapons = undefined; return []; }));

let soundList;
export const loadSounds = () => (soundList ??= !index ? Promise.resolve([]) : get('sounds.json').then(r => r.json()).then(groups => {
  sounds = new Map(groups.flatMap((g, n) => g.map(path => [path, n])));
  return [...sounds.keys()].sort();
}, () => { soundList = undefined; return []; }));
const soundPath = path => tidy(path).replace(/^[#)*!@<>^~]+/, '').replace(/^sound\//, '');
export const knowsSound = path => !!sounds?.has(soundPath(path));
// A smaller copy of the sound, only for listening
export async function hearSound(path) {
  const p = soundPath(path);
  await loadPack(`sounds/${sounds.get(p)}`);
  return shelf.get(`sound/${p}`);
}
// Files that players and servers already have
export const comesWithTf2 = path => packsOf(path).length > 0 || knowsSound(path);
