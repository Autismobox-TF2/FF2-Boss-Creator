// Turns the engine's list of parts (data/parts.json) into blocks for the editor.
// parts.json is made by the engine repository. Do not edit it here.

import { iconOf } from './dom.js';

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
  Object.assign(iconOf, looks.icons);
}

// Settings that hold ability slots are connections to other blocks. This finds them:
// { key, low, high } names the settings. "low" and "high" are one connection, and "hit_low" and "hit_high" another.
// type "range" runs every slot from low to high, "one" is a single slot, "row" has one slot for each option,
// side by side, and "list" is a text such as "10 ; 11 ; 12".
// special comes from "links" in block-looks.json, for parts where the names alone don't tell.
export function linksOf(settings, special = {}) {
  const has = name => settings.some(s => s.name === name), out = [];
  for (const s of settings) {
    const own = special[s.name], prefix = /(^|[ _])low$/.test(s.name) && s.name.slice(0, -3);
    if (own) out.push({ key: s.name === 'low' ? '' : s.name, low: s.name, ...own });
    else if (prefix !== false && (s.type === 'slot to activate' || /slot/i.test(s.description ?? ''))) {
      const high = has(prefix + 'high') ? prefix + 'high' : undefined;
      // An example of -1 means that it is not used, and not the slot for losing a life
      out.push({ key: prefix, low: s.name, high, type: high ? 'range' : 'one', off: s.example === '-1' });
    }
  }
  return out;
}
export const linked = links => new Set(links.flatMap(l => [l.low, l.high]).filter(Boolean));

function prepare(p) {
  const [category, title, icon] = looks.parts[p.name] ?? [looks.plugins[p.plugin] ?? 'other', p.name.replace(/^(rage|special)_/, '').replace(/_/g, ' ').replace(/^./, c => c.toUpperCase())];
  const part = { ...p, id: `${p.plugin}/${p.name}`, category, title, icon: icon ?? category, links: linksOf(p.settings, p.pick ? { low: { type: 'row', high: 'high' } } : looks.links[p.name]), hidden: looks.hidden.includes(`${p.plugin}/${p.name}`) };
  // A section holding numbered sections with connections of their own is a list, such as spells
  for (const s of p.settings) {
    const item = s.type === 'section' && s.settings?.find(x => x.name === '0' && x.type === 'section');
    const links = item && linksOf(item.settings ?? []);
    if (links?.length) part.items = { key: s.name, settings: item.settings, links };
  }
  return part;
}

export const mouthLabel = (part, key) => looks.mouths[`${part.name}:${key}`] ?? looks.mouths[key] ?? (key.replace(/_/g, ' ').trim() || 'then');

// Abilities that were in these plugins are now in plugins named after what they do
const OLD = /^ff2r_(basic|extra|spell|special|epic|gray|danmaku)_abilities$/;

// Abilities can carry a suffix, such as rage_stun_2, so the longest name that fits wins
export function findPart(name, plugin) {
  name = name.toLowerCase();
  const fits = parts.list
    .filter(p => name.startsWith(p.name.toLowerCase()))
    .sort((a, b) => b.name.length - a.name.length);
  return fits.find(p => !plugin || p.plugin === plugin) ?? (OLD.test(plugin) ? fits.find(p => !p.hidden) : undefined);
}
export function partById(id) {
  const [plugin, name] = (id ?? '').split('/');
  return parts.list.find(p => p.id === id) ?? (OLD.test(plugin) ? parts.list.find(p => p.name === name) : undefined);
}
