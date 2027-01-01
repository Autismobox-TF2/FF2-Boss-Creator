#!/usr/bin/env node
// Checks that the sounds of a boss are written so that FF2 plays them, and that they stay with their card when a config is
// exported and opened again. Runs on GitHub for every pull request
//
// Usage: node tools/check_sounds.mjs
import { readFileSync } from 'node:fs';
import { findPart, setParts } from '../js/parts.js';
import { check, eachBlock, emptyBoss, newBlock, readConfig, writeConfig } from '../js/boss.js';
import { get, parseKV } from '../js/keyvalues.js';
import { newSound, setMusic, setValue } from '../js/sounds.js';

const json = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
setParts(json('parts'), json('block-looks'), json('setting-looks'), json('conditions'), json('releases'));
let wrong = 0;
const same = (what, now, want) => { if (JSON.stringify(now) === JSON.stringify(want)) return; wrong++; console.log(`${what}: ${JSON.stringify(now)} instead of ${JSON.stringify(want)}`); };

const card = (...paths) => ({ ...newBlock(findPart('rage_target_sound')), sounds: paths.map(p => newSound('sound_target', p)) });
const bossWith = (...blocks) => { const boss = emptyBoss(); boss.scripts[0].blocks.push(...blocks); return boss; };
const section = (text, name) => parseKV(text).find(n => n.c).c.find(n => n.k === name)?.c ?? [];
// What each card plays in the game: the sounds with the slot of the card
const plays = text => parseKV(text).find(n => n.c).c.filter(n => /^rage_target_sound/.test(n.k)).map(n => { const list = section(text, 'sound_target'), slot = get(n.c, 'slot'); return list.flatMap(s => (/^(vo|slot)\d+$/.test(s.k) ? [] : s.c ? (get(s.c, 'key') === slot ? [s.k] : []) : /^\d+$/.test(s.k) ? ((get(list, `vo${s.k}`) ?? get(list, `slot${s.k}`)) === slot ? [s.v] : []) : s.v === slot ? [s.k] : [])).sort(); });
const kept = boss => { const out = []; eachBlock(boss, b => { if (/^rage_target_sound/.test(b.name)) out.push((b.sounds ?? []).map(s => s.path)); }); return out; };

for (const [what, lists] of Object.entries({ 'two cards with other sounds': [['a.wav'], ['b.wav', 'c.wav']], 'two cards with the same sound': [['a.wav'], ['a.wav']], 'one sound in common': [['a.wav'], ['a.wav', 'b.wav']], 'a card without sounds': [['a.wav'], []] })) {
  const text = writeConfig(bossWith(...lists.map(l => card(...l)))), again = readConfig(text);
  same(`${what}, in the game`, plays(text), lists);
  same(`${what}, opened again`, kept(again), lists);
  same(`${what}, exported twice`, writeConfig(again), text);
}
const loud = () => ({ ...card('a.wav'), sounds: [{ event: 'sound_target', path: 'a.wav', nodes: [{ k: 'volume', v: '2.0' }] }] });
same('the same sound with a volume in two slots', plays(writeConfig(bossWith(loud(), card('b.wav'), { ...loud(), sounds: [...loud().sounds, newSound('sound_target', 'c.wav')] }))), [['a.wav'], ['b.wav'], ['a.wav', 'c.wav']]);

// Two abilities of a config in one slot share its sounds, and none of them is without
const ability = name => `"${name}" { "slot" "0" "target" "true" "plugin_name" "ff2r_effect_abilities" }`;
const shared = readConfig(`"character" { "fversion" "2" ${ability('rage_target_sound_a')} ${ability('rage_target_sound_b')} "sound_target" { "a.wav" "0" "b.wav" "0" } }`);
same('two abilities in one slot', kept(shared), [['a.wav', 'b.wav'], ['a.wav', 'b.wav']]);
same('its warnings', check(shared, [], () => true).map(w => w.text).filter(t => /has no sound/.test(t)), []);
same('its export', plays(writeConfig(shared)), [['a.wav', 'b.wav'], ['a.wav', 'b.wav']]);

// Two slots that one ability starts become one list of cards
const apart = `"character" { "fversion" "2" "rage_delay" { "slot" "0" "low" "66" "high" "67" "plugin_name" "ff2r_trigger_abilities" } ${ability('rage_target_sound_a').replace('"0"', '"66"')} ${ability('rage_target_sound_b').replace('"0"', '"67"')} "sound_target" { "a.wav" "66" "b.wav" "67" } }`;
same('two slots started together', plays(writeConfig(readConfig(apart))), [['a.wav'], ['b.wav']]);

// Values that FF2 asks for
const boss = emptyBoss(), song = newSound('sound_bgm', 'song.mp3'), life = newSound('sound_nextlife', 'life.wav');
setMusic(song, 'time', '131');
setValue(life, '2');
boss.sounds.push(song, life, newSound('sound_nextlife', 'any.wav'), newSound('sound_late_kill', 'late.wav'));
const text = writeConfig(boss);
same('music', section(text, 'sound_bgm'), [{ k: 'song.mp3', c: [{ k: 'time', v: '131' }] }]);
same('2 lives left', get(section(text, 'sound_lifeloss'), 'life.wav'), '2');
same('any life', get(section(text, 'sound_nextlife'), 'any.wav'), '');
same('a class', get(section(text, 'sound_late_kill'), 'late.wav'), '1');

console.log(wrong ? `${wrong} wrong` : 'All sounds are written as FF2 wants them.');
process.exitCode = wrong ? 1 : 0;
