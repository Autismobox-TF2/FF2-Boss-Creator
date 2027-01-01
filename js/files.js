// The files a person drops in. They stay in this browser (IndexedDB) and are never sent anywhere.
import { readZip } from './zip.js';
import { readMdl } from './mdl.js';
import { parseKV } from './keyvalues.js';
import { readText } from './convert/old.js';

export const files = new Map(); // path as the game knows it -> Uint8Array
export const trial = new Map(); // the same, for a model that is being made and not kept yet
export const findFile = path => {
  const want = path.toLowerCase().replace(/\\/g, '/').replace(/\/+/g, '/');
  if (trial.has(want)) return trial.get(want);
  for (const [p, data] of files) if (p.toLowerCase() === want) return data;
};
const base = p => p.replace(/^.*\//, '');

function db(mode, run) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('ff2-boss-creator', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('files');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const t = open.result.transaction('files', mode), r = run(t.objectStore('files'));
      t.oncomplete = () => { open.result.close(); resolve(r?.result); };
      t.onerror = t.onabort = () => { open.result.close(); reject(t.error); };
    };
  });
}
export async function restoreFiles() {
  const keys = await db('readonly', s => s.getAllKeys()), data = await db('readonly', s => s.getAll());
  keys.forEach((k, n) => files.set(k, data[n]));
}
const save = run => db('readwrite', run).catch(() => { /* private windows may refuse; the files still work until the page closes */ });
export function removeFile(path) { files.delete(path); save(s => s.delete(path)); }
export function clearFiles() { files.clear(); save(s => s.clear()); }

export async function collect(transfer) {
  const found = [], entries = [...(transfer.items ?? [])].map(i => i.webkitGetAsEntry?.()).filter(Boolean);
  const walk = async (entry, dir) => {
    if (entry.isFile) found.push([dir + entry.name, await new Promise((ok, no) => entry.file(ok, no))]);
    else {
      const reader = entry.createReader();
      for (;;) {
        const some = await new Promise((ok, no) => reader.readEntries(ok, no));
        if (!some.length) break;
        for (const e of some) await walk(e, `${dir}${entry.name}/`);
      }
    }
  };
  if (entries.length) for (const e of entries) await walk(e, '');
  else for (const f of transfer.files) found.push([f.webkitRelativePath || f.name, f]);
  return found;
}

// Opens zips. Returns { list: [[path, bytes]], skipped: [names] }
export async function unpack(found) {
  const list = [], skipped = [];
  for (const [path, file] of found) {
    if (/\.zip$/i.test(path)) list.push(...(await readZip(await file.arrayBuffer())).map(f => [f.path, f.data]));
    else if (/\.(rar|7z)$/i.test(path)) skipped.push(`${path} (unpack it first, only .zip opens here)`);
    else if (/\.(blend|max|ma|mb|c4d)$/i.test(path)) skipped.push(`${path} (export it as .fbx first)`);
    else list.push([path, new Uint8Array(await file.arrayBuffer())]);
  }
  return { list: list.filter(([p]) => !/(^|\/)\._[^/]*$/.test(p)), skipped }; // Macs put a ._ file next to every file in a zip
}

// The bosses among the files: [{ name, text }]. Downloads often have the list of bosses or other settings of a server too
export function findConfigs(list) {
  const all = list.filter(([p]) => /\.cfg$/i.test(p)).map(([p, data]) => ({ name: base(p.replace(/\\/g, '/')), text: readText(data) })), bosses = all.filter(c => /^\s*"?character"?\s*(\/\/.*)?\{/im.test(c.text));
  return bosses.length ? bosses : all.slice(0, 1);
}

// Returns { added: [paths], skipped: [names] }
export function addFiles(list, slug) {
  const added = [], skipped = [];
  const put = (path, data) => { files.set(path, data); added.push(path); };
  const loose = [];
  for (const [raw, data] of list) {
    const path = raw.replace(/\\/g, '/');
    if (/\.cfg$/i.test(path)) continue; // see findConfigs
    if (/\.(dx80|sw)\.vtx$/i.test(path)) continue; // not used any more by the game
    if (!/\.(mdl|vvd|vtx|phy|vmt|vtf|mp3|wav)$/i.test(path)) { if (!/(\.md|\.txt|\.sp|\.smx|\.inc)$/i.test(path)) skipped.push(base(path)); continue; }
    const known = /(?:^|\/)((?:models|materials|sound)\/.*)$/i.exec(path);
    if (known) put(known[1].replace(/^\w+/, d => d.toLowerCase()), data);
    else loose.push([base(path), data]);
  }
  // Files without their folders: the model itself says where it and its materials belong
  for (const [name, data] of loose) if (/\.mdl$/i.test(name)) {
    let path = name;
    try { path = readMdl(data).name.replace(/^\/?models\//i, ''); } catch { /* shown as damaged later */ }
    put(`models/${path.replace(/[^/]*$/, '')}${name}`, data);
  }
  const models = [...files.keys()].filter(p => /\.mdl$/i.test(p));
  const places = [];
  for (const m of models) try {
    const mdl = readMdl(files.get(m));
    for (const n of mdl.materials) places.push([base(n).toLowerCase(), `materials/${mdl.materialPaths[0] ?? ''}${n}`.replace(/\/+/g, '/').replace(/[^/]*$/, '')]);
  } catch { /* shown as damaged later */ }
  const vmtDir = new Map(places);
  loose.sort(([a], [b]) => /\.vtf$/i.test(a) - /\.vtf$/i.test(b));
  for (const [name, data] of loose) {
    const stem = name.replace(/(\.dx90)?\.\w+$/i, '').toLowerCase();
    if (/\.(vvd|vtx|phy)$/i.test(name)) {
      const m = models.find(p => base(p).slice(0, -4).toLowerCase() === stem);
      put(`${m ? m.slice(0, m.lastIndexOf('/') + 1) : `models/${slug}/`}${name}`, data);
    } else if (/\.vmt$/i.test(name)) put(`${vmtDir.get(stem) ?? places[0]?.[1] ?? `materials/models/${slug}/`}${name}`, data);
    else if (/\.vtf$/i.test(name)) {
      let dir;
      for (const [p, d] of files) if (/\.vmt$/i.test(p)) for (const t of texturePaths(d)) if (base(t).toLowerCase() === stem) dir = `materials/${t.replace(/[^/]*$/, '')}`;
      put(`${dir ?? vmtDir.get(stem) ?? places[0]?.[1] ?? `materials/models/${slug}/`}${name}`, data);
    } else if (/\.(mp3|wav)$/i.test(name)) put(`sound/${slug}/${name.toLowerCase().replace(/[^a-z0-9._-]+/g, '_')}`, data);
  }
  if (added.length) save(s => added.forEach(p => s.put(files.get(p), p)));
  return { added, skipped };
}

export function readVmt(data) {
  const root = parseKV(new TextDecoder('latin1').decode(data)).find(n => n.c);
  const out = { shader: root?.k?.toLowerCase() };
  const take = nodes => nodes.forEach(n => (n.c ? /^(insert|replace)$/i.test(n.k) && take(n.c) : (out[n.k.toLowerCase()] = n.v)));
  if (root) take(root.c);
  return out;
}
function texturePaths(data) {
  try {
    return Object.entries(readVmt(data)).filter(([k, v]) => k[0] === '$' && /[a-z]/i.test(v)).map(([, v]) => v.replace(/\\/g, '/').replace(/\.vtf$/i, ''));
  } catch { return []; }
}
