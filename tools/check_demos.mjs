#!/usr/bin/env node
// Checks the small animations of the cards. demos/README.md says how to make one.
//
// It fails when:
// - a card has no animation, and isn't in demos/missing.txt
// - a card was added to that list, with --base
// - a card changed after its animation was made or last looked at
// - an animation made with AI doesn't draw, stands still, is too short or long, has text, glow or gradients, or has a seam in its loop
//
// Animations made by humans, in demos/human/, can look like anything. It only checks that the site can show the file
//
// Usage: node tools/check_demos.mjs           checks everything
//        node tools/check_demos.mjs --live    the same, with the newest list of abilities from the engine's main
//        node tools/check_demos.mjs --base origin/main    also compares demos/missing.txt with that branch
//        node tools/check_demos.mjs --seen rage_dice special_mobility:1
//          says that you watched these animations and that they show what the card does now
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { parts, setParts } from '../js/parts.js';
import { IMAGES, VIDEOS, cardName, demoFile, fileName, partCard } from '../js/demos.js';
import { TRIGGERS } from '../js/boss.js';
import { drawDemo } from '../demos/kit.js';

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
// An add-on shows the animation of the card that it is in
for (const t of Object.values(parts.targets ?? {})) if (t.category !== 'addon') cards.set(`target:${t.name}`, mark([t.title, t.about]));
for (const part of parts.list.filter(p => !p.hidden)) for (const p of part.variants ?? [part]) {
  const from = raw.get(part.id);
  if (cards.has(cardName(p))) problems.push(`Two cards are called ${cardName(p)}`);
  cards.set(cardName(p), mark([p.title, from?.kind, from?.description, settings(from?.settings)]));
}

// The pop-up shows a text under the name
for (const p of [...parts.list.filter(p => !p.hidden).flatMap(p => p.variants ?? [p]), ...Object.values(parts.targets ?? {})]) if (!p.popup) problems.push(`${p.short ?? p.title} has no text in its pop-up. Add one to "popup" in data/block-looks.json`);

// ---------- The lists ----------

const index = json('demos/index.json');
// The files that humans made, which take the place of the ones made with AI
const TYPES = [...IMAGES, ...VIDEOS, 'js'], human = new Map();
for (const f of existsSync(file('demos/human')) ? readdirSync(file('demos/human')).filter(f => !f.startsWith('.')) : []) {
  const [, name, type] = f.match(/^(.*)\.([^.]*)$/) ?? [, f, ''];
  if (!TYPES.includes(type)) problems.push(`demos/human/${f} can't be shown by the site. It can be ${TYPES.join(', ')}`);
  else if (human.has(name)) problems.push(`demos/human has two files for ${name}`);
  else if (!statSync(file(`demos/human/${f}`)).size) problems.push(`demos/human/${f} is empty`);
  else human.set(name, f);
}
const letters = card => index[card].split(' ')[0], madeBy = card => index[card].split(' ')[1];
const names = text => text.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
const missing = existsSync(file('demos/missing.txt')) ? names(readFileSync(file('demos/missing.txt'), 'utf8')) : [];
if (args.includes('--base')) {
  const base = args[args.indexOf('--base') + 1], git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' });
  // The first version of the list has nothing to compare with
  if (git('ls-tree', '--name-only', base, 'demos/missing.txt').trim()) {
    const before = names(git('show', `${base}:demos/missing.txt`));
    for (const card of missing) if (!before.includes(card)) problems.push(`${card} was added to demos/missing.txt. Make its animation instead`);
  } else if (git('ls-tree', '--name-only', base, 'demos/index.json').trim() && missing.length) problems.push('demos/missing.txt is back. Make the animations instead');
}

if (args.includes('--seen')) {
  for (const card of args.slice(args.indexOf('--seen') + 1).filter(a => !a.startsWith('--'))) {
    const own = human.get(fileName(card));
    if (!own && !existsSync(file(demoFile(card)))) problems.push(`There is no ${demoFile(card)}`);
    else index[card] = (cards.get(card) ?? 'new') + (own ? ` ${own}` : ''); // an ability that the engine doesn't have yet
  }
  writeFileSync(file('demos/index.json'), `${JSON.stringify(Object.fromEntries(Object.entries(index).sort(([a], [b]) => (a < b ? -1 : 1))), null, 2)}\n`);
}

