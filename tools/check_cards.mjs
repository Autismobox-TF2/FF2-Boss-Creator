#!/usr/bin/env node
// Checks the points of docs/cards.md that a script can see, for every card that people can add. Runs on every pull request.
// Usage: node tools/check_cards.mjs    With --list it prints every card with its settings, to read them all.
import { readFileSync } from 'node:fs';
import { MOST_SHOWN, parts, setParts, shownSettings, splitSettings } from '../js/parts.js';
import { check, eachBlock, emptyBoss, freshCard, newBlock, writeConfig } from '../js/boss.js';

const root = new URL('../', import.meta.url), json = n => JSON.parse(readFileSync(new URL(`data/${n}.json`, root), 'utf8')), looks = json('block-looks');
setParts(json('parts'), looks, json('setting-looks'), json('conditions'), json('releases'));

// Cards that start with a sound, because it is what the card is about
const SOUNDS = { 'rage_music/path': 'the song itself', 'rage_beacon/sound': 'everyone has to hear where the player is', 'special_projectile_blast/sound': 'the bang of the explosion', 'special_flight/sound': 'FF2 can\'t turn it off yet', 'special_flight/end sound': 'FF2 can\'t turn it off yet' };

const wrong = [], cards = parts.list.flatMap(p => [...(p.hidden ? [] : p.variants ?? [p]), ...p.presets]);
for (const p of cards) {
  const bad = text => wrong.push(`${p.name}${p.value ? `:${p.value}` : ''} (${p.short}): ${text}`), b = newBlock(p), all = shownSettings(p, b.values), [top, extra] = splitSettings(p, all);
  if (!p.main && all.length > MOST_SHOWN) bad(`has ${all.length} settings. Put the ones that matter in "main" of data/block-looks.json`);
  for (const n of p.main ?? []) if (!p.settings.some(s => s.name === n)) bad(`"main" has "${n}", which is not a setting of it`);
  if (/\{cooldown\}/.test(p.title) && !/, \{cooldown\} second cooldown/.test(p.title)) bad('the title has to call the cooldown a cooldown: ", {cooldown} second cooldown"');
  for (const s of p.settings) if (/\.(wav|mp3)$/i.test(b.values[s.name] ?? '') && !SOUNDS[`${p.name}/${s.name}`]) bad(`starts with a sound in "${s.name}". Let it start without one, with "n": "" in data/setting-looks.json`);
  if (process.argv.includes('--list')) {
    const line = s => `${s.label}${s.unit ? ` (${s.unit})` : ''} = ${b.values[s.name] ?? ''}`;
    console.log(`${p.short}\n  ${p.title}\n  ${p.popup}\n  ${[...top.map(line), ...(extra.length ? ['--- more settings'] : []), ...extra.map(line)].join('\n  ')}\n`);
  }
}
// Every "Solve" button has to take its warning away, without a change to the settings of the cards that were there
const valuesOf = boss => { const out = new Map(); eachBlock(boss, b => out.set(b.id, JSON.stringify(b.values ?? {}))); return out; };
let solved = 0;
function solveAll(where, boss) {
  for (let n = 0; n < 9; n++) {
    const c = check(boss, [], () => true).find(x => x.solve);
    if (!c) return;
    if (n > 7) wrong.push(`${where}: "Solve" goes on and on with "${c.text}"`);
    const before = valuesOf(boss), card = c.solve(), after = valuesOf(boss);
    solved++;
    if (!card?.id || !after.has(card.id)) wrong.push(`${where}: "Solve" of "${c.text}" gives no card to show`);
    if (check(boss, [], () => true).some(x => x.text === c.text)) wrong.push(`${where}: "Solve" doesn't solve "${c.text}"`);
    // Only a target card goes into a card that is there
    if (!/Put a target card in it/.test(c.text)) for (const [id, v] of before) if (after.get(id) !== v) wrong.push(`${where}: "Solve" of "${c.text}" changed ${v} into ${after.get(id)}`);
  }
}
const withCard = (trigger, make) => { const boss = emptyBoss(); boss.scripts.find(s => s.trigger === trigger).blocks.push(freshCard(boss, make())); return boss; };
for (const p of cards) {
  const boss = withCard(p.kind === 'passive' ? 'always' : '0', () => newBlock(p));
  solveAll(p.short, boss);
  // And with none of its target cards
  const bare = withCard(p.kind === 'passive' ? 'always' : '0', () => { const b = newBlock(p); for (const k of p.places.flatMap(x => x.owns)) delete b.values[k]; return b; });
  solveAll(`${p.short} without a target`, bare);
  writeConfig(boss);
}
// The uses of one button say nothing about another
{
  const boss = emptyBoss(), always = boss.scripts.find(s => s.trigger === 'always').blocks, rage = boss.scripts.find(s => s.trigger === '0').blocks, card = name => freshCard(boss, newBlock(parts.list.find(p => p.name === name)));
  always.push(card('special_button'));
  always.push(card('special_button'));
  rage.push(card('rage_button_uses'));
  const [one, two] = always, uses = rage[0], about = () => check(boss, [], () => true).filter(c => /uses/.test(c.text)).length;
  uses.values.ability = one.name;
  two.values.limited = 'true';
  if (one.name === two.name) wrong.push('two buttons have the same name');
  if (about() !== 2) wrong.push(`uses for a button without "limited", and a "limited" button without uses, should give two warnings, not ${about()}`);
  uses.values.ability = two.name;
  if (about() !== 0) wrong.push('uses for the right button still give a warning');
}
for (const key of Object.keys(looks.main)) { const [name, value] = key.split(':'), p = parts.list.find(x => x.name === name); if (!p || (value && !p.variants?.some(v => v.value === value))) wrong.push(`"main" has "${key}", which is not a card`); }
console.log(wrong.length ? `${wrong.join('\n')}\n\n${wrong.length} of ${cards.length} cards need another look, see docs/cards.md` : `All ${cards.length} cards are fine, and "Solve" worked ${solved} times`);
process.exit(wrong.length ? 1 : 0);
