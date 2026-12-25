import { $, el, fill, toast } from './dom.js';
import { loadParts } from './parts.js';
import { emptyBoss, upgrade, readConfig, writeConfig, writeBossMd, check, slug, allSounds, soundFile } from './boss.js';
import { files, addFiles, collect, restoreFiles, removeFile, clearFiles, findFile } from './files.js';
import { initBlocks, drawBlocks } from './blocks.js';
import { hasTf2, loadIndex, loadPack, isLoaded, packsOf, pickedBefore, megabytes, CLASS_NAMES, classModel, classOfModel, classOfAnimations, loadWeapons, loadSounds, knowsSound, hearSound, comesWithTf2 } from './tf2.js';
import { createViewer } from './viewer.js';
import { evaluate } from './formula.js';
import { writeKV, parseKV, get, find } from './keyvalues.js';
import { writeZip } from './zip.js';

const KEY = 'ff2-boss-creator';
const app = { boss: null, change, soundInput };
let undo = [], redo = [], lastKey = null, viewer, tab = 'boss';

// ---------- Changes, undo and autosave ----------

// Every edit goes through here. Edits with the same key, such as typing in one field, undo together
function change(run, key = null) {
  const before = JSON.stringify(app.boss);
  run();
  const after = JSON.stringify(app.boss);
  if (after === before) return;
  if (!key || key !== lastKey) undo.push(before);
  if (undo.length > 200) undo.shift();
  lastKey = key;
  redo = [];
  store(after);
  status();
}
function store(text) { try { localStorage.setItem(KEY, text); } catch { /* the editor works without saving */ } }
function step(from, to) {
  if (!from.length) return;
  to.push(JSON.stringify(app.boss));
  load(JSON.parse(from.pop()));
}
function load(boss) {
  app.boss = boss;
  lastKey = null;
  store(JSON.stringify(boss));
  status();
  draw();
}
function status() {
  $('undo').disabled = !undo.length;
  $('redo').disabled = !redo.length;
  const bad = check(app.boss, [...files.keys()], comesWithTf2).filter(c => c.level === 'bad').length;
  $('problems').hidden = !bad;
  $('problems').textContent = bad;
  if (tab === 'export') drawExport();
}
function replaceBoss(boss, message) {
  const old = JSON.stringify(app.boss);
  undo.push(old);
  redo = [];
  load(boss);
  toast(message, 'Undo', () => step(undo, redo));
}

// ---------- Boss screen ----------

const CLASSES = ['scout', 'soldier', 'pyro', 'demoman', 'heavy', 'engineer', 'medic', 'sniper', 'spy'];
const CHOICES = {
  triple: ['Extra damage against players', 'The boss’s hits do more damage than the weapon normally would'],
  crits: ['Random critical hits', 'The boss can deal random crits'],
  sound_block_vo: ['Mute the class’s own voice', 'So the boss does not shout as a normal Soldier or Heavy'],
};

