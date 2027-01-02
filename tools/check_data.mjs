#!/usr/bin/env node
// Checks the files that the site loads, without a browser:
// - Every .json opens, every icon that they name is in icons.svg, and llms.txt and ai/ are made from the data of now
// - data/parts.json is the list of the newest engine release, and data/releases.json has what really came with each release
// - The files of the default bosses and of TF2 are whole, and as large as the site expects
//
// Usage: node tools/check_data.mjs               The releases come from GitHub
//        node tools/check_data.mjs --offline     without those
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import { readZip } from '../js/zip.js';

const HERE = fileURLToPath(new URL('../', import.meta.url)), ENGINE = 'https://raw.githubusercontent.com/Autismobox-TF2/Freak-Fortress-2-Overtime';
const wrong = [], read = f => readFileSync(join(HERE, f)), json = f => JSON.parse(read(f)), all = (dir, end) => readdirSync(join(HERE, dir), { recursive: true }).filter(f => f.endsWith(end)).map(f => `${dir}/${f}`);

for (const f of ['data', 'examples', 'ff2ot', 'tf2', 'tools'].flatMap(d => all(d, '.json'))) try { json(f); } catch (e) { wrong.push(`${f} doesn't open: ${e.message}`); }
if (wrong.length) { console.log(wrong.join('\n')); process.exit(1); }

// ---------- Icons ----------

const icons = new Set([...read('icons.svg').toString().matchAll(/\bid="([^"]+)"/g)].map(m => m[1])), looks = json('data/block-looks.json');
const named = [...Object.entries(looks.icons).filter(([, name]) => name in looks.icons === false).map(([k, name]) => [`data/block-looks.json, "${k}" in "icons",`, name]), ...all('js', '.js').flatMap(f => [...read(f).toString().matchAll(/\bicon\('([^']+)'/g)].map(m => [f, m[1]]))];
const find = (v, at) => { if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (k === 'icon' && typeof x === 'string') named.push([at, x]); find(x, k === 'icon' ? at : `${at} ${k}`); } };
find(looks, 'data/block-looks.json');
// data/block-looks.json gives some of them a short name
for (const [where, name] of named) if (!icons.has(name) && !(name in looks.icons)) wrong.push(`${where} has the icon "${name}", which is not in icons.svg`);

// ---------- Pages for AI assistants ----------

const ai = spawnSync(process.execPath, [join(HERE, 'tools/make_ai_pages.mjs'), '--check'], { encoding: 'utf8' });
if (ai.status) wrong.push(ai.stderr.trim() || ai.stdout.trim());

// ---------- Releases of the engine ----------

const releases = json('data/releases.json'), versions = Object.keys(releases).filter(k => /^\d/.test(k)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
async function partsOf(version) {
  for (let n = 1; ; n++) try {
    const r = await fetch(`${ENGINE}/${version}/docs/parts.json`);
    if (r.status === 404) { wrong.push(`data/releases.json has version ${version}, and the engine has no release with that name`); return null; }
    if (!r.ok) throw new Error(`GitHub says ${r.status}`);
    return await r.text();
  } catch (e) { if (n > 4) throw e; await new Promise(done => { setTimeout(done, n * 2000); }); }
}
if (!process.argv.includes('--offline')) {
  const lists = await Promise.all(versions.map(partsOf));
  if (lists.at(-1) && lists.at(-1) !== read('data/parts.json').toString()) wrong.push(`data/parts.json is not the list of release ${versions.at(-1)}. Never change it by hand: node tools/new_release.mjs VERSION PARTS.JSON`);
  const settings = text => text && new Map(JSON.parse(text).parts.map(p => [p.name, { plugin: p.plugin, settings: new Set(p.settings.map(s => s.name)) }]));
  versions.forEach((v, n) => {
    const now = settings(lists[n]), before = n ? settings(lists[n - 1]) : null, { abilities = [], settings: added = {} } = releases[v];
    if (!now) return;
    for (const a of abilities) if (!now.has(a)) wrong.push(`data/releases.json: "${a}" didn't come with ${v}, as that release doesn't have it`); else if (before?.get(a)?.plugin === now.get(a).plugin) wrong.push(`data/releases.json: "${a}" didn't come with ${v}, as ${versions[n - 1]} has it too`);
    for (const [a, list] of Object.entries(added)) for (const s of list.filter(x => !x.includes('='))) if (!now.get(a)?.settings.has(s)) wrong.push(`data/releases.json: "${s}" of ${a} didn't come with ${v}, as that release doesn't have it`); else if (before?.get(a)?.settings.has(s)) wrong.push(`data/releases.json: "${s}" of ${a} didn't come with ${v}, as ${versions[n - 1]} has it too`);
    // And the other way around: what is new has to be there, or the export says that an older server is fine
    if (before) for (const [a, p] of now) {
      if (before.get(a)?.plugin !== p.plugin) { if (!abilities.includes(a)) wrong.push(`data/releases.json: "${a}" is new in ${v}, but not on its list`); continue; }
      for (const s of p.settings) if (!before.get(a).settings.has(s) && !added[a]?.includes(s)) wrong.push(`data/releases.json: "${s}" of ${a} is new in ${v}, but not on its list`);
    }
  });
}

// ---------- Large files ----------

// A .bin is compressed: a line with the files that are in it, and then those files
function opened(f) {
  try {
    const data = inflateSync(read(f)), end = data.indexOf(10), list = JSON.parse(data.subarray(0, end).toString());
    return list.reduce((n, [, size]) => n + size, end + 1) === data.length ? null : 'is cut off';
  } catch (e) { return `doesn't open: ${e.message}`; }
}
for (const b of json('ff2ot/index.json').bosses) {
  const zip = `${b.pack}_whole.zip`;
  try {
    const bytes = read(zip), files = new Map((await readZip(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length))).map(f => [f.path, f.data.length]));
    for (const [path, size] of b.whole) if (files.get(path) !== size) wrong.push(`${zip} ${files.has(path) ? `has ${path} with ${files.get(path)} bytes instead of ${size}` : `has no ${path}`}`);
  } catch (e) { wrong.push(`${zip} doesn't open: ${e.message}`); }
}
for (const [name, size] of Object.entries(json('tf2/index.json').sizes)) { const f = `tf2/${name}.bin`; if (!existsSync(join(HERE, f))) wrong.push(`tf2/index.json has ${name}, but ${f} is gone`); else if (statSync(join(HERE, f)).size !== size) wrong.push(`${f} has ${statSync(join(HERE, f)).size} bytes, and tf2/index.json says ${size}`); }
for (const f of ['ff2ot', 'tf2/classes', 'tf2/weapons', 'tf2/hands', 'tf2/animations', 'tf2/skeletons'].filter(d => existsSync(join(HERE, d))).flatMap(d => all(d, '.bin'))) { const e = opened(f); if (e) wrong.push(`${f} ${e}`); }

console.log(wrong.length ? `${wrong.slice(0, 30).join('\n')}${wrong.length > 30 ? '\nand more' : ''}\n\n${wrong.length} wrong` : `The files of the site are fine, with releases ${versions.join(', ')}`);
process.exitCode = wrong.length ? 1 : 0;
