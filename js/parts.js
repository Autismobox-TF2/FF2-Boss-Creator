// Turns the engine's list of parts (data/parts.json) into blocks for the editor.
// parts.json is made by the engine repository. Do not edit it here.

export const parts = { list: [], categories: {} };
let looks;

const LIVE = 'https://raw.githubusercontent.com/Autismobox-TF2/Freak-Fortress-2-Rewrite/main/docs/parts.json';

export async function loadParts() {
  const json = url => fetch(url).then(r => (r.ok ? r.json() : Promise.reject(new Error(url))));
  looks = await json('data/block-looks.json');
  parts.categories = { ...looks.categories, other: 'Other' };
  let data;
  // The newest list comes from the engine repository. The copy in this site is the fallback
  try { data = await fetch(LIVE, { signal: AbortSignal.timeout(2500) }).then(r => (r.ok ? r.json() : Promise.reject())); } catch { /* use the copy */ }
  if (data?.format !== 1) data = await json('data/parts.json');
  setParts(data, looks);
}

export function setParts(data, look) {
  looks = look;
  parts.categories = { ...looks.categories, other: 'Other' };
  parts.list = data.parts.map(prepare);
}

// "low" and "high" (also "cast_low" and so on) are one connection to other blocks. This returns its prefixes.
export const mouthKeys = settings =>
  settings.filter(s => s.type === 'slot to activate' && /(^|_)low$/.test(s.name)).map(s => s.name.slice(0, -3));

function prepare(p) {
  const [category, title] = looks.parts[p.name] ?? ['other', p.name.replace(/^(rage|special)_/, '').replace(/_/g, ' ').replace(/^./, c => c.toUpperCase())];
  const part = { ...p, id: `${p.plugin}/${p.name}`, category, title, mouths: mouthKeys(p.settings), pickOne: Boolean(p.pick), hidden: looks.hidden.includes(`${p.plugin}/${p.name}`) };
  // A section holding numbered sections with connections of their own is a list, such as spells
  for (const s of p.settings) {
    const item = s.type === 'section' && s.settings?.find(x => x.name === '0' && x.type === 'section');
    if (item && mouthKeys(item.settings ?? []).length) part.items = { key: s.name, settings: item.settings, mouths: mouthKeys(item.settings) };
  }
  return part;
}

export const mouthLabel = (part, key) => looks.mouths[`${part.name}:${key}`] ?? (key ? key.replace(/_/g, ' ').trim() : 'then');

// Abilities can carry a suffix, such as rage_stun_2, so the longest name that fits wins
export function findPart(name, plugin) {
  name = name.toLowerCase();
  return parts.list
    .filter(p => (!plugin || p.plugin === plugin) && name.startsWith(p.name.toLowerCase()))
    .sort((a, b) => b.name.length - a.name.length)[0];
}
export const partById = id => parts.list.find(p => p.id === id);
