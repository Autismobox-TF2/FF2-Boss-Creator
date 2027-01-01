#!/usr/bin/env node
// Checks the clips and pictures of the cards. tf2/cards/README.md says how to make one.
//
// It fails when:
// - a card has no clip or picture
// - a card changed after its clip was made or last looked at
// - a file is empty, or can't be shown by the site
//
// Usage: node tools/check_demos.mjs           checks everything
//        node tools/check_demos.mjs --live    the same, with the newest list of abilities from the engine's main
//        node tools/check_demos.mjs --seen rage_dice special_mobility:1
//          says that you watched these clips and that they show what the card does now
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { parts, setParts } from '../js/parts.js';
import { IMAGES, VIDEOS, cardName, fileName, partCard } from '../js/demos.js';
import { TRIGGERS } from '../js/boss.js';

const LIVE = 'https://raw.githubusercontent.com/Autismobox-TF2/Freak-Fortress-2-Overtime/main/docs/parts.json';
const root = new URL('../', import.meta.url), file = f => new URL(f, root), json = f => JSON.parse(readFileSync(file(f), 'utf8'));
const args = process.argv.slice(2), problems = [], notes = [];

// ---------- The cards ----------

const data = args.includes('--live') ? await fetch(LIVE).then(r => (r.ok ? r.json() : Promise.reject(new Error(`${LIVE}: ${r.status}`)))) : json('data/parts.json');
setParts(data, json('data/block-looks.json'), json('data/setting-looks.json'), json('data/conditions.json'));

// What an ability does, in a few letters. Another title, description or setting gives other letters
const settings = list => (list ?? []).map(s => [s.name, s.example, s.description, s.options?.map(o => [o.value, o.text]), settings(s.settings)]);
const mark = what => createHash('sha256').update(JSON.stringify(what)).digest('hex').slice(0, 10);
const raw = new Map(data.parts.map(p => [`${p.plugin}/${p.name}`, p]));
const cards = new Map([['sound', mark('Play a sound')], ['chain', mark('Run a chain')]]);
for (const t of ['0', '-1', '4', '5', '6', '7']) cards.set(`trigger:${t}`, mark(TRIGGERS[t]));
// An add-on shows the clip of the card that it is in
for (const t of Object.values(parts.targets ?? {})) if (t.category !== 'addon') cards.set(`target:${t.name}`, mark([t.title, t.about]));
for (const part of parts.list.filter(p => !p.hidden)) for (const p of part.variants ?? [part]) {
  const from = raw.get(part.id);
  if (cards.has(cardName(p))) problems.push(`Two cards are called ${cardName(p)}`);
  cards.set(cardName(p), mark([p.title, from?.kind, from?.description, settings(from?.settings)]));
}

// The pop-up shows a text under the name
for (const p of [...parts.list.filter(p => !p.hidden).flatMap(p => p.variants ?? [p]), ...Object.values(parts.targets ?? {})]) if (!p.popup) problems.push(`${p.short ?? p.title} has no text in its pop-up. Add one to "popup" in data/block-looks.json`);

// ---------- The files ----------

const folder = 'tf2/cards/', index = json(`${folder}index.json`), TYPES = [...IMAGES, ...VIDEOS], own = new Map();
for (const f of readdirSync(file(folder)).filter(f => !f.startsWith('.') && !['README.md', 'index.json'].includes(f))) {
  const [, name, type] = f.match(/^(.*)\.([^.]*)$/) ?? [, f, ''];
  if (!TYPES.includes(type)) problems.push(`${folder}${f} can't be shown by the site. It can be ${TYPES.join(', ')}`);
  else if (own.has(name)) problems.push(`${folder} has two files for ${name}`);
  else if (!statSync(file(folder + f)).size) problems.push(`${folder}${f} is empty`);
  else own.set(name, f);
}

if (args.includes('--seen')) {
  for (const card of args.slice(args.indexOf('--seen') + 1).filter(a => !a.startsWith('--'))) {
    if (!own.has(fileName(card))) problems.push(`${folder} has no file for ${card}`);
    else index[card] = `${cards.get(card) ?? 'new'} ${own.get(fileName(card))}`; // 'new': an ability that the engine doesn't have yet
  }
  for (const card of Object.keys(index)) if (!own.has(fileName(card))) delete index[card];
  writeFileSync(file(`${folder}index.json`), `${JSON.stringify(Object.fromEntries(Object.entries(index).sort(([a], [b]) => (a < b ? -1 : 1))), null, 2)}\n`);
}

for (const [card, now] of cards) {
  if (!(card in index)) problems.push(`${card} has no clip. Make ${folder}${fileName(card)}.webm, or use a picture, see ${folder}README.md`);
  else if (index[card].split(' ')[0] !== now) problems.push(`${card} changed since its clip was made. Watch it, change it if it's wrong, and run: node tools/check_demos.mjs --seen "${card}"`);
}
// Whatever is on the board needs one too, also an ability that has no card of its own
for (const part of parts.list) if (!(partCard(part) in index)) problems.push(`${part.name} shows no clip on the board. Give it one, or add it to INSTEAD in js/demos.js`);
// A card shows its own clip, never the one of another card
for (const part of parts.list) if (!part.hidden && partCard(part) !== cardName(part.variants?.[0] ?? part)) problems.push(`${part.name} is a card, but shows the clip of ${partCard(part)}. Take it out of INSTEAD in js/demos.js`);
// The clip of a new ability can come before the ability itself
const early = Object.keys(index).filter(card => !cards.has(card));
if (early.length) notes.push(`These have a clip, but aren't a card yet: ${early.join(', ')}`);
const listed = new Map(Object.entries(index).map(([card, text]) => [text.split(' ')[1], card]));
for (const f of own.values()) if (!listed.has(f)) problems.push(`${folder}${f} isn't in ${folder}index.json. Run: node tools/check_demos.mjs --seen with the name of its card`);
for (const [f, card] of listed) if (own.get(fileName(card)) !== f) problems.push(`${folder}${f} is missing`);

for (const n of notes) console.log(n);
for (const p of problems) console.log(process.env.GITHUB_ACTIONS ? `::error::${p}` : p);
if (problems.length) { console.log(`${problems.length} problems. ${folder}README.md says how to make a clip`); process.exit(1); }
console.log(`${cards.size} cards, ${Object.keys(index).length} clips and pictures`);