function drawForm() {
  const p = app.boss.props;
  const put = (k, v) => { change(() => { p[k] = v; }, k); };
  const text = (k, label, help, extra = {}) => el('label', {}, el('b', {}, label), help && el('small', {}, help), el('input', { id: `f-${k}`, value: p[k] ?? '', spellcheck: false, oninput: e => { put(k, e.target.value); extra.after?.(); }, ...extra.props }));
  const formula = (k, label, unit) => {
    const out = el('output');
    const show = () => {
      try { out.textContent = p[k] ? [8, 16, 24].map(n => `${Math.round(evaluate(p[k], n)).toLocaleString('en')} with ${n} enemies`).join(', ') : 'The normal amount of FF2R'; out.className = ''; } catch (e) { out.textContent = e.message; out.className = 'error'; }
    };
    show();
    const l = text(k, label, unit, { after: show });
    l.append(out);
    return l;
  };
  const extraKeys = Object.keys(p).filter(k => /^(name|description)_/.test(k) && k !== 'description_en');

  fill($('form'),
    el('h2', {}, 'Boss'),
    text('name', 'Name', '', { props: { className: 'big', placeholder: 'Name your boss' } }),
    el('fieldset.classes', {}, el('legend', {}, 'Class'), CLASSES.map(c => el('label', {}, el('input', { type: 'radio', name: 'class', id: `class-${c}`, value: c, checked: p.class === c, onchange: () => put('class', c) }), el('span', {}, c[0].toUpperCase() + c.slice(1))))),
    el('label', {}, el('b', {}, 'Description'), el('small', {}, 'Players see this when they pick or meet the boss'),
      el('textarea', { id: 'f-description_en', rows: 5, value: (p.description_en ?? '').replace(/\\n/g, '\n'), oninput: e => put('description_en', e.target.value.replace(/\n/g, '\\n')) })),
    extraKeys.map(k => text(k, k)),
    el('h2', {}, 'Fight'),
    formula('health_formula', 'Health', 'n is the number of enemy players'),
    formula('ragedamage', 'Damage taken for a full rage meter', 'A number, or a formula with n'),
    el('div.pair', {}, text('maxspeed', 'Speed', 'A Scout has 400, a Heavy 230'), text('lives', 'Lives', 'Empty means one'), text('ragemax', 'Highest rage', 'Empty means 100%')),
    Object.entries(CHOICES).map(([k, [label, help]]) => el('label.check', {}, el('input', { type: 'checkbox', id: `f-${k}`, checked: p[k] === '1' || p[k] === 'true', onchange: e => put(k, e.target.checked ? '1' : '0') }), el('span', {}, el('b', {}, label), el('small', {}, help)))),
    el('label', {}, el('b', {}, 'Rocket and sticky jumping'), el('select', { id: 'f-knockback', onchange: e => put('knockback', e.target.value) }, ['Off', 'On, without hurting itself', 'On, and it hurts itself'].map((t, n) => el('option', { value: n, selected: String(n) === p.knockback }, t)))),
    el('h2', {}, 'Weapons'),
    app.boss.weapons.map((w, n) => drawWeapon(w, n)),
    el('button', { type: 'button', onclick: () => { change(() => app.boss.weapons.push({ name: 'tf_weapon_shovel', nodes: [{ k: 'index', v: '6' }, { k: 'show', v: 'true' }, { k: 'attributes', v: '2 ; 3.1' }] })); drawForm(); } }, 'Add a weapon'),
    el('h2', {}, 'Model file'),
    text('model', 'Path', 'Filled in when you drop a model', { after: drawModel }),
  );
}

