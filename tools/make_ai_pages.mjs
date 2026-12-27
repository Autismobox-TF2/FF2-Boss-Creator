#!/usr/bin/env node
// Makes llms.txt and ai/: what an AI assistant needs to write a boss, as plain text, because most of them can't run scripts.
// Every file stays under about 10,000 characters, since some assistants cut off or summarize longer pages.
// Usage: node tools/make_ai_pages.mjs    Run it again after data/ or tf2/ changes.
import { readFileSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { parts, setParts, partById } from '../js/parts.js';

const root = new URL('../', import.meta.url), site = 'https://autismobox-tf2.github.io/FF2-Boss-Creator/', MOST = 9000;
const json = f => JSON.parse(readFileSync(new URL(f, root), 'utf8'));
const conditions = json('data/conditions.json');
setParts(json('data/parts.json'), json('data/block-looks.json'), json('data/setting-looks.json'), conditions);
rmSync(new URL('ai', root), { recursive: true, force: true });
mkdirSync(new URL('ai', root));
const write = (name, text) => { writeFileSync(new URL(name, root), `${text.trim()}\n`); return text.length; };

// Writes a list in as many files as it takes. Returns their addresses
function pages(name, title, items, join = '\n') {
  const out = [[]];
  let size = 0;
  for (const i of items) {
    if (size + i.length > MOST) { out.push([]); size = 0; }
    out.at(-1).push(i);
    size += i.length + join.length;
  }
  return out.map((list, n) => {
    const file = `ai/${name}${n ? `-${n + 1}` : ''}.txt`;
    write(file, `# ${title}${out.length > 1 ? `, part ${n + 1} of ${out.length}` : ''}\n\nPart of the guide at ${site}llms.txt\n\n${list.join(join)}`);
    return { url: site + file, list };
  });
}

// ---------- Abilities ----------

const usable = parts.list.filter(p => !p.hidden), one = t => String(t ?? '').replace(/\s+/g, ' ').trim();
const setting = s => {
  if (s.settings || s.type === 'section') return `- ${s.name} (section): ${one(s.description)}${(s.settings ?? []).map(x => `\n  ${setting(x).replace(/\n/g, '\n  ')}`).join('')}`;
  const v = s.start ?? s.example;
  const more = [s.options?.length && s.type !== 'suggest' && !/\d ?=/.test(s.description ?? '') && `${s.type === 'flags' ? 'Add up' : 'One of'}: ${s.options.map(o => `${o.value} ${o.text}`).join(', ')}`, s.blank && !/blank/.test(s.description ?? '') && `Empty means: ${s.blank}`, s.type === 'model' && 'A path that ends in .mdl'].filter(Boolean);
  return `- ${s.name} "${one(v)}": ${[one(s.description).replace(/\.$/, ''), ...more].join('. ')}`;
};
const raw = Object.fromEntries(json('data/parts.json').parts.map(p => [`${p.plugin}/${p.name}`, p]));
const detail = p => {
  const from = raw[p.id] ?? p, shown = Object.fromEntries(p.settings.map(s => [s.name, s]));
  return [`## ${p.name}`, `${one(from.description)}.`, `plugin_name "${p.plugin}". ${p.kind === 'passive' ? (from.settings.some(s => s.type === 'slot') ? 'Always on. Keep the slot below.' : 'Always on, no slot needed.') : 'Happens when its slot is activated.'}${p.single ? ' Works once per boss.' : ''}`,
    ...from.settings.map(s => setting({ ...s, ...(({ start, options, blank, type }) => ({ start, options, blank, type }))(shown[s.name] ?? s) })),
    ...(p.sounds ?? []).map(s => `- Sound: a section "${s.name}" of the boss, like sound_begin. Optional`)].join('\n');
};
const list = [];
for (const [cat, name] of Object.entries(parts.categories)) {
  const mine = usable.filter(p => (p.category === 'when' ? 'trigger' : p.category) === cat).sort((a, b) => a.name.localeCompare(b.name));
  if (!mine.length) continue;
  const texts = new Map(mine.map(p => [detail(p), p]));
  for (const { url, list: l } of pages(`abilities-${cat}`, `Abilities: ${name}`, [...texts.keys()], '\n\n')) list.push(`## ${name}\nAll settings: ${url}\n${l.map(t => { const p = texts.get(t); return `- ${p.name}: ${one(raw[p.id]?.description ?? p.description)}`; }).join('\n')}`);
}
const index = pages('abilities', 'All abilities', list, '\n\n');

// ---------- Weapons, conditions and sounds ----------

const weapons = pages('weapons', 'Weapons: item number, name, section name in the config, slot', json('tf2/weapons.json').map(([n, name, cls, slot]) => `${n} ${name}, ${cls}, ${slot}`));
const states = pages('conditions', 'Conditions of TF2, by number', Object.entries(conditions).map(([n, t]) => `${n} ${t}`));
const all = json('tf2/sounds.json').flat().sort(), classes = ['scout', 'soldier', 'pyro', 'demoman', 'heavy', 'engineer', 'medic', 'sniper', 'spy'];
const ofClass = Object.fromEntries(classes.map(c => [c, all.filter(s => new RegExp(`^vo/(\\w+/)*${c}_`).test(s))])), voiced = new Set(Object.values(ofClass).flat());
const sounds = [
  ...classes.map(c => [`sounds-${c}`, `voice of the ${c}`, ofClass[c]]),
  ['sounds-voices', 'other voices', all.filter(s => s.startsWith('vo/') && !voiced.has(s))],
  ['sounds-weapons', 'weapons', all.filter(s => s.startsWith('weapons/'))],
  ['sounds-other', 'everything else', all.filter(s => !/^(vo|weapons)\//.test(s))],
].flatMap(([file, title, l]) => pages(file, `Sounds of TF2, ${title}`, l).map(p => `- ${title}: ${p.url}`));

// ---------- The guide ----------

const example = readFileSync(new URL('tools/ai_example.cfg', root), 'utf8').trim();
const text = readFileSync(new URL('tools/ai_guide.md', root), 'utf8')
  .replaceAll('{site}', site).replace('{example}', () => example).replace('{sounds}', () => sounds.join('\n'))
  .replace('{abilities}', index.map(p => p.url).join(' and ')).replace('{weapons}', weapons.map(p => p.url).join(' and ')).replace('{conditions}', states.map(p => p.url).join(' and '));
if (/\{\w+\}/.test(text.replace(example, ''))) throw new Error('A name in the guide was not filled in');
console.log('llms.txt', write('llms.txt', text), 'characters');
