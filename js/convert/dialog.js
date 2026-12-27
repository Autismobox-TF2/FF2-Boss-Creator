// The window that turns a model from another program into a model of TF2, with the result standing in it.
import { $, el, fill } from '../dom.js';
import { trial } from '../files.js';
import { look } from '../materials.js';
import { readMdl, readVvd } from '../mdl.js';
import { CLASS_NAMES, classModel, inTf2, loadPack, packsOf } from '../tf2.js';
import { createViewer } from '../viewer.js';
import { fitPlayer, fitThing } from './fit.js';
import { readSource } from './read.js';
import { slim, writeModel, writeVmt, writeVtf } from './write.js';

const tidy = t => t.toLowerCase().replace(/^.*[\\/]/, '').replace(/\.(png|jpe?g|webp|bmp|gif|tga|fbx|obj|glb|gltf|vrm|dae|stl|ply|smd)$/, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24) || 'model';
let viewer, info = () => {};
const stage = el('div.preview');

// use: 'boss', 'thing' or the number of a weapon. Returns [[path, bytes]] of the model, without its textures
async function makeModel(shape, { use, cls, turn, size, path, dir, names }) {
  const player = use === 'boss', skeleton = player ? cls : 'thing';
  await Promise.all([loadPack(`skeletons/${skeleton}`), ...(player ? packsOf(classModel(cls)).map(loadPack) : [])]);
  const model = classModel(cls), fitted = player
    ? fitPlayer(shape, { mdl: readMdl(look(model)), vvd: readVvd(look(model.replace('.mdl', '.vvd'))) }, { turn })
    : fitThing(shape, { turn, size, weapon: use !== 'thing' });
  const small = await slim(fitted), { mdl, vvd, vtx } = writeModel(inTf2(`skeletons/${skeleton}.mdl`), small, { path, materials: names, dir }), stem = path.slice(0, -4);
  return { person: fitted.person, whole: fitted.whole, before: small.before, after: small.after, files: [[path, mdl], [`${stem}.vvd`, vvd], [`${stem}.dx90.vtx`, vtx], ...(player ? [[`${stem}.phy`, bodyOf(cls, mdl)]] : [])] };
}

// How the class falls down when it dies. The number at 12 says which model it belongs to, the same one as at 8 in the .mdl
function bodyOf(cls, mdl) {
  const phy = inTf2(`skeletons/${cls}.phy`).slice();
  phy.set(mdl.subarray(8, 12), 12);
  return phy;
}

// source: [name, bytes]. others: everything that came with it. Returns { use, cls, path, files } or null when the person stops
export async function convertModel([file, bytes], others, { weapon, weapons, cls, slug }) {
  const shape = await readSource(file, bytes, others), name = tidy(file), dir = `models/freak_fortress_2/${slug}/`, path = `${dir}${name}.mdl`;
  const taken = new Set(), names = shape.materials.map(m => { const t = `${name}_${tidy(m.name)}`; let k = t; for (let n = 2; taken.has(k); n++) k = `${t}_${n}`; taken.add(k); return k; });
  const textures = shape.materials.flatMap((m, n) => [[`materials/${dir}${names[n]}.vtf`, writeVtf(m.picture, !!m.seeThrough)], [`materials/${dir}${names[n]}.vmt`, writeVmt(`${dir}${names[n]}`, m)]]);
  for (const [p, d] of textures) trial.set(p, d);

  const d = $('dialog'), state = { use: weapon === undefined ? 'boss' : +weapon, cls, turn: [0, 0, 0], size: '' };
  let made = null, turnOf = 0;
  const say = el('p', { role: 'status' }), add = el('button.main', {}, 'Add it'), size = el('input', { type: 'number', min: 1, max: 1000, oninput: () => { state.size = size.value; later(); } }), sizeRow = el('label', {}, el('span', {}, 'Height'), size);
  const classes = el('select', { onchange: () => { state.cls = classes.value; draw(); } }, Object.entries(CLASS_NAMES).map(([c, n]) => el('option', { value: c, selected: c === cls }, n))), classRow = el('label', {}, 'Class', classes);
  const uses = el('select', { onchange: () => { state.use = /^\d+$/.test(uses.value) ? +uses.value : uses.value; draw(); } }, [['boss', 'The boss'], ...weapons.map(w => [String(w.n), `Weapon: ${w.name}`]), ['thing', 'Something for an ability']].map(([v, t]) => el('option', { value: v, selected: v === String(state.use) }, t)));
  const turns = [['Tip forward', 0], ['Turn around', 1], ['Tip sideways', 2]].map(([label, axis]) => el('button', { type: 'button', onclick: () => { state.turn[axis] = (state.turn[axis] + 1) % 4; draw(); } }, label));
  let wait;
  const later = () => { clearTimeout(wait); wait = setTimeout(draw, 400); };

  async function draw() {
    const now = ++turnOf, held = typeof state.use === 'number', usual = held ? 45 : 40;
    made = null;
    add.disabled = true;
    classRow.hidden = state.use !== 'boss';
    sizeRow.hidden = state.use === 'boss';
    sizeRow.firstChild.textContent = held ? 'Length' : 'Height';
    size.placeholder = usual;
    say.className = '';
    say.textContent = 'Making the model…';
    await new Promise(r => setTimeout(r, 30));
    try {
      const m = await makeModel(shape, { ...state, size: +state.size > 0 ? +state.size : usual, path, dir: dir.slice(0, -1), names });
      if (now !== turnOf) return;
      for (const [p, x] of m.files) trial.set(p, x);
      let error = '';
      info = i => { error ||= i?.error ?? ''; };
      viewer ??= createViewer(stage, i => info(i), () => {});
      if (held) {
        await Promise.all(packsOf(classModel(state.cls)).map(loadPack));
        const kind = weapons.find(w => w.n === state.use)?.kind;
        viewer.show(classModel(state.cls));
        viewer.hold(path, typeof kind === 'object' ? kind[state.cls] ?? kind[''] : kind);
      } else { viewer.hold(''); viewer.show(path); }
      if (error) throw new Error(error);
      made = { use: state.use, cls: state.cls, path, files: [...m.files, ...textures] };
      add.disabled = false;
      say.textContent = [
        m.whole ? 'This model has no arms and legs like a TF2 class, so it moves in one piece.' : state.use === 'boss' && !m.person && `This model has no skeleton that fits, so its arms and legs move with the closest part of the ${CLASS_NAMES[state.cls]}.`,
        m.after < m.before * 0.98 && `It had ${Math.round(m.before).toLocaleString('en')} triangles and now has ${Math.round(m.after).toLocaleString('en')}, the most that TF2 can show.`,
        shape.missing.length && `Missing ${shape.missing.slice(0, 3).join(', ')}. Drop the model in again together with those files.`,
      ].filter(Boolean).join(' ');
    } catch (e) {
      if (now !== turnOf) return;
      say.className = 'error';
      say.textContent = e.message;
    }
  }

  return new Promise(resolve => {
    let result = null;
    add.onclick = () => { result = made; d.close(); };
    d.addEventListener('close', () => { turnOf++; clearTimeout(wait); trial.clear(); d.classList.remove('wide'); resolve(result); }, { once: true });
    d.classList.add('wide');
    fill(d, el('h2', {}, `Use ${file.replace(/^.*\//, '')}`), el('div.convert', {}, stage, el('div', {}, el('label', {}, 'Use it as', uses), classRow, sizeRow, el('div.row', {}, turns), say)), el('div.row', {}, add, el('button', { onclick: () => d.close() }, 'Cancel')));
    d.showModal();
    draw();
  });
}