function drawWeapon(w, n) {
  const key = k => `weapon${n}/${k}`;
  const put = (k, v) => change(() => {
    const at = find(w.nodes, k);
    if (at) { delete at.c; delete at.v; Array.isArray(v) ? (at.c = v) : (at.v = v); } else w.nodes.push(Array.isArray(v) ? { k, c: v } : { k, v });
  }, key(k));
  const a = find(w.nodes, 'attributes'), error = el('small.error');
  return el('div.weapon', {},
    hasTf2() && weaponPicker(w, n),
    el('div.pair', {},
      el('label', {}, el('b', {}, 'Weapon'), el('input', { id: `w${n}-name`, value: w.name, spellcheck: false, oninput: e => change(() => { w.name = e.target.value; }, key('name')) })),
      el('label', {}, el('b', {}, 'Item number'), el('input', { id: `w${n}-index`, value: get(w.nodes, 'index', ''), inputMode: 'numeric', oninput: e => put('index', e.target.value) }))),
    el('label', {}, el('b', {}, 'Attributes'), el('small', {}, 'Number ; value, such as “2 ; 3.1” for 3.1 times the damage'), el('textarea', { id: `w${n}-attributes`, rows: a?.c ? 5 : 2, spellcheck: false, value: a?.c ? writeKV(a.c) : a?.v ?? '', onchange: e => {
      const t = e.target.value.trim();
      try { put('attributes', /"/.test(t) ? parseKV(t) : t); error.textContent = ''; } catch (x) { error.textContent = x.message; }
    } }), error),
    el('div.row', {}, el('label.check', {}, el('input', { type: 'checkbox', id: `w${n}-show`, checked: /^(1|true)$/.test(get(w.nodes, 'show', '')), onchange: e => put('show', String(e.target.checked)) }), el('span', {}, 'Visible in the boss’s hands')),
      el('button', { type: 'button', onclick: () => { change(() => app.boss.weapons.splice(n, 1)); drawForm(); } }, 'Remove')));
}

// Fills in the weapon from the list of TF2, and shows it in the boss's hands
function weaponPicker(w, n) {
  const pick = el('select', { id: `w${n}-tf2`, ariaLabel: 'Weapon from TF2' }, el('option', { value: '' }, 'Choose a weapon from TF2'));
  const show = el('button', { type: 'button', hidden: true });
  loadWeapons().then(list => {
    const now = () => list.find(x => String(x.index) === get(w.nodes, 'index', ''));
    const groups = [['Melee', x => x.slot === 'melee'], ['Primary', x => x.slot === 'primary'], ['Secondary', x => x.slot === 'secondary'], ['Other', x => !['melee', 'primary', 'secondary'].includes(x.slot)]];
    pick.append(...groups.map(([label, fits]) => el('optgroup', { label }, list.filter(fits).sort((a, b) => a.name.localeCompare(b.name)).map(x => el('option', { value: x.index, selected: x === now() }, `${x.name} (${x.index})`)))));
    const packs = now()?.model ? packsOf(now().model) : [];
    show.hidden = !app.boss.props.model || !packs.length || packs.every(isLoaded);
    show.textContent = `Show it on the boss (${megabytes(...packs)})`;
    show.onclick = async () => { if (await fetchPacks(packs)) { show.hidden = true; holdWeapon(n); } };
    pick.onchange = async () => {
      const x = list.find(i => String(i.index) === pick.value);
      if (!x) return;
      change(() => {
        w.name = x.class;
        const at = find(w.nodes, 'index');
        if (at) at.v = String(x.index); else w.nodes.unshift({ k: 'index', v: String(x.index) });
      });
      drawForm();
      if (x.model && await fetchPacks(packsOf(x.model))) { drawForm(); holdWeapon(n); }
    };
  });
  return el('label', {}, el('b', {}, 'From TF2'), el('div.row', {}, pick, show));
}
// Without a number: the first weapon that is visible in the boss's hands
async function holdWeapon(n) {
  const w = n === undefined ? app.boss.weapons.find(x => /^(1|true)$/.test(get(x.nodes, 'show', ''))) : app.boss.weapons[n];
  const x = hasTf2() && w ? (await loadWeapons()).find(i => String(i.index) === get(w.nodes, 'index', '')) : null;
  viewer.hold(x?.model ?? '', n === undefined ? '' : x?.slot);
}

// Gets files of TF2 that someone asked for. Says so when that fails
async function fetchPacks(names) {
  try { await Promise.all(names.map(loadPack)); return true; } catch (e) { toast(`${e.message}.`); return false; }
}
async function wearClass(name) {
  change(() => { Object.assign(app.boss.props, { model: classModel(name), class: name === 'demo' ? 'demoman' : name }); });
  toast(`Loading the ${CLASS_NAMES[name]}…`);
  if (await fetchPacks(packsOf(classModel(name)))) toast(`The boss looks and plays like the ${CLASS_NAMES[name]} now.`, 'Undo', () => step(undo, redo));
  if (tab === 'boss') draw();
}

let drawn = 0;
async function drawModel() {
  const path = app.boss.props.model, turn = ++drawn;
  viewer?.show(path);
  // What someone picked before comes back by itself
  const model = findFile(path ?? '') ? [] : packsOf(path), before = pickedBefore(model).filter(n => !isLoaded(n));
  if (before.length && await fetchPacks(model) && turn === drawn) viewer.show(path);
  if (!viewer || !hasTf2()) return;
  const weapon = app.boss.weapons.find(x => /^(1|true)$/.test(get(x.nodes, 'show', '')));
  if (!weapon) return holdWeapon();
  const known = pickedBefore((await loadPicked(weapon)));
  if (known.length) await fetchPacks(known);
  if (turn === drawn) holdWeapon();
}
async function loadPicked(w) {
  if (!localStorage.getItem('ff2-boss-creator-tf2')) return [];
  const x = (await loadWeapons()).find(i => String(i.index) === get(w.nodes, 'index', ''));
  return x?.model ? packsOf(x.model) : [];
}
function modelInfo(i) {
  const hint = $('view-hint'), info = $('model-info'), path = app.boss.props.model;
  $('skin').hidden = !(i?.skins > 1);
  $('anim').hidden = $('pause').hidden = !i?.anims?.length;
  if (i?.anims?.length) fill($('anim'), el('option', { value: '' }, 'Resting pose'), [['From the model', false], ['From TF2', true]].map(([label, tf2]) => { const l = i.anims.filter(a => a.tf2 === tf2); return l.length > 0 && el('optgroup', { label }, l.map(a => el('option', { value: a.name, selected: a.name === i.anim }, a.name))); }));
  if (i?.skins > 1) fill($('skin'), [...Array(i.skins)].map((_, n) => el('option', { value: n, selected: n === i.skin }, `Skin ${n + 1}`)));
  hint.textContent = i?.error ? i.error : i ? '' : 'Drop a TF2 model here: the .mdl, .vvd and .dx90.vtx files with their materials, a folder or a zip' + (hasTf2() ? '. Or pick a TF2 class below' : '');
  hint.className = i?.error ? 'error' : '';
  if (!i || i.error) {
    const name = classOfModel(path), packs = packsOf(path);
    if (name && packs.length && !i?.error) { hint.textContent = ''; fill(info, el('div.row', {}, `This boss uses the ${CLASS_NAMES[name]} model of TF2.`, el('button', { onclick: () => fetchPacks(packs).then(ok => ok && drawModel()) }, `Show it (${megabytes(...packs)})`))); return; }
    fill(info, path && !i?.error ? el('p', {}, `This boss uses ${path}. Drop that file in to see it.`) : null);
    return;
  }
  fill(info,
    el('dl', {}, [['Height', `${i.height} units`], ['Triangles', i.triangles.toLocaleString('en')], ['Bones', i.bones], ['Materials', i.materials]].map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, b)))),
    i.parts.length > 1 && el('div.row', {}, 'Show ', i.parts.map(p => el('button', { ariaPressed: !p.hidden, onclick: () => viewer.set('part', p.n) }, p.name || `part ${p.n + 1}`))),
    i.mismatch && el('p.error', {}, 'The model files come from different versions of the model, so it may break in the game.'),
    i.missing.length > 0 && el('details', { open: i.missing.length < 4 }, el('summary', {}, `${i.missing.length} ${i.missing.length === 1 ? 'texture is' : 'textures are'} missing`), el('ul', {}, i.missing.map(m => el('li', {}, m)))),
    animationNote(i));
}
// Says which animations can't play here, and offers those of TF2
function animationNote({ anims, borrowed, path }) {
  const own = anims.filter(a => !a.tf2).length, tf2 = anims.length - own;
  const notes = [own > 0 && `The viewer plays the ${own === 1 ? 'animation' : `${own} animations`} that came with the model.`, tf2 > 0 && `It ${own ? 'also ' : ''}plays ${tf2} of the most used animations of TF2. The game has them all.`];
  const names = [...new Set(borrowed.map(classOfAnimations).filter(Boolean))], mine = borrowed.filter(f => !classOfAnimations(f) && !/\/\w+_(user|workshop)_animations\.mdl$/i.test(f)); // those are more of TF2's own
  if (mine.length) notes.push(`Some of its animations are in ${mine.join(', ')}. Drop that in too, if it came with the model.`);
  if (names.length) notes.push(`This model ${own ? 'also ' : ''}moves with the animations of ${names.map(c => `the ${CLASS_NAMES[c]}`).join(' and ')} from TF2.`);
  if (!anims.length && !borrowed.length) notes.push('This model has no animations, so it can only stand still.');
  const button = name => el('button', { onclick: async e => {
    e.currentTarget.disabled = true;
    await fetchPacks([`animations/${name}`]);
    if (path === app.boss.props.model) drawModel();
  } }, `Play the ${CLASS_NAMES[name]}’s animations (${megabytes(`animations/${name}`)})`);
  return [el('p', {}, notes.filter(Boolean).join(' ')), hasTf2() && names.length > 0 && el('div.row', {}, names.map(button))];
}

