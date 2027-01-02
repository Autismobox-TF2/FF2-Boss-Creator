#!/usr/bin/env node
// Makes llms.txt and ai/: what an AI assistant needs to write a boss, as plain text, because most of them can't run scripts.
// Every file stays under about 10,000 characters, since some assistants cut off or summarize longer pages.
// Usage: node tools/make_ai_pages.mjs            Run it again after data/ or tf2/ changes.
//        node tools/make_ai_pages.mjs --check    Writes nothing, and fails when a page is older than that. tools/check_data.mjs does this
import { readFileSync, readdirSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { parts, setParts, partById } from '../js/parts.js';

const root = new URL('../', import.meta.url), site = 'https://bosscreator.autismobox.com/', MOST = 9000;
const json = f => JSON.parse(readFileSync(new URL(f, root), 'utf8'));
const conditions = json('data/conditions.json');
setParts(json('data/parts.json'), json('data/block-looks.json'), json('data/setting-looks.json'), conditions);
const made = new Map(), write = (name, text) => { made.set(name, `${text.trim()}\n`); return text.length; };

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
    ...from.settings.filter(s => !s.old && !shown[s.name]?.rare).map(s => setting({ ...s, ...(({ start, options, blank, type }) => ({ start, options, blank, type }))(shown[s.name] ?? s) })),
    // These are on when they are left out
    ...from.settings.filter(s => shown[s.name]?.off).map(s => `- ${s.name} "${shown[s.name].off}": Always write this line. It turns off something old that another ability does now`),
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
// a01.mp3, a02.mp3 and a03.mp3 become one line, "a01 to a03.mp3". Robot voices and competitive lines are left out, the site has those
function short(list) {
  const out = [];
  let last = null;
  for (const s of list) {
    const m = /^(.*?)(\d+)(\.\w+)$/.exec(s);
    if (m && last && m[1] === last.name && m[3] === last.end && +m[2] === last.to + 1 && m[2].length === last.wide) { last.to++; last.text = m[2]; continue; }
    out.push(last = m ? { name: m[1], from: m[2], to: +m[2], text: m[2], wide: m[2].length, end: m[3] } : s);
    if (!m) last = null;
  }
  return out.map(x => (typeof x === 'string' ? x : x.from === x.text ? `${x.name}${x.from}${x.end}` : `${x.name}${x.from} to ${x.text}${x.end}`));
}
const all = json('tf2/sounds.json').flat().filter(s => !/^vo\/(mvm|compmode)\/|mvm_loot|item_unicorn/.test(s)).sort(), classes = ['scout', 'soldier', 'pyro', 'demoman', 'heavy', 'engineer', 'medic', 'sniper', 'spy'];
const ofClass = Object.fromEntries(classes.map(c => [c, all.filter(s => new RegExp(`^vo/(\\w+/)*${c}_`).test(s))])), voiced = new Set(Object.values(ofClass).flat());
const soundPages = [
  ...classes.map(c => [`sounds-${c}`, `voice of the ${c}`, ofClass[c]]),
  ['sounds-voices', 'other voices', all.filter(s => s.startsWith('vo/') && !voiced.has(s))],
  ['sounds-weapons', 'weapons', all.filter(s => s.startsWith('weapons/'))],
  ['sounds-other', 'everything else', all.filter(s => !/^(vo|weapons)\//.test(s))],
].flatMap(([file, title, l]) => pages(file, `Sounds of TF2, ${title}`, short(l)).map((p, n, a) => `- ${title}${a.length > 1 ? `, ${p.list[0].split(' to ')[0]} and on` : ''}: ${p.url}`));
const sounds = pages('sounds', 'Lists of the sounds of TF2', soundPages).map(p => p.url);

// ---------- The guide ----------

const example = readFileSync(new URL('tools/ai_example.cfg', root), 'utf8').trim();
const text = readFileSync(new URL('tools/ai_guide.md', root), 'utf8')
  .replaceAll('{site}', site).replace('{example}', () => example).replace('{sounds}', () => sounds.join(' and '))
  .replace('{abilities}', index.map(p => p.url).join(' and ')).replace('{weapons}', weapons.map(p => p.url).join(' and ')).replace('{conditions}', states.map(p => p.url).join(' and '));
if (/\{\w+\}/.test(text.replace(example, ''))) throw new Error('A name in the guide was not filled in');
const size = write('llms.txt', text);
if (!process.argv.includes('--check')) console.log('llms.txt', size, 'characters');

// ---------- Writing them, or only looking ----------

if (process.argv.includes('--check')) {
  const there = ['llms.txt', ...readdirSync(new URL('ai', root)).map(f => `ai/${f}`)], now = name => { try { return readFileSync(new URL(name, root), 'utf8'); } catch { return null; } };
  const old = [...new Set([...there, ...made.keys()])].filter(name => now(name) !== (made.get(name) ?? null));
  if (old.length) { console.error(`These pages for AI assistants are older than the data: ${old.join(', ')}. Run: node tools/make_ai_pages.mjs`); process.exitCode = 1; }
} else {
  rmSync(new URL('ai', root), { recursive: true, force: true });
  mkdirSync(new URL('ai', root));
  for (const [name, text] of made) writeFileSync(new URL(name, root), text);
}
