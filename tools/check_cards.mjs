#!/usr/bin/env node
// Checks the points of docs/cards.md that a script can see, for every card that people can add. Runs on every pull request.
// Usage: node tools/check_cards.mjs    With --list it prints every card with its settings, to read them all.
//        node tools/check_cards.mjs --seen rage_dice special_mobility:1
//          says that you looked at what a new card of these starts with. Without names, it is about all of them
import { readFileSync, writeFileSync } from 'node:fs';
import { apply, cardsIn, offered, putCard, settingsIn, takeCard } from '../js/targets.js';
import { MOST_SHOWN, partOf, parts, setParts, shownSettings, splitSettings } from '../js/parts.js';
import { check, eachBlock, emptyBoss, freshCard, newBlock, writeConfig } from '../js/boss.js';

const root = new URL('../', import.meta.url), json = n => JSON.parse(readFileSync(new URL(`data/${n}.json`, root), 'utf8')), looks = json('block-looks');
setParts(json('parts'), looks, json('setting-looks'), json('conditions'), json('releases'));

// Cards that start with a sound, because it is what the card is about
const SOUNDS = { 'rage_music/path': 'the song itself', 'rage_beacon/sound': 'everyone has to hear where the player is', 'special_projectile_blast/sound': 'the bang of the explosion' };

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
// Every card has a description of its own in its pop-up, which says more than its title. See "Description" in docs/cards.md
const SMALL = new Set('a an the of to in on and or for with by from is are be can that this it its their them they while when boss enemy player everyone'.split(' '));
const words = t => (t.toLowerCase().replace(/['’]s\b|\{[^}]*\}/g, '').match(/\p{L}+/gu) ?? []).filter(w => !SMALL.has(w)).map(w => w.replace(/(ing|es|s|ed|e)$/, '')).filter(w => !SMALL.has(w));
const describe = (card, titles, text, where = '"popup"') => {
  const known = new Set(titles.flatMap(words)), add = `Add one for "${card}" to ${where} of data/block-looks.json`;
  if (!text?.trim()) wrong.push(`${card} (${titles[0]}): has no description. ${add}`);
  else if (words(text).every(w => known.has(w))) wrong.push(`${card} (${titles[0]}): its description "${text}" only repeats the title. Say what happens in the game. ${add}`);
};
for (const p of cards) {
  const card = p.preset ? p.name : `${p.name}${p.value ? `:${p.value}` : ''}`;
  describe(p.preset ? `${p.name}:${p.short}` : card, [p.short, p.title], p.popup, p.preset ? `"presets"` : '"popup"');
  if (p.value && !looks.popup[card] && !looks.about_card[card]) wrong.push(`${card} (${p.short}): has the description of "${p.name}", which is about all of its cards. Add one for "${card}" to "popup" of data/block-looks.json`);
}
for (const t of Object.values(parts.targets)) describe(t.category === 'aim' ? `target:${t.name}` : t.name, [t.title], t.popup, { aim: '"popup"', addon: '"addons"', mana: '"rules"' }[t.category]);
// A card does one thing, see "One thing" in docs/cards.md. tools/atomic.json has every setting that only says how much, how long, how far or what
// kind. Any other setting is a second effect or a condition, so it has to be an add-on. A new setting is in neither, and has to be looked at
const atomic = JSON.parse(readFileSync(new URL('tools/atomic.json', root), 'utf8')), TWO = / and | or |, /;
for (const p of cards) {
  const own = p.places.find(x => x.kind === 'addons'), bad = text => wrong.push(`${p.name}${p.value ? `:${p.value}` : ''} (${p.short}): ${text}`), b = newBlock(p), on = own ? cardsIn(own, b.values) : [];
  const title = p.title.replace(/, \{cooldown\} second cooldown|,? (?:up to|within|for|during the next|after|every) \{[^}]+\}( seconds| units)?( away)?/g, '');
  if (TWO.test(title) && !atomic.titles[title]) bad(`the title names more than one thing: "${title}". Split the card, or say in "titles" of tools/atomic.json why it is one thing`);
  const tunes = new Set((atomic.settings[p.name] ?? '').split(', ')), apart = new Set([...p.links.flatMap(l => [l.low, l.high]), ...p.places.flatMap(x => x.owns), p.items?.key]);
  for (const s of p.settings) if (!s.hidden && !s.old && !s.off && !apart.has(s.name) && !tunes.has(s.name)) bad(`"${s.name}" is new. If it does something else than the card, or says when the card works, make it an add-on under "extras" in data/block-looks.json. If it only says how much, how long or what kind, add it to tools/atomic.json`);
  const got = partOf(b);
  if (got.title !== p.title && !(p.preset && !p.is)) bad(`a new card is "${got.short}" instead`);
  if (on.join() !== (own?.filled ?? []).join()) bad(`a new card starts with ${on.join(', ') || 'no add-on'}`);
  if (own?.filled?.length > 1) bad('a new card does more than one thing');
  // An add-on changes its own settings and nothing else, and takes them back when it goes
  for (const n of own ? offered(own) : []) {
    const was = { ...b.values }, now = { ...was }, mine = [...settingsIn(own, n), own.texts[n]?.[0]];
    if (on.includes(n)) continue;
    apply(now, putCard(own, now, n));
    if (cardsIn(own, now).join() !== own.names.filter(x => x === n || on.includes(x)).join()) bad(`adding "${n}" gives ${cardsIn(own, now).join(', ') || 'nothing'}`);
    for (const k of new Set([...Object.keys(was), ...Object.keys(now)])) if (!mine.includes(k) && was[k] !== now[k]) bad(`"${n}" also changes "${k}"`);
    apply(now, takeCard(own, now, n));
    if (cardsIn(own, now).join() !== on.join() || now[mine[0]] !== was[mine[0]] || now[own.texts[n]?.[0]] !== was[own.texts[n]?.[0]]) bad(`"${n}" stays after it is taken out`);
  }
}
for (const [name, text] of Object.entries(atomic.settings)) { const p = parts.list.find(x => x.name === name); for (const n of text.split(', ')) if (!p?.settings.some(s => s.name === n)) wrong.push(`tools/atomic.json has "${n}" of ${name}, which doesn't exist`); }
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
    // Only a target card or an add-on goes into a card that is there
    if (!/Put a target card in it|does nothing without/.test(c.text)) for (const [id, v] of before) if (after.get(id) !== v) wrong.push(`${where}: "Solve" of "${c.text}" changed ${v} into ${after.get(id)}`);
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
// What a new card starts with comes from the example in the engine's list, which isn't always a good start: it once gave every new boss a third
// person view. tools/starts.json has the values that someone looked at, so a new card or another example in the engine needs a look
{
  const at = process.argv.indexOf('--seen'), names = process.argv.slice(at + 1), file = new URL('tools/starts.json', root), starts = JSON.parse(readFileSync(file, 'utf8')), now = {};
  for (const p of cards) { const b = newBlock(p); now[`${p.name}${p.preset ? `:${p.short}` : p.value ? `:${p.value}` : ''}`] = { ...b.values, ...Object.fromEntries(Object.entries(b.items?.[0]?.values ?? {}).map(([k, v]) => [`1.${k}`, v])) }; }
  if (at >= 0) {
    for (const n of names) if (!now[n]) wrong.push(`There is no card "${n}"`);
    for (const card of names.length ? names : Object.keys(now)) if (now[card]) starts[card] = now[card];
    for (const card of Object.keys(starts)) if (!now[card]) delete starts[card];
    writeFileSync(file, `{\n${Object.keys(starts).sort().map(k => `  ${JSON.stringify(k)}: ${JSON.stringify(starts[k])}`).join(',\n')}\n}\n`);
  }
  for (const [card, values] of Object.entries(now)) {
    const was = starts[card], say = v => (v == null ? 'nothing' : `"${v}"`);
    const other = [...new Set([...Object.keys(was ?? {}), ...Object.keys(values)])].filter(k => was?.[k] !== values[k]).map(k => (was ? `"${k}" ${say(was[k])} became ${say(values[k])}` : `"${k}" ${say(values[k])}`));
    if (!was || other.length) wrong.push(`${card}: ${was ? 'a new card starts with something else' : 'is new, and starts with'}: ${other.join(', ') || 'no values'}. See in the engine's code if that is a good start. If not, give another one in data/setting-looks.json. Then run: node tools/check_cards.mjs --seen "${card}"`);
  }
  for (const card of Object.keys(starts)) if (!now[card]) wrong.push(`tools/starts.json has "${card}", which is not a card. Run: node tools/check_cards.mjs --seen with the name of the card that took its place`);
}
console.log(wrong.length ? `${wrong.join('\n')}\n\n${wrong.length} of ${cards.length} cards need another look, see docs/cards.md` : `All ${cards.length} cards are fine, and "Solve" worked ${solved} times`);
process.exit(wrong.length ? 1 : 0);
