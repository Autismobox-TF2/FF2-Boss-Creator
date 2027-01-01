#!/usr/bin/env node
// Checks the points of docs/cards.md that a script can see, for every card that people can add. Runs on every pull request.
// Usage: node tools/check_cards.mjs    With --list it prints every card with its settings, to read them all.
import { readFileSync } from 'node:fs';
import { MOST_SHOWN, parts, setParts, shownSettings, splitSettings } from '../js/parts.js';
import { newBlock } from '../js/boss.js';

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
for (const key of Object.keys(looks.main)) { const [name, value] = key.split(':'), p = parts.list.find(x => x.name === name); if (!p || (value && !p.variants?.some(v => v.value === value))) wrong.push(`"main" has "${key}", which is not a card`); }
console.log(wrong.length ? `${wrong.join('\n')}\n\n${wrong.length} of ${cards.length} cards need another look, see docs/cards.md` : `All ${cards.length} cards are fine`);
process.exit(wrong.length ? 1 : 0);