for (const [card, now] of cards) {
  if (!(card in index)) { if (!missing.includes(card)) problems.push(`${card} has no animation. Make ${demoFile(card)}, see demos/README.md`); } else if (missing.includes(card)) problems.push(`${card} has an animation now. Take it out of demos/missing.txt`);
  else if (letters(card) !== now) problems.push(`${card} changed since its animation was made. Watch it, change it if it's wrong, and run: node tools/check_demos.mjs --seen ${card}`);
}
// Whatever is on the board needs one too, also an ability that has no card of its own
for (const part of parts.list) if (!(partCard(part) in index) && !missing.includes(partCard(part))) problems.push(`${part.name} shows no animation on the board. Give it one, or add it to INSTEAD in js/demos.js`);
for (const card of missing) if (!cards.has(card)) problems.push(`demos/missing.txt has ${card}, but there is no such card`);
// The animation of a new ability can come before the ability itself
const early = Object.keys(index).filter(card => !cards.has(card));
if (early.length) notes.push(`These have an animation, but aren't a card yet: ${early.join(', ')}`);
const files = new Set(Object.keys(index).filter(c => !madeBy(c)).map(demoFile)), listed = new Set(Object.keys(index).map(madeBy).filter(Boolean));
for (const f of human.values()) if (!listed.has(f)) problems.push(`demos/human/${f} isn't in demos/index.json. Run: node tools/check_demos.mjs --seen with the name of its card`);
for (const f of readdirSync(file('demos/cards'))) if (!files.has(`demos/cards/${f}`)) problems.push(listed.has(human.get(f.replace(/\.js$/, ''))) ? `demos/cards/${f} was replaced by demos/human/${human.get(f.replace(/\.js$/, ''))}. Delete the old one` : `demos/cards/${f} isn't in demos/index.json. Run: node tools/check_demos.mjs --seen with the name of its card`);

// ---------- The animations ----------

const BANNED = ['fillText', 'strokeText', 'createLinearGradient', 'createRadialGradient', 'createConicGradient', 'shadowBlur', 'filter'];
// Stands in for a canvas and remembers what is drawn
function recorder() {
  const log = [], state = {};
  return { log, c: new Proxy(state, {
    get: (_, k) => {
      if (BANNED.includes(k)) throw new Error(`uses ${k}`);
      return k in state ? state[k] : (...a) => {
        if (a.some(v => typeof v === 'number' && !Number.isFinite(v))) throw new Error(`gives ${k} something that isn't a number`);
        log.push(`${k} ${a.map(v => (typeof v === 'number' ? v.toFixed(2) : v))}`);
      };
    },
    set: (_, k, v) => { if (BANNED.includes(k)) throw new Error(`uses ${k}`); state[k] = v; log.push(`${k}=${typeof v === 'number' ? v.toFixed(2) : v}`); return true; },
  }) };
}
const frame = (demo, t) => { const r = recorder(); r.c.globalAlpha = 1; drawDemo(r.c, demo, t); return r.log.join('\n'); };

for (const card of Object.keys(index)) {
  // No rules about how these look
  if (madeBy(card)) { if (human.get(fileName(card)) !== madeBy(card)) problems.push(`demos/human/${madeBy(card)} is missing`); continue; }
  const say = text => problems.push(`${demoFile(card)} ${text}`);
  if (!existsSync(file(demoFile(card)))) { say('is missing'); continue; }
  try {
    const { default: demo } = await import(file(demoFile(card)));
    if (!(demo.seconds >= 3 && demo.seconds <= 9)) say(`takes ${demo.seconds} seconds. It should be 3 to 9`);
    if (!(demo.still >= 0 && demo.still < demo.seconds)) say('needs "still", the moment that shows best what the card does');
    const seen = new Set();
    for (let t = 0; t < demo.seconds; t += 0.05) seen.add(frame(demo, t));
    if (seen.size < 20) say('hardly moves');
    if (demo.loop && frame(demo, 0) !== frame(demo, demo.seconds - 1e-7)) say('has a seam: its last moment should be the same as its first');
  } catch (e) { say(e.message); }
}

for (const n of notes) console.log(n);
for (const p of problems) console.log(process.env.GITHUB_ACTIONS ? `::error::${p}` : p);
if (problems.length) { console.log(`${problems.length} problems. demos/README.md says how to make an animation`); process.exit(1); }
console.log(`${cards.size} cards, ${Object.keys(index).length} animations, ${missing.length} still to make`);
