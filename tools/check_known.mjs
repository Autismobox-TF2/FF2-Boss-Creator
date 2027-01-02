#!/usr/bin/env node
// Opens bosses that we know and looks at what comes out. Without a browser, in a few seconds.
// - A boss that is opened and exported has everything that was in its config: names, health, weapons, abilities, sounds and files
// - Every ability of older versions becomes the same as before. tools/old_bosses.json has what someone looked at
// - Formulas give what the engine gives, and dropped files get their line in the "download" part
//
// Usage: node tools/check_known.mjs
//        node tools/check_known.mjs --seen     after a change on purpose: you looked at what old abilities become now. Read the difference in git
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { downloadList, readConfig, writeConfig } from '../js/boss.js';
import { fromOld, oldAbilities } from '../js/convert/old.js';
import { evaluate } from '../js/formula.js';
import { parseKV } from '../js/keyvalues.js';
import { setParts } from '../js/parts.js';

const root = new URL('../', import.meta.url), read = f => readFileSync(new URL(f, root), 'utf8');
setParts(...['parts', 'block-looks', 'setting-looks', 'conditions', 'releases'].map(n => JSON.parse(read(`data/${n}.json`))));
const wrong = [];

// ---------- Everything of a config comes back ----------

// Every setting as "section/setting = value". A sound of an ability without a slot is the same as one in slot 0
const flat = (nodes, path = '') => nodes.flatMap(n => (n.k == null ? [] : n.c ? [`${path}${n.k}/`, ...flat(n.c, `${path}${n.k}/`)] : [`${path}${n.k} = ${/^character\/sound_ability\/$/i.test(path) && n.v === '0' ? '' : n.v}`]));
function keeps(name, text) {
  let now;
  try { now = flat(parseKV(writeConfig(readConfig(text, name)))); } catch (e) { wrong.push(`${name} doesn't open and export: ${e.message}`); return; }
  const then = flat(parseKV(text)), left = now.slice();
  for (const line of then) { const at = left.indexOf(line); if (at < 0) wrong.push(`${name}: the export lost "${line}"`); else left.splice(at, 1); }
  // An ability without its plugin or slot gets them: the plugin it is in, and the slot that FF2 uses then
  for (const line of left) if (!/\/plugin_name = |\/slot = 0$/.test(line)) wrong.push(`${name}: the export has "${line}", which was not in the config`);
}
const bosses = readdirSync(new URL('examples', root)).filter(f => f.endsWith('.txt'));
for (const f of bosses) keeps(f, read(`examples/${f}`));
// What the default bosses don't have, also what this site has no card for
keeps('a boss with a bit of everything', String.raw`"character"
{
	"name"	"Test"
	"name_en"	"Test"
	"description_en"	"First line\nSecond line with a \"quote\""
	"class"	"pyro"
	"model"	"models/test/test.mdl"
	"health_formula"	"(((760.8 + n) * (n - 1)) ^ 1.0341) + 2046"
	"lives"	"3"
	"ragedamage"	"1900"
	"ragemax"	"200"
	"ragefromdamage"	"false"
	"maxspeed"	"340"
	"sound_block_vo"	"1"
	"fversion"	"2"
	"triple"	"0"
	"crits"	"1"
	"companion"	"test_two"
	"a setting of another plugin"	"5"
	"tf_weapon_flamethrower"
	{
		"index"	"21"
		"attributes"	"2 ; 3.1 ; 68 ; 2"
		"show"	"false"
		"clip"	"10"
		"ammo"	"200"
		"worldmodel"	"models/test/gun.mdl"
		"rank"	"5"
	}
	"tf_wearable"
	{
		"index"	"57"
	}
	"rage_stun"
	{
		"slot"	"0"
		"duration"	"5.0"
		"distance"	"800.0"
		"plugin_name"	"ff2r_default_abilities"
	}
	"special_from_nowhere"
	{
		"slot"	"3"
		"strange setting"	"12"
		"deep"
		{
			"deeper"	"yes"
		}
		"plugin_name"	"my_own_plugin"
	}
	"sound_begin"
	{
		"test/begin.wav"	""
		"test/begin2.wav"
		{
			"volume"	"2.0"
			"pitch"	"80"
		}
	}
	"sound_bgm"
	{
		"test/song.mp3"
		{
			"time"	"131"
			"name"	"Song"
			"artist"	"Band"
		}
	}
	"catch_phrase"
	{
		"1"	"vo/pyro_go01.mp3"
		"vo1"	"vo/pyro_no01.mp3"
	}
	"section of another plugin"
	{
		"a"	"b"
	}
	"download"
	{
		"models/test/test"	"mdl"
		"materials/test/test"	"mat"
		"sound/test/begin.wav"	""
	}
}`);

