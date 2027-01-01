#!/usr/bin/env node
// Compares what the site thinks a config gets when it leaves the setting of an add-on out, with the engine's code. If that is wrong, a boss
// shows an add-on that it doesn't have, or the other way around.
// Usage: node tools/check_defaults.mjs ENGINE_FOLDER    The folder of the engine repository, at the release of data/parts.json.
// A plugin can read the same name for several abilities. One of those reads has to agree, so look at the code yourself for such a name.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parts, setParts } from '../js/parts.js';

const root = new URL('../', import.meta.url), json = n => JSON.parse(readFileSync(new URL(`data/${n}.json`, root), 'utf8'));
setParts(json('parts'), json('block-looks'), json('setting-looks'), json('conditions'), json('releases'));
const folder = join(process.argv[2] ?? '.', 'addons/sourcemod/scripting'), read = f => readFileSync(join(folder, f), 'utf8');
const shared = readdirSync(join(folder, 'freak_fortress_2/abilities')).map(f => read(`freak_fortress_2/abilities/${f}`)).join('\n') + read('freak_fortress_2/parts.sp');
// A blank number is "none" for FF2, and -1 is how the code says that
const plain = v => (/^-?[\d.]+$/.test(v) ? String(+v) : /^(false|)$/.test(v) ? '0' : v).replace(/^-1$/, '0');
// Not a default in the call: the colour is filled in before it
const READ = ['rage_bad_dispensers/color'];
let wrong = 0, count = 0;
for (const p of parts.list) for (const { key, setting } of Object.values(p.places.find(x => x.kind === 'addons')?.addons ?? {})) {
  const code = `${read(`${p.plugin}.sp`)}\n${shared}`.split('\n').filter(l => !/^\s*("|\/\/)/.test(l)).join('\n');
  // The default is the last thing between the brackets. Without one, FF2 uses nothing, 0 or false
  const found = [...code.matchAll(new RegExp(`\\b(GetInt|GetFloat|GetBool|GetString|GetStringOrBlank|GetFormula|GetSection|GetListPart|SetConditions|GetColor|Sense|PlayFlightSound)\\((?:[^;"\\n]*"\\w+" : |[^;"\\n]*)"${key}"((?:sizeof\\([^)]*\\)|"[^"]*"|[^)"\\n])*)`, 'g'))].map(([, how, rest]) => {
    const end = rest.split(',').slice(1).at(-1)?.trim() ?? '';
    if (/String|FlightSound/.test(how)) return /"([^"]*)"$/.exec(rest)?.[1] ?? '';
    return ['GetListPart', 'SetConditions', 'GetColor', 'GetSection', 'Sense'].includes(how) ? '' : end;
  });
  const now = String(setting.unset ?? setting.example ?? '');
  count++;
  if (!READ.includes(`${p.name}/${key}`) && !found.some(v => plain(v) === plain(now))) { wrong++; console.log(`${p.name}: "${key}" is "${now}" on the site when it is left out. In the code: ${[...new Set(found)].map(v => `"${v}"`).join(', ') || 'not found'}`); }
}
console.log(wrong ? `\n${wrong} of ${count} add-ons need another look. Put the right value in "d" of data/setting-looks.json` : `All ${count} add-ons agree with the engine`);
process.exit(wrong ? 1 : 0);