// ---------- Sounds screen ----------

const EVENTS = {
  sound_begin: 'Round starts', sound_bgm: 'Music during the round', sound_kill: 'Kills a player', sound_kspree: 'Killing spree', sound_hit: 'Hits a player',
  sound_lastman: 'One enemy left', sound_lifeloss: 'Loses a life', sound_full_rage: 'Rage meter is full', sound_ability: 'Jumps or uses a charged ability',
  sound_stabbed: 'Is backstabbed', sound_marketed: 'Is market gardened', sound_win: 'Wins', sound_death: 'Dies', catch_phrase: 'Replaces normal voice lines',
};
const audio = new Audio();

const canPlay = path => !!findFile(soundFile(path)) || knowsSound(path);
async function playSound(path) {
  try {
    const own = findFile(soundFile(path)), data = own ?? await hearSound(path);
    URL.revokeObjectURL(audio.src);
    audio.src = URL.createObjectURL(new Blob([data], { type: own && /wav$/i.test(path) ? 'audio/wav' : 'audio/mpeg' }));
    await audio.play();
  } catch (e) { if (e.name !== 'AbortError') toast('This sound does not play here.'); }
}
function soundInput(value, put) {
  const list = el('datalist', { id: `sounds-${Math.random().toString(36).slice(2)}` }, [...files.keys()].filter(f => f.startsWith('sound/')).map(f => el('option', { value: f.slice(6) })));
  const input = el('input', { value, placeholder: 'folder/sound.mp3', spellcheck: false, oninput: e => { put(e.target.value.trim().replace(/^sound\//, '')); play.disabled = !canPlay(e.target.value); } });
  input.setAttribute('list', list.id);
  const play = el('button', { type: 'button', disabled: !canPlay(value), title: 'Play', onclick: () => playSound(input.value) }, 'Play');
  if (hasTf2() && value && play.disabled) loadSounds().then(() => { play.disabled = !canPlay(input.value); });
  const browse = hasTf2() && el('button', { type: 'button', title: 'Choose a sound from TF2', onclick: () => browseSounds(path => { input.value = path; put(path); play.disabled = false; status(); }) }, 'TF2');
  return el('span.sound', {}, input, play, browse, list);
}

// The sounds of TF2, by who or what makes them
async function browseSounds(choose) {
  const all = await loadSounds(), d = $('dialog');
  if (!all.length) { toast('The sounds of TF2 did not load. Try again later.'); return; }
  const voices = ['scout', 'soldier', 'pyro', 'demoman', 'heavy', 'engineer', 'medic', 'sniper', 'spy'];
  const groups = [['', 'Everything', () => true], ...voices.map(v => [v, v[0].toUpperCase() + v.slice(1), p => new RegExp(`^vo/(\\w+/)*${v}_`).test(p)]),
    ['voices', 'Other voices', p => p.startsWith('vo/') && !voices.some(v => p.includes(`/${v}_`))], ['weapons', 'Weapons', p => p.startsWith('weapons/')], ['rest', 'Music, interface and the rest', p => !/^(vo|weapons)\//.test(p)]];
  const search = el('input', { type: 'search', placeholder: 'Search, such as laugh or explode', ariaLabel: 'Search sounds' }), group = el('select', { ariaLabel: 'Kind of sound' }, groups.map(([v, t]) => el('option', { value: v }, t)));
  const list = el('ul.sounds'), count = el('p');
  const show = () => {
    const words = search.value.toLowerCase().split(/\s+/).filter(Boolean), fits = groups.find(g => g[0] === group.value)[2];
    const found = all.filter(p => fits(p) && words.every(w => p.includes(w)));
    count.textContent = `${found.length.toLocaleString('en')} ${found.length === 1 ? 'sound' : 'sounds'}${found.length > 100 ? ', the first 100 are shown' : ''}. TF2 has more: you can type the path of any other one.`;
    fill(list, found.slice(0, 100).map(p => el('li', {}, el('button', { type: 'button', ariaLabel: `Play ${p}`, onclick: () => playSound(p) }, 'Play'), el('span', {}, p), el('button', { type: 'button', ariaLabel: `Use ${p}`, onclick: () => { audio.pause(); d.close(); choose(p); } }, 'Use'))));
  };
  search.oninput = group.onchange = show;
  show();
  fill(d, el('h2', {}, 'Sounds from TF2'), el('div.pair', {}, search, group), count, list, el('button', { onclick: () => { audio.pause(); d.close(); } }, 'Close'));
  d.showModal();
}

function drawSounds() {
  const { boss } = app, events = new Set([...Object.keys(EVENTS), ...boss.sounds.map(s => s.event)]);
  const used = new Set(allSounds(boss).map(s => soundFile(s).toLowerCase()));
  const size = n => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.ceil(n / 1e3)} KB`);
  const all = [...files].sort(([a], [b]) => a.localeCompare(b));
  fill($('sounds'),
    el('div', {}, el('h2', {}, 'Sounds'), el('p', {}, 'Drop sound files onto a moment, or choose one from TF2. For sounds in an ability, use the “Play a sound” block.'),
      el('div.events', {}, [...events].map(event => {
        const mine = boss.sounds.filter(s => s.event === event);
        return el(`div.event${mine.length ? '.used' : ''}`, { dataset: { event } }, el('h3', {}, EVENTS[event] ?? event),
          mine.map(s => el('div.line', {}, soundInput(s.path, v => change(() => { s.path = v; }, `sound${boss.sounds.indexOf(s)}`)),
            s.nodes ? el('small', {}, [get(s.nodes, 'name'), get(s.nodes, 'artist'), get(s.nodes, 'time') && `${get(s.nodes, 'time')} seconds`].filter(Boolean).join(', '))
              : event === 'sound_bgm' ? el('label.note', {}, 'Seconds', el('input', { value: s.note, inputMode: 'numeric', oninput: e => change(() => { s.note = e.target.value; }, 'note') }))
              : event === 'sound_kill' ? el('label.note', {}, 'Only', el('select', { onchange: e => change(() => { s.note = e.target.value; }) }, ['', ...CLASSES, 'sentry'].map(c => el('option', { value: c, selected: c === s.note }, c || 'any class'))))
              : event === 'sound_ability' ? el('label.note', {}, 'Slot', el('input', { value: s.note, inputMode: 'numeric', oninput: e => change(() => { s.note = e.target.value; }, 'note') })) : null,
            el('button', { title: 'Remove', onclick: () => { change(() => boss.sounds.splice(boss.sounds.indexOf(s), 1)); drawSounds(); } }, '×'))),
          el('button.add', { onclick: () => { change(() => boss.sounds.push({ event, path: '', note: event === 'sound_ability' ? '1' : '' })); drawSounds(); document.querySelector(`[data-event="${event}"] .line:last-of-type input`)?.focus(); } }, 'Add'));
      }))),
    el('div.filebox', {}, el('h2', {}, 'Files'), el('p', {}, all.length ? `${all.length} files, ${size(all.reduce((n, [, d]) => n + d.length, 0))}. They stay in this browser.` : 'No files yet. Drop models, materials and sounds anywhere on this page. They stay in this browser.'),
      el('button', { onclick: pick }, 'Choose files'),
      el('ul', {}, all.map(([path, data]) => el('li', {}, el('span', {}, path), el('small', {}, size(data.length), /^sound\//.test(path) && !used.has(path.toLowerCase()) ? ', not used' : ''), el('button', { title: `Remove ${path}`, onclick: () => { removeFile(path); draw(); status(); } }, '×'))))));
}

// ---------- Export screen ----------

const exported = () => writeConfig(app.boss, [...files.keys()]);
function drawExport() {
  const problems = check(app.boss, [...files.keys()], comesWithTf2), name = slug(app.boss);
  fill($('checks'), problems.length ? problems.map(c => el(`li.${c.level}`, {}, c.text, ' ', el('button', { onclick: () => go(c.tab) }, 'Show'))) : el('li.good', {}, 'No problems found. Test the boss on a server before you share it.'));
  if (document.activeElement !== $('file')) $('file').value = app.boss.file || name;
  $('listname').textContent = `"${name}" ""`;
  $('cfgname').textContent = `${name}.cfg`;
  $('config').textContent = exported();
}

async function save(name, blob) {
  // Inside a Claude preview, downloads go through the preview. Anywhere else, the browser saves the file
  const preview = await globalThis.claude?.use?.('downloads').catch(() => null);
  if (preview) return preview.save({ filename: name, data: blob });
  const a = el('a', { href: URL.createObjectURL(blob), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
async function download() {
  const name = slug(app.boss), enc = [
    { path: 'BOSS.md', data: writeBossMd(app.boss) },
    { path: `addons/sourcemod/configs/freak_fortress_2/${name}.cfg`, data: exported() },
    ...[...files].map(([path, data]) => ({ path, data })),
  ];
  $('zip').disabled = true;
  try {
    await save(`${name}.zip`, await writeZip(enc.map(f => ({ ...f, path: `${name}/${f.path}` }))));
    $('saved').textContent = `${name}.zip has ${enc.length} files.`;
  } catch (e) { $('saved').textContent = `The download did not start: ${e.message ?? e}. You can copy the config instead.`; }
  $('zip').disabled = false;
}

// ---------- Opening and adding files ----------

function openConfig(text, name, more = '') {
  try {
    const boss = readConfig(text, name);
    replaceBoss(boss, `Opened ${boss.props.name || name}.`);
    return true;
  } catch (e) { toast(`${name}: ${e.message}.${more}`); return false; }
}

async function take(found, event) {
  toast('Reading files…');
  const { added, config, skipped } = await addFiles(found, slug(app.boss));
  const opened = config && openConfig(config.text, config.name, added.length ? ' Its files were added to the boss you have open.' : '');
  const mdl = added.filter(p => /\.mdl$/i.test(p)), sounds = added.filter(p => p.startsWith('sound/'));
  // Files that came with a config are already named in it
  if (opened && added.length) for (const p of [...files.keys()]) if (!added.includes(p)) removeFile(p);
  if (!opened && added.length) change(() => {
    if (mdl.length) {
      // Files with only animations have no .vvd next to them
      const shape = mdl.filter(p => findFile(`${p.slice(0, -4)}.vvd`)), size = p => files.get(p).length;
      app.boss.props.model = (shape.length ? shape : mdl).sort((a, b) => size(b) - size(a))[0];
    }
    if (event) for (const s of sounds) app.boss.sounds.push({ event, path: s.slice(6), note: event === 'sound_ability' ? '1' : '' });
  });
  draw();
  status();
  if (!opened && !config) toast([
    added.length ? `Added ${added.length} ${added.length === 1 ? 'file' : 'files'}.` : 'There was nothing in there that a boss uses.',
    skipped.length ? ` Skipped ${skipped.slice(0, 2).join(', ')}${skipped.length > 2 ? ` and ${skipped.length - 2} more` : ''}.` : '',
  ].join(''));
}
function pick() { $('picker').click(); }

function ask(title, ...buttons) {
  const d = $('dialog');
  fill(d, el('h2', {}, title), buttons.map(([text, help, run]) => el('button.choice', { onclick: () => { d.close(); run(); } }, el('b', {}, text), el('small', {}, help))), el('button', { onclick: () => d.close() }, 'Cancel'));
  d.showModal();
}
const example = file => fetch(`examples/${file}`).then(r => (r.ok ? r.text() : Promise.reject(new Error('The example did not load'))));

// ---------- Page ----------

function go(name) {
  tab = name;
  for (const b of document.querySelectorAll('[data-tab]')) {
    b.setAttribute('aria-selected', b.dataset.tab === name);
    $(b.dataset.tab).hidden = b.dataset.tab !== name;
  }
  draw();
}
function draw() {
  if (tab === 'boss') { drawForm(); drawModel(); }
  if (tab === 'abilities') drawBlocks();
  if (tab === 'sounds') drawSounds();
  if (tab === 'export') drawExport();
}

async function start() {
  await loadParts();
  await loadIndex();
  await restoreFiles().catch(() => {});
  const examples = await fetch('examples/index.json').then(r => r.json()).catch(() => []);
  try { app.boss = upgrade(JSON.parse(localStorage.getItem(KEY))); } catch { /* start fresh */ }
  if (!app.boss?.scripts) app.boss = examples[0] ? readConfig(await example(examples[0].file), examples[0].file) : emptyBoss();

  initBlocks(app);
  viewer = createViewer($('view'), modelInfo);
  document.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => go(b.dataset.tab); });
  document.querySelectorAll('[data-view]').forEach(b => { b.onclick = () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); viewer.set(b.dataset.view, on); }; });
  $('skin').onchange = e => viewer.set('skin', +e.target.value);
  $('anim').onchange = e => viewer.set('anim', e.target.value);
  $('pause').onclick = () => { const on = $('pause').getAttribute('aria-pressed') !== 'true'; $('pause').setAttribute('aria-pressed', on); viewer.set('paused', on); };
  const looks = $('tf2-class');
  looks.hidden = !hasTf2();
  looks.append(...Object.entries(CLASS_NAMES).map(([c, name]) => el('option', { value: c }, `${name} (${megabytes(...packsOf(classModel(c)))})`)));
  looks.onchange = () => { const c = looks.value; looks.value = ''; if (c) wearClass(c); };
  $('form').onsubmit = e => e.preventDefault();
  $('add-model').onclick = pick;
  $('undo').onclick = () => step(undo, redo);
  $('redo').onclick = () => step(redo, undo);
  $('new').onclick = () => ask('Start a new boss', ['Empty boss', 'Removes the files you added too', () => { clearFiles(); replaceBoss(emptyBoss(), 'Started a new boss.'); }]);
  $('open').onclick = () => ask('Open a boss', ['From your computer', 'A .cfg file made for Rewrite, or a .zip with the whole boss', pick],
    ...examples.map(x => [x.name, x.about, async () => openConfig(await example(x.file), x.file)]));
  $('zip').onclick = download;
  $('copy').onclick = () => navigator.clipboard.writeText(exported()).then(() => toast('Copied the config.'), () => toast('Your browser refused to copy. Select the text instead.'));
  $('file').oninput = e => change(() => { app.boss.file = e.target.value; }, 'file');
  $('picker').onchange = async e => { const list = [...e.target.files].map(f => [f.name, f]); e.target.value = ''; await take(list).catch(fail); };

  const fail = e => toast(e.message);
  let depth = 0;
  const hasFiles = e => [...(e.dataTransfer?.types ?? [])].includes('Files');
  addEventListener('dragenter', e => { if (hasFiles(e)) { depth++; if (tab !== 'sounds') $('drop').hidden = false; } });
  addEventListener('dragleave', e => { if (hasFiles(e) && --depth <= 0) { depth = 0; $('drop').hidden = true; } });
  addEventListener('dragover', e => { if (hasFiles(e)) { e.preventDefault(); document.querySelectorAll('.event').forEach(x => x.classList.toggle('over', x.contains(e.target))); } });
  addEventListener('drop', async e => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    depth = 0;
    $('drop').hidden = true;
    const event = e.target.closest?.('[data-event]')?.dataset.event;
    try { await take(await collect(e.dataTransfer), event); } catch (x) { fail(x); }
  });
  addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.target.closest('dialog')) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); step(undo, redo); } else if (k === 'y' || k === 'z') { e.preventDefault(); step(redo, undo); }
  });
  go('boss');
  status();
}
start().catch(e => { document.querySelector('main').replaceChildren(el('p.fatal', {}, `The boss creator could not start: ${e.message}`)); });