// ---------- Older versions ----------

// Each old ability on a boss of its own: with nothing filled in, and with another number in every setting
const old = (name, args) => { const [plugin, ability] = name.includes(':') ? name.split(':') : ['old_plugin', name]; return `"character" { "name" "Old" "class" "5" "ragedist" "700" "weapon1" { "name" "tf_weapon_fists" "index" "5" "attributes" "2 ; 3" } "ability1" { "name" "${ability}" ${args} "plugin_name" "${plugin}" } }`; };
const numbers = Array.from({ length: 20 }, (_, n) => `"arg${n + 1}" "${n + 1}"`).join(' '), whole = name => read(`tools/old_bosses/${name}`);
// Without the lines that every one of these bosses has
const linesOf = text => writeConfig(readConfig(text)).split('\n').map(l => l.trim().replace(/\t+/g, ' ')).filter(l => l && !/^[{}]$/.test(l)), COMMON = new Set(linesOf(fromOld(old('rage_preventtaunt', '')).text).slice(0, -2));
const become = text => { try { const { text: now, lost, left } = fromOld(text); return [linesOf(now).filter(l => !COMMON.has(l)).join('\n'), lost.join('; '), left.map(([name, l]) => `${name}: ${l.map(([k]) => k).join(' ')}`).join('; ')]; } catch (e) { return [`stops with "${e.message}"`]; } };
const now = {};
for (const name of oldAbilities()) { now[name] = become(old(name, '')); now[`${name} with numbers`] = become(old(name, numbers)); }
for (const f of readdirSync(new URL('tools/old_bosses', root))) now[f] = become(whole(f));
const file = new URL('tools/old_bosses.json', root);
if (process.argv.includes('--seen')) writeFileSync(file, `{\n${Object.entries(now).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
const seen = JSON.parse(readFileSync(file, 'utf8'));
for (const k of new Set([...Object.keys(seen), ...Object.keys(now)])) {
  if (JSON.stringify(now[k]) === JSON.stringify(seen[k])) continue;
  const lines = v => (v ? [...String(v[0]).split('\n'), ...v.slice(1).map((x, n) => `${n ? 'settings that do nothing' : 'no card for'}: ${x}`)] : []), was = lines(seen[k]), is = lines(now[k]);
  wrong.push(`The old ability or boss ${k} becomes something else than before:\n${[...was.filter(l => !is.includes(l)).map(l => `  - ${l}`), ...is.filter(l => !was.includes(l)).map(l => `  + ${l}`)].join('\n') || '  the order changed'}\n  If that is right, run: node tools/check_known.mjs --seen`);
}

// ---------- Formulas, with the answers of tests/scripting/tests/formulas.sp in the engine ----------

for (const [text, n, want] of [['1+2*3', 0, 7], ['(1+2)*3', 0, 9], ['[1+2]*3', 0, 9], ['10-4-3', 0, 3], ['100/10/2', 0, 5], ['2*3^2', 0, 18], ['10 - 2 * 3 + 4 / 2', 0, 6], ['((2+3)*(4-1))^2', 0, 225], ['4*-2', 0, -8], ['floor(7/2)*2', 0, 6], ['log(1000)', 0, 3], ['.5', 0, 0.5], ['n*15 + 60', 10, 210], ['((800*n)^1.035)+1000', 10, 11957.2]]) {
  let got;
  try { got = evaluate(text, n); } catch (e) { got = `"${e.message}"`; }
  if (!(Math.abs(got - want) <= 0.1)) wrong.push(`The formula ${text} gives ${got} for ${n} players, and ${want} in the game`);
}

// ---------- Files ----------

const list = downloadList({ downloads: [{ k: 'sound/kept.wav', v: '' }] }, ['models/a/b.mdl', 'models/a/b.vvd', 'models/a/b.dx90.vtx', 'models/a/b.phy', 'materials/a/c.vmt', 'materials/a/c.vtf', 'materials/a/alone.vtf', 'sound/a/d.mp3', 'readme.txt']).map(n => `${n.k} ${n.v}`.trim()).join(', ');
const LIST = 'sound/kept.wav, models/a/b mdl, materials/a/c mat, materials/a/alone.vtf, sound/a/d.mp3';
if (list !== LIST) wrong.push(`The "download" part is "${list}" instead of "${LIST}"`);

console.log(wrong.length ? `${wrong.join('\n')}\n\n${wrong.length} wrong` : `${bosses.length + 1} bosses keep everything, and ${Object.keys(now).length} old abilities and bosses become what they became before`);
process.exitCode = wrong.length ? 1 : 0;
