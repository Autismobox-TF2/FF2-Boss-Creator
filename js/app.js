import { $, el, fadeEnd, fill, icon, toast } from './dom.js';
import { parts, loadParts } from './parts.js';
import { emptyBoss, newId, newBlock, upgrade, readConfig, writeConfig, check, describe, emptySlots, slug, neededRelease, allSounds, soundFile, hasDamage, usualDamage, damageOf, setDamage, newWeapon } from './boss.js';
import { SOURCES, PICTURES } from './convert/kinds.js';
import { convertSounds } from './convert/sound.js';
import { fromOld, leftText } from './convert/old.js';
import { MOMENTS, MUSIC, VALUES, eventName, isMusic, momentOf, musicValue, newSound, setMusic, setValue, valueOf } from './sounds.js';
import { keepBar, lengthOf, makeBar, playButton, stop as stopSound } from './player.js';
import { fetchFile } from './get.js';
import { files, unpack, addFiles, findConfigs, collect, restoreFiles, removeFile, clearFiles, findFile } from './files.js';
import { initBlocks, drawBlocks, showBlocks, showTree } from './blocks.js';
import { hasTf2, loadIndex, loadPack, packsOf, CLASS_NAMES, classOf, classModel, classOfModel, classOfAnimations, allMoves, loadWeapons, loadSounds, knowsSound, hearSound, comesWithGame, loadNames, loadFirstPerson, handsModel, defaultBosses, loadWhole } from './tf2.js';
import { createViewer } from './viewer.js';
import { readMdl } from './mdl.js';
import { look as fileOf } from './materials.js';
import { isHands } from './anim.js';
import { evaluate } from './formula.js';
import { writeKV, parseKV, get, find } from './keyvalues.js';
import { writeZip } from './zip.js';

const KEY = 'ff2-boss-creator', GUIDED = 'ff2-boss-creator-guide', SEEN = 'ff2-boss-creator-notes', QUIET = 'ff2-boss-creator-quiet';
const SITE = 'https://bosscreator.autismobox.com/';
const app = { boss: null, change, undo: () => step(undo, redo), soundInput, lengthReset, soundAdder, soundLine, confirm, reveal, solver, checks, eventName, files: () => [...files.keys()] };
let opened = []; // what is wrong with the text of the config that was just opened, until the first change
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
  opened = [];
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
  opened = [];
  store(JSON.stringify(boss));
  status();
  draw();
}
// How many bones and vertices the models among the files have, from the first bytes of the .mdl and .vvd
function counts() {
  const out = new Map(), at = (data, p) => (data?.length >= p + 4 ? new DataView(data.buffer, data.byteOffset).getInt32(p, true) : 0);
  for (const [f, data] of files) if (/\.mdl$/i.test(f)) out.set(f, { bones: at(data, 156), vertices: at(findFile(`${f.slice(0, -4)}.vvd`), 16) });
  return out;
}
function checks() { return [...check(app.boss, [...files.keys()], comesWithGame, counts()), ...leftovers(), ...opened.map(text => ({ level: 'warn', text, tab: 'abilities', at: {} }))]; }
function status() {
  $('undo').disabled = !undo.length;
  $('redo').disabled = !redo.length;
  const bad = checks().filter(c => c.level === 'bad').length;
  if (tab === 'files') drawFiles();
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
const capital = t => t[0].toUpperCase() + t.slice(1);
const open = new Map(); // which parts of the form are folded in
const part = (name, ...inside) => el('details.part', { open: open.get(name) ?? true, ontoggle: e => open.set(name, e.target.open) }, el('summary', {}, name), el('div', {}, inside));
const flip = (id, label, on, put, hint) => el('label.switch', { title: hint }, el('input', { type: 'checkbox', role: 'switch', id, checked: on, onchange: e => put(e.target.checked) }), el('span', {}, label));
const truthy = v => /^(1|true)$/i.test(v ?? '');

// The default bosses come with their name in other languages, which FF2 shows before the plain name. A boss made from one gets a
// name of its own, so those go. The same name in another language goes along, and a translation that someone wrote stays
const defaultProps = [];
const LANGUAGES = { en: 'English', ru: 'Russian' };
const namesLeft = p => Object.keys(p).filter(k => /^name_/.test(k) && p[k] && defaultProps.some(d => d.name !== p.name && d[k] === p[k]));
function rename(boss, name) {
  const p = boss.props, before = p.name;
  p.name = name;
  for (const k of namesLeft(p)) delete p[k];
  for (const k of Object.keys(p)) if (/^name_/.test(k) && p[k] === before) p[k] = name;
  // Nor does it replace the default boss on the server
  if (defaultProps.some(d => d.file === boss.file && d.name !== name)) boss.file = '';
}
function leftovers() {
  const p = app.boss.props, from = defaultProps.find(d => d.description_en === p.description_en && d.name !== p.name);
  return [
    ...namesLeft(p).map(k => ({ level: 'warn', text: `Players with TF2 in ${LANGUAGES[k.slice(5)] ?? k.slice(5)} see the name "${p[k]}".`, tab: 'boss', at: { ids: [`f-${k}`] } })),
    ...(from ? [{ level: 'warn', text: `The description is still the one of ${from.name}.`, tab: 'boss', at: { ids: ['f-description_en'] } }] : []),
  ];
}

function drawForm() {
  const p = app.boss.props;
  const put = (k, v) => { change(() => { p[k] = v; }, k); };
  const text = (k, label, props = {}, after) => el('label', {}, label, el('input', { id: `f-${k}`, value: p[k] ?? '', spellcheck: false, ...props, oninput: e => { put(k, e.target.value); after?.(); } }));
  // A number or a formula, with what it comes to for three numbers of enemies
  const formula = (k, label, usual, unit, example) => {
    const out = el('output.three');
    const show = () => {
      try { fill(out, [8, 16, 24].map(n => el('span', {}, `${n} enemies: `, el('b', {}, `${Math.round(evaluate(p[k] || usual, n)).toLocaleString('en')} ${unit}`)))); } catch (e) { fill(out, el('span.error', {}, e.message)); }
    };
    show();
    const input = text(k, label, { placeholder: usual }, show);
    input.append(out);
    return [input, el('p', {}, 'Use ', el('code', {}, 'n'), ' to calculate with player numbers. For example, ', el('code', {}, `${example} * n`), ` means the ${label.toLowerCase()} goes up by ${example} for each player.`)];
  };
  const extraKeys = Object.keys(p).filter(k => /^(name|description)_/.test(k) && k !== 'description_en');

  const now = bossClass(), rages = truthy(p.ragefromdamage || '1');
  fill($('form'),
    part('Boss',
      el('label', {}, 'Name', el('input', { id: 'f-name', className: 'big', placeholder: 'Name your boss', value: p.name ?? '', spellcheck: false, oninput: e => {
        change(() => rename(app.boss, e.target.value), 'name');
        for (const k of extraKeys) { const box = $(`f-${k}`); if (box && p[k] == null) box.closest('label').remove(); else if (box) box.value = p[k]; }
      } })),
      el('fieldset.classes', {}, el('legend', {}, 'Class'), CLASSES.map(c => el('label', {}, el('input', { type: 'radio', name: 'class', id: `class-${c}`, value: c, checked: now === c, onchange: () => { put('class', c); drawModel(); } }), el('span', {}, capital(c))))),
      el('label', {}, 'Description', el('textarea', { id: 'f-description_en', rows: 5, value: (p.description_en ?? '').replace(/\\n/g, '\n'), oninput: e => put('description_en', e.target.value.replace(/\n/g, '\\n')) })),
      p.companion != null && text('companion', 'Companion', { title: 'The config of the boss that plays along', placeholder: 'No companion' }),
      extraKeys.map(k => text(k, `${capital(k.split('_')[0])} (${k.replace(/^[a-z]+_/, '')})`))),
    part('Health and rage',
      formula('health_formula', 'Health', '(((760.8 + n) * (n - 1)) ^ 1.0341) + 2046', 'hp', 750),
      flip('f-ragefromdamage', 'Gain rage from taking damage', rages, v => { put('ragefromdamage', v ? '' : '0'); drawForm(); $('f-ragefromdamage').focus(); }, 'Off means only abilities fill the rage meter, such as "Regenerate rage"'),
      rages && formula('ragedamage', 'Damage for a full rage meter', '1900', 'damage', 100),
      el('div.pair', {}, text('lives', 'Lives', { placeholder: '1', inputMode: 'numeric' }), text('ragemax', 'Highest rage', { placeholder: '100%', inputMode: 'numeric' }))),
    part('Movement and damage',
      el('div.pair', {}, text('maxspeed', 'Speed', { placeholder: '340', inputMode: 'numeric', title: 'A Scout has 400, a Heavy 230' }),
        el('label', {}, 'Rocket and sticky jumping', el('select', { id: 'f-knockback', onchange: e => put('knockback', e.target.value) }, ['Off', 'On, without self-damage', 'On, with self-damage'].map((t, n) => el('option', { value: n, selected: String(n) === (p.knockback || '0') }, t))))),
      damageBox('f-damage', () => app.boss.weapons.filter(hasDamage), 'Damage multiplier of all weapons'),
      flip('f-triple', 'Do normal damage with weapons', !truthy(p.triple), v => put('triple', v ? '0' : '1'), 'Off means triple damage against players, for hits of up to 160 damage'),
      // FF2 allows them when the config doesn't say
      flip('f-crits', 'Random critical hits', truthy(p.crits ?? '1'), v => put('crits', v ? '1' : '0')),
      flip('f-sound_block_vo', 'Mute the normal voice lines of the class', truthy(p.sound_block_vo), v => put('sound_block_vo', v ? '1' : '0'), 'The sounds you add still play')),
    part('Weapons',
      app.boss.weapons.map((w, n) => drawWeapon(w, n)),
      el('button', { type: 'button', id: 'add-weapon', onclick: () => { change(() => app.boss.weapons.push(newWeapon('tf_weapon_shovel', '6'))); drawForm(); drawModel(); } }, 'Add a weapon')),
    part('Model', drawLooks(text)),
  );
  modelInfo(info);
}

// The damage of one weapon, or of all of them. The other boxes and the attributes on the page follow
function damageBox(id, weapons, label) {
  const error = el('span.error');
  const box = el('input', { id, inputMode: 'decimal', spellcheck: false, oninput: () => {
    const l = weapons(), v = box.value.trim();
    error.textContent = '';
    if (v) try { evaluate(v, 8); } catch (x) { error.textContent = x.message; return; }
    change(() => l.forEach(w => setDamage(w, v)), id);
    showDamage(box);
  } });
  box.show = () => {
    const l = weapons(), all = [...new Set(l.map(damageOf))], usual = [...new Set(l.map(usualDamage))];
    box.value = all.length === 1 ? all[0] : '';
    box.disabled = !l.length;
    box.placeholder = !l.length ? 'The boss has no weapon' : all.length > 1 || usual.length > 1 ? 'Different for each weapon' : usual[0];
    error.textContent = '';
  };
  box.show();
  return el('label', {}, label, box, error);
}
function showDamage(except) {
  for (const box of document.querySelectorAll('#f-damage, .weapon-damage input')) if (box !== except) box.show();
  app.boss.weapons.forEach((w, n) => { const box = $(`w${n}-attributes`); if (box) box.value = attributesText(w); });
}
const attributesText = w => { const a = find(w.nodes, 'attributes'); return a?.c ? writeKV(a.c) : a?.v ?? ''; };

function drawLooks(text) {
  const look = (key, label, picture) => el('button.look', { type: 'button', ariaPressed: viewer.options[key], onclick: e => { const on = !viewer.options[key]; e.currentTarget.setAttribute('aria-pressed', on); viewer.set(key, on); } }, picture, label);
  const classes = el('select', { id: 'tf2-class', onchange: () => { const c = classes.value; classes.value = ''; if (c) wearClass(c); } }, el('option', { value: '' }, 'Choose a class'), Object.entries(CLASS_NAMES).map(([c, name]) => el('option', { value: c }, name)));
  return [
    el('label', {}, 'Model file', el('div.row', {}, text('model', '', { placeholder: 'The normal model of the class' }, drawModel).lastChild, el('button', { type: 'button', onclick: () => pick() }, 'Choose files'))),
    hasTf2() && el('p', {}, 'You can also drop in .fbx, .obj, .glb and other 3D models.'),
    hasTf2() && el('label', {}, 'Replace model with TF2 class', classes),
    el('div.views', {}, hasTf2() && look('height', 'Player height', el('img', { src: 'tf2/soldier.webp', alt: '' })), look('bones', 'Bones', icon('skeleton')), look('wire', 'Wireframe', icon('spider-web'))),
    el('div', { id: 'model-info' }),
  ];
}

function drawWeapon(w, n) {
  const key = k => `weapon${n}/${k}`;
  const put = (k, v) => change(() => {
    const at = find(w.nodes, k);
    if (at) { delete at.c; delete at.v; Array.isArray(v) ? (at.c = v) : (at.v = v); } else w.nodes.push(Array.isArray(v) ? { k, c: v } : { k, v });
  }, key(k));
  const a = find(w.nodes, 'attributes'), error = el('span.error'), name = el('summary', {}, w.name);
  if (hasTf2()) loadWeapons().then(list => { const x = weaponOf(w, list); if (x) name.textContent = x.name; });
  return el('details.weapon', { open: open.get(key('')) ?? n === 0, ontoggle: e => open.set(key(''), e.target.open), dataset: { weapon: n } }, name, el('div', {},
    hasTf2() && weaponPicker(w),
    el('p.no-swing', { dataset: { of: n } }),
    el('div.pair', {},
      el('label', {}, 'Item number', el('input', { id: `w${n}-index`, value: get(w.nodes, 'index', ''), inputMode: 'numeric', oninput: e => { put('index', e.target.value); holdWeapon(); } })),
      el('label', {}, 'Weapon class', el('input', { id: `w${n}-name`, value: w.name, spellcheck: false, oninput: e => { change(() => { w.name = e.target.value; }, key('name')); holdWeapon(); } }))),
    hasDamage(w) && el('div.weapon-damage', {}, damageBox(`w${n}-damage`, () => [w], 'Damage multiplier')),
    el('label', {}, 'Custom model', el('div.row', {}, el('input', { id: `w${n}-worldmodel`, value: get(w.nodes, 'worldmodel', ''), placeholder: 'The normal model of the weapon', spellcheck: false, oninput: e => { put('worldmodel', e.target.value); holdWeapon(); } }),
      el('button', { type: 'button', onclick: () => pick(n) }, 'Choose files'))),
    el('label', { title: 'Attribute number ; value. 2 ; 1.5 means 1.5 times the damage' }, 'Attributes', el('textarea', { id: `w${n}-attributes`, rows: a?.c ? 5 : 2, spellcheck: false, placeholder: '2 ; 1.5', value: attributesText(w), onchange: e => {
      const t = e.target.value.trim();
      try { put('attributes', /"/.test(t) ? parseKV(t) : t); error.textContent = ''; showDamage(); } catch (x) { error.textContent = x.message; }
    } }), error),
    flip(`w${n}-show`, 'Visible in the boss’s hands', truthy(get(w.nodes, 'show', '')), v => { put('show', String(v)); holdWeapon(); }),
    el('button', { type: 'button', onclick: () => { change(() => app.boss.weapons.splice(n, 1)); drawForm(); holdWeapon(); } }, 'Remove weapon')));
}

const weaponOf = (w, list) => list.find(i => String(i.index) === get(w.nodes, 'index', ''));
// Fills in the weapon from the list of TF2
function weaponPicker(w) {
  const pick = el('select', {}, el('option', { value: '' }, 'Choose a weapon'));
  loadWeapons().then(list => {
    const now = weaponOf(w, list);
    const groups = [['Melee', x => x.slot === 'melee'], ['Primary', x => x.slot === 'primary'], ['Secondary', x => x.slot === 'secondary'], ['Other', x => !['melee', 'primary', 'secondary'].includes(x.slot)]];
    pick.append(...groups.map(([label, fits]) => el('optgroup', { label }, list.filter(fits).sort((a, b) => a.name.localeCompare(b.name)).map(x => el('option', { value: x.index, selected: x === now }, x.name)))));
    pick.onchange = () => {
      const x = list.find(i => String(i.index) === pick.value);
      if (!x) return;
      change(() => {
        w.name = x.class;
        const at = find(w.nodes, 'index');
        if (at) at.v = String(x.index); else w.nodes.unshift({ k: 'index', v: String(x.index) });
      });
      drawForm();
      holdWeapon();
    };
  });
  return el('label', {}, 'Weapon', pick);
}
// Shotguns and weapons for all classes have another name for every class, as FF2 gives them
const SHARED = {
  saxxy: { scout: 'bat', pyro: 'fireaxe', heavy: 'fireaxe', demo: 'bottle', engineer: 'wrench', medic: 'bonesaw', sniper: 'club', spy: 'knife', soldier: 'shovel' },
  tf_weapon_shotgun: { pyro: 'shotgun_pyro', heavy: 'shotgun_hwg', engineer: 'shotgun_primary' },
};
const bossClass = () => classOf(app.boss.props.class), classNow = () => (bossClass() === 'demoman' ? 'demo' : bossClass());
// The attributes of a weapon that change its speed, as { fire: 0.5 }. FF2 leaves out those of the item itself, unless "preserve" is on
function speedsOf(w, item, rules) {
  const out = truthy(get(w.nodes, 'preserve', '')) ? { ...item?.speeds } : {}, a = find(w.nodes, 'attributes'), v = (a?.v ?? '').split(';').map(t => t.trim());
  const pairs = a?.c ? a.c.filter(n => n.v != null).map(n => [n.k, n.v]) : v.flatMap((t, n) => (n % 2 ? [] : [[t, v[n + 1]]]));
  for (const [k, x] of pairs) { const kind = rules.speeds[rules.names[k.toLowerCase()] ?? k], n = parseFloat(x); if (kind && n >= 0) out[kind] = (out[kind] ?? 1) * n; }
  return out;
}
// Why there is nothing to show when the class is not one of TF2's
const noClass = () => (bossClass() ? '' : app.boss.props.class ? `FF2 doesn’t know the class “${app.boss.props.class}”, so players keep the class they have.` : 'Choose a class.');
let arming = 0, firstWeapon = 0;
// Hands that someone dropped in can use the animations of any class
function borrowed(path) {
  try { return readMdl(findFile(path)).includes.flatMap(f => packsOf(f.replace(/_animations\.mdl$/i, '_arms.mdl'))); } catch { return []; }
}
// Some plugins give a boss hands of its own without a word about it in the config. Those are among the files, as a model with the
// moves of hands, or with those of a class of TF2 next to it
let handsOf = -1, dropped = '';
function droppedHands() {
  if (handsOf === version) return dropped;
  handsOf = version;
  const others = new Set([app.boss.props.model, ...app.boss.weapons.map(w => get(w.nodes, 'worldmodel', ''))].map(m => (m ?? '').toLowerCase()));
  const fits = path => { try { return !others.has(path.toLowerCase()) && !!findFile(`${path.slice(0, -4)}.vvd`) && (isHands(findFile(path)) || readMdl(findFile(path)).includes.some(f => /c_\w+_(arms|animations)\.mdl$/i.test(f))); } catch { return false; } };
  dropped = [...files.keys()].find(p => /\.mdl$/i.test(p) && fits(p)) ?? '';
  return dropped;
}
// Weapons that cover the screen with the hands of some classes. FF2 gives the boss the hands of the class that the weapon is from,
// as in ClearFirstPersonView in tf2items.sp of the engine: [weapon class, item numbers, classes of the boss, hands]
const CLEAR_VIEW = [
  ['tf_weapon_grenadelauncher', [19, 206, 1007, 15077, 15079, 15091, 15092, 15116, 15117, 15142, 15158], ['scout', 'soldier', 'pyro', 'heavy'], 'demo'],
  ['tf_weapon_cannon', [996], ['soldier', 'pyro', 'heavy'], 'demo'],
  ['tf_weapon_revolver', [61, 460, 525], ['soldier', 'pyro', 'heavy'], 'spy'],
  ['tf_weapon_fists', [43, 239, 331, 587, 656, 1084, 1184], ['engineer', 'demo'], 'heavy'],
];
const clearHands = (w, cls) => CLEAR_VIEW.find(([name, items, of]) => w?.name === name && items.includes(+get(w.nodes, 'index', '')) && of.includes(cls))?.[3] ?? cls;
// The hands only hold a custom model that has one of their bones, as in HasHandBone in core/firstperson.sp of the engine
const inHands = path => { try { return readMdl(fileOf(path)).bones.some(b => /^(weapon_bone|vm_weapon_bone|bip_hand)/i.test(b.name)); } catch { return false; } };
// Puts the hands of the boss in view, with the chosen weapon
async function armFirst() {
  if (!viewer.first?.on) return;
  const turn = ++arming, cls = classNow(), all = await loadWeapons(), list = app.boss.weapons.map((w, n) => ({ w, n })).filter(({ w }) => /^(tf_weapon_|saxxy)/.test(w.name));
  // Without hands of its own, so those of the boss before don't stay
  const empty = problem => { if (turn === arming && viewer.first.on) viewer.first.arm({ problem, cls, name: '', rules: {}, speeds: {} }); };
  if (!cls) { $('first-weapon-box').hidden = true; empty(noClass()); return; }
  const rules = await loadFirstPerson().catch(() => null);
  if (turn !== arming) return;
  if (!rules) { empty('The hands of TF2 did not load. Try again later.'); return; }
  const { w, n } = list.find(x => x.n === firstWeapon) ?? list[0] ?? {}, x = w && weaponOf(w, all), item = x && rules.items[x.index];
  fill($('first-weapon'), list.map(o => el('option', { value: o.n, selected: o.n === n }, weaponOf(o.w, all)?.name ?? o.w.name)));
  $('first-weapon-box').hidden = list.length < 2;
  const speeds = w ? speedsOf(w, item, rules) : {}, shared = w && Object.entries(SHARED).find(([k]) => (k === 'saxxy' ? w.name.startsWith(k) : w.name === k))?.[1];
  const name = !w ? '' : shared ? `tf_weapon_${shared[cls] ?? 'shotgun_soldier'}` : w.name;
  const other = app.boss.scripts.flatMap(s => s.blocks).find(b => b.name === 'special_arms' && b.values.model && (!b.values.classname || b.values.classname === name))?.values.model || droppedHands();
  const own = other && (findFile(other) || packsOf(other).length) ? other : '', arms = clearHands(w, cls), hands = own || handsModel(speeds.gunslinger ? 'gunslinger' : arms), normal = item?.none ? '' : [item?.models?.[cls], x?.model].find(m => m && packsOf(m).length) ?? '';
  // FF2 only uses the custom model of a weapon that others can see
  const custom = w && truthy(get(w.nodes, 'show', '')) ? get(w.nodes, 'worldmodel', '') : '';
  // Hands of another class bring their own moves
  if (!await fetchPacks([`hands/${cls}`, `hands/${arms}`, ...(speeds.gunslinger ? ['hands/engineer', 'hands/gunslinger'] : []), ...packsOf(own), ...borrowed(own), ...packsOf(normal), ...(custom && !findFile(custom) ? packsOf(custom) : [])])) { empty('The hands of TF2 did not load. Try again later.'); return; }
  if (turn !== arming || !viewer.first.on) return;
  // Old first-person models have the hands and the weapon in one, so there FF2 leaves the normal weapon.
  // Those of the boss count before their files are here
  const problem = !custom ? '' : /\/v_/i.test(other || hands) ? 'hands' : !fileOf(custom) ? 'missing' : inHands(custom) ? '' : 'bone', held = !!custom && !problem;
  viewer.first.arm({
    hands, weapon: held ? custom : normal, held, customSkin: +get(w?.nodes ?? [], 'skin', '') || 0, cls, name, item: item || undefined, slot: x?.slot, speeds, skin: $('skin-box').hidden || +$('skin').value === 1 ? 1 : 0, crits: truthy(app.boss.props.crits ?? '1'),
    rules: rules.classes[name] ?? { role: 'melee' }, custom: problem, arms: !!other && !own, own: !!findFile(own), version,
  });
}
let listOpen = false; // the list of animations is open
function firstInfo({ moves, chosen, note, play, playing }) {
  // The list follows what the hands do, but not while people choose from it
  if (playing) { if (!listOpen) $('anim').value = playing; return; }
  if (play) $('play').click();
  $('anim-box').hidden = $('time-box').hidden = !moves.length;
  $('time').disabled = false;
  fill($('anim'), moves.map(m => el('option', { value: m.name, selected: m.name === chosen }, m.label)));
  $('view-hint').textContent = note;
  $('view-hint').className = '';
}
function showFirst(on) {
  if (!viewer.first) return;
  $('first').setAttribute('aria-pressed', on);
  $('first-box').hidden = !on;
  if (!on) $('first-weapon-box').hidden = true;
  viewer.first.show(on, classNow());
  modelInfo(info);
  armFirst();
}

// In first person, the Heavy's hands have no normal swing for melee weapons, only for fists and weapons that all classes share. Every other class has one
async function warnSwing() {
  const all = await loadWeapons();
  for (const p of document.querySelectorAll('.no-swing')) {
    const w = app.boss.weapons[p.dataset.of], x = w && weaponOf(w, all), kind = typeof x?.kind === 'object' ? x.kind.heavy ?? x.kind[''] : x?.kind;
    p.textContent = bossClass() === 'heavy' && kind === 'melee' && w.name !== 'tf_weapon_fists' ? 'In first person, a Heavy only swings this on a critical hit, because TF2 has no animation for normal hits. They still work. Fists and weapons for all classes, such as the Frying Pan, always swing.' : '';
  }
}
// Shows the first weapon that is visible in the boss's hands
let holding = 0;
async function holdWeapon() {
  armFirst();
  if (hasTf2()) warnSwing();
  const turn = ++holding, w = app.boss.weapons.find(x => truthy(get(x.nodes, 'show', '')));
  const x = w && hasTf2() ? weaponOf(w, await loadWeapons()) : null, custom = w && get(w.nodes, 'worldmodel', '');
  const path = custom && findFile(custom) ? custom : x?.model ?? '', cls = bossClass();
  if (!findFile(path)) await fetchPacks(packsOf(path));
  if (turn === holding) viewer.hold(path, typeof x?.kind === 'object' ? x.kind[cls] ?? x.kind[''] : x?.kind);
}

// Gets files of TF2 that the boss uses. Says so when that fails
async function fetchPacks(names) {
  try { await Promise.all(names.map(loadPack)); return true; } catch (e) { toast(`${e.message}.`); return false; }
}
function wearClass(name) {
  confirm(`Replace the model with the ${CLASS_NAMES[name]}?`, '', 'Replace', () => {
    change(() => { Object.assign(app.boss.props, { model: classModel(name), class: name === 'demo' ? 'demoman' : name }); });
    draw();
    toast(`The boss is a ${CLASS_NAMES[name]} now.`, 'Undo', () => step(undo, redo));
  });
}

// Without a model of its own, the boss looks like a normal player of its class
app.bossModel = () => { const cls = classNow(); return app.boss.props.model || (hasTf2() && cls ? classModel(cls) : ''); };
let drawn = 0, shown = '', info = null, version = 0;
async function drawModel() {
  const path = app.bossModel(), now = `${path}|${version}`;
  if (now === shown) { modelInfo(info); holdWeapon(); return; }
  shown = now;
  moves = [];
  const turn = ++drawn;
  if (!findFile(path)) await fetchPacks(packsOf(path));
  if (turn !== drawn) return;
  viewer.show(path);
  // Most models move with the animations of a class of TF2
  const more = hasTf2() ? [...new Set((info?.borrowed ?? []).map(classOfAnimations).filter(Boolean))] : [];
  if (more.length && await fetchPacks(more.map(c => `animations/${c}`)) && turn === drawn) viewer.show(path);
  if (turn !== drawn) return;
  holdWeapon();
  const all = await allMoves(info?.includes ?? []);
  if (turn === drawn) { moves = all; modelInfo(info); }
}
let moves = []; // all animations of TF2 that fit this model
// Those that the first list doesn't have, by kind
function otherMoves(anims) {
  const listed = new Set(anims.map(a => a.name.toLowerCase())), groups = {};
  for (const { groups: g } of moves) for (const [kind, names] of Object.entries(g)) (groups[kind] ??= new Set()), names.forEach(n => listed.has(n.toLowerCase()) || groups[kind].add(n));
  return ['Taunt', ...Object.keys(groups).filter(k => k !== 'Taunt')].filter(k => groups[k]?.size).map(k => el('optgroup', { label: k === 'Taunt' ? 'Taunts' : k }, [...groups[k]].map(n => el('option', { value: n, selected: n === info.anim }, n.replace(', ', ' ').replace('allclass', 'all classes').replaceAll('_', ' ')))));
}
// Gets the file with this animation first, when it isn't there yet
let picking = 0;
async function pickMove(name) {
  const turn = ++picking, model = drawn, has = moves.find(m => Object.values(m.groups).some(l => l.includes(name)));
  if (has && !info.has(name)) {
    $('view-hint').textContent = 'Loading the animation';
    if (!await fetchPacks([has.pack])) { if (turn === picking && model === drawn) modelInfo(info); return; }
    if (turn !== picking || model !== drawn) return;
    viewer.addMoves(has.file);
  }
  viewer.set('anim', name);
}
function modelInfo(i) {
  info = i;
  if (viewer.first?.on) { drawInfo(i); return; }
  const hint = $('view-hint'), path = app.boss.props.model;
  $('skin-box').hidden = !(i?.skins > 1);
  $('anim-box').hidden = $('time-box').hidden = !i?.anims?.length;
  if (!i?.anims?.length) fill($('anim')); else fill($('anim'), el('option', { value: '' }, 'Resting pose'), [['From the model', false], ['From TF2', true]].map(([label, tf2]) => { const l = i.anims.filter(a => a.tf2 === tf2).map(a => el('option', { value: a.name, selected: a.name === i.anim }, a.label)); return l.length > 0 && (i.anims.some(a => a.tf2 !== tf2) || moves.length ? el('optgroup', { label }, l) : l); }), otherMoves(i.anims));
  if (i?.skins > 1) fill($('skin'), [...Array(i.skins)].map((_, n) => el('option', { value: n, selected: n === i.skin }, i.skins === 2 ? ['RED', 'BLU'][n] : `Skin ${n + 1}`)));
  $('time').disabled = !i?.anim;
  hint.textContent = i?.error ?? (i?.unknown ? `The ${CLASS_NAMES[classNow()] ?? 'player'} has no animations for this weapon in TF2.` : !i && path && !findFile(path) && !packsOf(path).length ? 'Drop in the files of this model to see it.' : !i && !path ? noClass() : '');
  hint.className = i?.error ? 'error' : '';
  drawInfo(i);
}
function drawInfo(i) {
  const box = $('model-info');
  if (!box) return;
  if (!i || i.error) { fill(box); return; }
  const other = i.borrowed.filter(f => !classOfAnimations(f) && !/\/\w+_(user|workshop)_animations\.mdl$/i.test(f)); // those are more of TF2's own
  fill(box,
    i.parts.length > 1 && el('div.row', {}, 'Parts', i.parts.map(p => el('button', { type: 'button', ariaPressed: !p.hidden, onclick: () => viewer.set('part', p.n) }, p.name || `part ${p.n + 1}`))),
    i.mismatch && el('p.error', {}, 'The files come from different versions of the model. It may break in the game.'),
    i.missing.length > 0 && el('details', {}, el('summary', {}, `${i.missing.length} missing ${i.missing.length === 1 ? 'texture' : 'textures'}`), el('ul', {}, i.missing.map(m => el('li', {}, m)))),
    other.length > 0 && el('details', {}, el('summary', {}, 'Missing animations'), el('ul', {}, other.map(m => el('li', {}, m)))),
    el('dl', {}, [['Height', `${i.height} units`], ['Triangles', i.triangles.toLocaleString('en')], ['Bones', i.bones], ['Materials', i.materials]].map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, b)))));
}

// ---------- Sounds screen ----------

const canPlay = path => !!path && (!!findFile(soundFile(path)) || knowsSound(path));
// What the player needs of a sound: one of the files of this boss, or a copy of one of TF2
async function hear(path) {
  const data = findFile(soundFile(path)) ?? await hearSound(path), is = text => [...text].every((c, n) => data[n] === c.charCodeAt(0));
  return { data, type: is('RIFF') ? 'audio/wav' : is('\x1a\x45\xdf\xa3') ? 'audio/webm' : 'audio/mpeg' };
}
const secondsOf = path => lengthOf(path, hear).then(t => t && String(Math.ceil(t * 10) / 10));
// Puts the length of the song back after someone changed it. path() is the song at that moment
function lengthReset(path, put) {
  const button = el('button', { type: 'button', title: 'Back to the length of the song', dataset: { length: '' }, onclick: () => {
    const song = path();
    // Another song can be chosen while this one loads
    secondsOf(song).then(t => { if (path() !== song) return; if (t) put(t); else toast('The length of this song can\'t be read here.'); });
  } }, 'Reset');
  button.ready = () => { button.disabled = !canPlay(path()); };
  button.ready();
  return button;
}
// The box for a sound. put gets the path at every letter, and chosen(path) once there is a whole one
// chosen gets the path of a sound that can play here, and a function that finds out how many seconds it lasts
function soundInput(value, put, chosen = () => {}, blank = 'folder/sound.mp3') {
  const list = el('datalist', { id: `sounds-${Math.random().toString(36).slice(2)}` }, [...files.keys()].filter(f => f.startsWith('sound/')).map(f => el('option', { value: f.slice(6) })));
  const typed = () => input.value.trim().replace(/^sound\//, ''); // as it goes in the config
  const ready = () => { play.disabled = !canPlay(typed()); document.querySelectorAll('[data-length]').forEach(b => b.ready()); }, pick = path => chosen(path, () => secondsOf(path));
  const input = el('input', { value: value ?? '', ariaLabel: 'Sound file', placeholder: blank, spellcheck: false, oninput: () => { put(typed()); ready(); }, onchange: () => { if (canPlay(typed())) pick(typed()); } });
  input.setAttribute('list', list.id);
  const play = playButton(typed, hear);
  ready();
  if (hasTf2() && play.disabled) loadSounds().then(ready);
  const browse = hasTf2() && el('button', { type: 'button', title: 'Choose a sound from TF2', onclick: () => browseSounds(path => { input.value = path; put(path); ready(); status(); pick(path); }) }, 'From TF2');
  return el('span.sound', {}, input, play, browse, list);
}
// One sound of the boss with everything that belongs to it: when it plays, or the length and name of music. again() draws the sounds anew
function soundLine(s, again) {
  const at = () => `sound${app.boss.sounds.indexOf(s)}/${s.event}`, kind = VALUES[momentOf(s.event)], value = valueOf(s), music = isMusic(s.event);
  const setTime = t => { change(() => setMusic(s, 'time', t)); again(); }, time = (path, seconds) => music && seconds().then(t => { if (t && s.path === path) setTime(t); });
  return el('div.line', { dataset: { sound: s.path } }, momentOf(s.event) === 'voice' && lineSelect(s, again),
    soundInput(s.path, v => change(() => { s.path = v; }, at()), time),
    kind && el('label.note', {}, kind.label, el('select', { onchange: e => { change(() => setValue(s, e.target.value)); again(); } },
      !kind.options.some(o => o[0] === value) && el('option', { value, selected: true }, value || 'Choose'), kind.options.map(([v, text]) => el('option', { value: v, selected: v === value }, text)))),
    music && el('div.music', {}, Object.entries(MUSIC).map(([k, text]) => el('label.note', {}, text, el('input', { value: musicValue(s, k), inputMode: k === 'time' ? 'decimal' : 'text', placeholder: k === 'time' ? 'Plays once' : '', oninput: e => change(() => setMusic(s, k, e.target.value), `${at()}/${k}`) }), k === 'time' && lengthReset(() => s.path, setTime)))));
}

// Two ways to add a sound: with an empty box to fill in, or from the list of TF2. put gets the path
function soundAdder(put, label = 'Add a sound') {
  return el('div.row', {}, el('button', { type: 'button', onclick: () => put('') }, label), hasTf2() && el('button', { type: 'button', onclick: () => browseSounds(path => { put(path); status(); }) }, 'Add from TF2'));
}

// The sounds of TF2, by who or what makes them
const ofClass = (path, v) => new RegExp(`^vo/(\\w+/)*(${v}|taunt_${v.slice(0, v === 'demoman' ? 4 : undefined)})_`).test(path);
async function browseSounds(choose, kind = '', closed = () => {}) {
  const all = await loadSounds(), d = $('dialog');
  if (!all.length) { toast('The sounds of TF2 did not load. Try again later.'); return; }
  const voices = ['scout', 'soldier', 'pyro', 'demoman', 'heavy', 'engineer', 'medic', 'sniper', 'spy'];
  const groups = [['', 'Everything', () => true], ...voices.map(v => [v, v[0].toUpperCase() + v.slice(1), p => ofClass(p, v)]),
    ['mvm', 'Mann vs. Machine announcer', p => /^vo\/(mvm_|announcer_mvm)/.test(p)], ['announcer', 'Announcer', p => /^vo\/(\w+\/)*announcer_(?!mvm)/.test(p)], ['merasmus', 'Merasmus', p => p.startsWith('vo/halloween_merasmus/')],
    ['voices', 'Other voices', p => p.startsWith('vo/') && !/^vo\/(mvm_|(\w+\/)*announcer_|halloween_merasmus\/)/.test(p) && !voices.some(v => ofClass(p, v))], ['weapons', 'Weapons', p => p.startsWith('weapons/')], ['music', 'Music', p => /^music\/|^ui\/(gamestartup|\w*music)/.test(p)],
    ['ui', 'Interface', p => p.startsWith('ui/')], ['ambient', 'Surroundings', p => /^ambient/.test(p)], ['rest', 'Everything else', p => !/^(vo|weapons|ui|music|ambient(_mp3)?)\//.test(p)]];
  const search = el('input', { type: 'search', placeholder: 'Search, such as laugh or explode', ariaLabel: 'Search sounds' }), group = el('select', { ariaLabel: 'Kind of sound' }, groups.map(([v, t]) => el('option', { value: v, selected: v === kind }, t)));
  let most = 100;
  const more = el('button', { type: 'button', onclick: () => { most += 300; show(); } }, 'Show more');
  const list = el('ul.sounds'), count = el('p');
  const show = () => {
    const words = search.value.toLowerCase().split(/\s+/).filter(Boolean), fits = groups.find(g => g[0] === group.value)[2];
    const found = all.filter(p => fits(p) && words.every(w => p.includes(w)));
    // Normal voice lines before those of robots and special events
    if (voices.includes(group.value)) found.sort((a, b) => (a.split('/').length - b.split('/').length));
    count.textContent = `${found.length.toLocaleString('en')} ${found.length === 1 ? 'sound' : 'sounds'}`;
    more.hidden = found.length <= most;
    fill(list, found.slice(0, most).map(p => el('li', {}, playButton(() => p, hear, { title: null }), el('span', {}, p), el('button', { type: 'button', ariaLabel: `Use ${p}`, onclick: () => { stopSound(); d.close(); choose(p); } }, 'Use'))), el('li', {}, more));
  };
  search.oninput = group.onchange = () => { most = 100; show(); list.scrollTop = 0; };
  show();
  fill(d, el('h2', {}, 'Sounds from TF2'), el('div.pair', {}, search, group), count, list, el('button', { onclick: () => { d.close(); closed(); } }, 'Close'));
  d.classList.add('wide');
  keepBar(true, d);
  d.addEventListener('close', () => { stopSound(); d.classList.remove('wide'); keepBar(tab === 'sounds'); }, { once: true });
  d.showModal();
}

// Lines of a class that can play something else. The game looks for this text in the name of the line
const LINES = [['_pains', 'Is hurt'], ['_paincr', 'Dies'], ['_medic0', 'Calls for a Medic'], ['_laugh', 'Laughs'], ['_battlecry', 'Battle cry'], ['_domination', 'Dominates someone'], ['_revenge', 'Gets revenge'], ['_specialcompleted', 'Special kill'],
  ['_taunts', 'Taunts'], ['_autoonfire', 'Is on fire'], ['_cheers', 'Cheers'], ['_jeers', 'Jeers'], ['_positivevocal', 'Is pleased'], ['_negativevocal', 'Is annoyed'], ['_yes0', 'Yes'], ['_no0', 'No'], ['_thanks', 'Thanks'], ['_go0', 'Go go go'], ['_moveup', 'Move up'],
  ['_headleft', 'Go left'], ['_headright', 'Go right'], ['_helpme', 'Help'], ['_incoming0', 'Incoming'], ['_cloakedspy', 'Spy'], ['_sentryahead', 'Sentry ahead'], ['_need', 'Needs a building'], ['_activatecharge', 'Activate the charge'], ['_goodjob', 'Good job'], ['_niceshot', 'Nice shot'], ['_autodejectedtie', 'Stalemate']];
const REPLACED = ['catch_phrase', 'catch_replace'];
// Chooses which voice line a sound replaces. One line from the list of TF2 is possible too
function lineSelect(s, again) {
  const any = s.event === 'catch_phrase', known = LINES.some(l => l[0] === s.note);
  const put = (event, note) => { change(() => Object.assign(s, { event, note })); again(); };
  return el('select', { ariaLabel: 'Voice line that is replaced', onchange: e => {
    const v = e.target.value;
    if (v === 'one') browseSounds(path => put('catch_replace', path.replace(/^.*\/|\.\w+$/g, '')), bossClass(), again);
    else if (v) put(v === 'any' ? 'catch_phrase' : 'catch_replace', v === 'any' ? '' : v);
  } }, el('option', { value: 'any', selected: any }, 'Every other line'), !any && !known && el('option', { value: '', selected: true }, s.note || 'Choose a line'),
    LINES.map(([v, text]) => el('option', { value: v, selected: !any && v === s.note }, text)), hasTf2() && el('option', { value: 'one' }, 'One line from the list...'));
}

// The sounds of the rage are "Play a sound" cards in Abilities, so the two show the same
const rageBlocks = () => app.boss.scripts.filter(s => s.trigger === '0').flatMap(s => s.blocks.filter(b => b.sound));
function addSound(event, path) {
  const { boss } = app;
  if (event === 'rage') {
    const mine = rageBlocks()[0];
    let script = boss.scripts.find(s => s.trigger === '0');
    if (!script) boss.scripts.unshift(script = { id: newId(), trigger: '0', blocks: [] });
    if (mine) mine.sound.push(path); else script.blocks.push({ id: newId(), sound: [path] });
  } else boss.sounds.push(newSound(event === 'voice' ? 'catch_phrase' : event, path));
}
function removeRageSound(block, n) {
  block.sound.splice(n, 1);
  if (!block.sound.length) for (const s of app.boss.scripts) s.blocks = s.blocks.filter(b => b !== block);
}
function drawSounds() {
  const { boss } = app, known = new Set(Object.values(MOMENTS).flatMap(Object.keys)), others = [...new Set(boss.sounds.map(s => momentOf(s.event)).filter(e => !known.has(e)))];
  const remove = run => el('button.x', { title: 'Remove', onclick: () => { stopSound(); change(run); drawSounds(); } }, '×');
  const moment = event => {
    const rage = event === 'rage' ? rageBlocks().flatMap(b => b.sound.map((path, n) => el('div.line', { dataset: { sound: path } }, soundInput(path, v => change(() => { b.sound[n] = v; }, `${b.id}/${n}`)), remove(() => removeRageSound(b, n))))) : [];
    return el('div.event', { dataset: { event } }, el('h3', {}, eventName(event)), el('div', {}, rage,
      boss.sounds.filter(s => momentOf(s.event) === event).map(s => { const line = soundLine(s, drawSounds); line.append(remove(() => boss.sounds.splice(boss.sounds.indexOf(s), 1))); return line; }),
      soundAdder(path => {
        change(() => addSound(event, path));
        drawSounds();
        const input = [...document.querySelectorAll(`[data-event="${event}"] .sound input`)].at(-1);
        if (path) input?.onchange(); else input?.focus();
      }, 'Add')));
  };
  fill($('sounds'), el('div.events', {}, [...Object.entries(MOMENTS).map(([group, list]) => [group, Object.keys(list)]), ['Abilities', others]].filter(([, list]) => list.length).map(([group, list]) => [el('h2', {}, group), list.map(moment)])));
}

// ---------- Files screen ----------

// What went wrong with files stays on this page until people close it
function warnFiles(text) {
  const note = el('div.file-note', {}, el('span', {}, text), el('button.x', { title: 'Close', onclick: () => note.remove() }, '×'));
  $('file-notes').append(note);
}
function drawFiles() {
  const used = new Set(allSounds(app.boss).map(s => soundFile(s).toLowerCase())), size = n => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.ceil(n / 1e3)} KB`);
  const all = [...files].sort(([a], [b]) => a.localeCompare(b)), parts = bossParts();
  fill($('files-list'), el('p', {}, 'Drop models, materials, sounds, folders or zips anywhere on this page. They stay in this browser.'), el('div.row', {}, el('button.main', { onclick: () => pick() }, 'Choose files')),
    el('ul', {}, all.map(([path, data]) => el('li', { dataset: { file: path } }, el('span', {}, path), /^sound\//.test(path) && !used.has(path.toLowerCase()) ? 'Not used' : '', el('span', {}, size(data.length)), el('button.x', { title: `Remove ${path}`, onclick: () => { removeFile(path); version++; draw(); status(); } }, '×')))),
    parts.filter(b => b.whole.length).map(b => el('details.part', {}, el('summary', {}, `Files of ${b.name}, also in the download (${b.whole.length}, ${size(b.whole.reduce((n, [, s]) => n + s, 0))})`), el('ul', {}, b.whole.map(([path, s]) => el('li', {}, el('span', {}, path), el('span', {}, size(s))))))));
}

// ---------- Export screen ----------

const originals = new Map(); // the config of a default boss as this site writes it -> as the engine has it
const unchanged = () => (files.size ? undefined : originals.get(writeConfig(app.boss, [])));
const namesOf = p => [p, p.replace(/(\.dx90)?\.\w+$/, '')]; // a "download" part has the file, or its name for a model or material
// The files of the default bosses that this boss uses, without those that a dropped file replaces. A boss that asks for all files of
// a default boss was made from it, so what it no longer uses is left over. Any other boss keeps what it asks for
function bossParts() {
  const text = writeConfig({ ...app.boss, downloads: [] }, []).toLowerCase().replace(/\\/g, '/'), whole = unchanged(), asked = new Set(app.boss.downloads.map(n => n.k.toLowerCase().replace(/\\/g, '/')));
  return defaultBosses().map(b => {
    const model = !!b.model && text.includes(b.model), all = whole && model, asks = p => namesOf(p).some(n => asked.has(n)), made = b.whole.every(([p]) => asks(p));
    // Some files are not for the model of the boss, but for something else that the config names
    const uses = ([p, , of]) => all || (p.startsWith('sound/') ? text.includes(`${p.slice(6)}"`) : of ? text.includes(of) : model) || (!made && asks(p)), mine = b.whole.filter(([p]) => !findFile(p));
    return { ...b, whole: mine.filter(uses), left: made ? mine.filter(f => !uses(f)).map(([p]) => p) : [] };
  });
}
// An unchanged default boss stays exactly as the engine has it
function exported() {
  const same = unchanged();
  if (same) return same;
  const parts = bossParts(), used = [...parts.flatMap(b => b.whole.map(([p]) => p)), ...files.keys()], left = new Set(parts.flatMap(b => b.left.flatMap(namesOf)));
  for (const p of used) namesOf(p.toLowerCase()).forEach(n => left.delete(n));
  return writeConfig({ ...app.boss, downloads: app.boss.downloads.filter(n => !left.has(n.k.toLowerCase().replace(/\\/g, '/'))) }, [...files.keys(), ...parts.flatMap(b => b.whole.map(([p]) => p))]);
}
function drawExport() {
  const problems = checks(), name = slug(app.boss);
  fill($('checks'), problems.length ? problems.map(c => el(`li.${c.level}`, {}, el('span', {}, c.text), solver(c), Object.keys(c.at).length > 0 && el('button', { onclick: () => reveal(c) }, 'Show'))) : el('li.good', {}, 'No problems found. Test the boss on a server before you share it.'));
  const release = neededRelease(app.boss);
  $('release').textContent = release ? `The server needs FF2: Overtime ${release} or newer. Older ones skip some of its abilities or settings.` : '';
  if (document.activeElement !== $('file')) $('file').value = app.boss.file || name;
  $('listname').textContent = `"${name}" ""`;
}
// Does what fixes a warning, such as adding the card that is missing
function solver(c) {
  return c.solve && el('button.solve', { type: 'button', onclick: () => {
    let card;
    change(() => { card = c.solve(); });
    drawBlocks();
    if (tab === 'abilities') reveal({ at: { blocks: [card.id] } });
    toast(`Solved with "${describe(card, app.boss)}"`);
  } }, 'Solve');
}
// Goes to what a check is about, and marks it until the next click
function reveal({ tab: where, at }) {
  if (where) go(where);
  if (!Object.keys(at).length) return;
  const all = (attribute, names) => [...document.querySelectorAll(`[data-${attribute}]`)].filter(e => names.includes(e.dataset[attribute]));
  const found = at.ids ? at.ids.map($) : at.blocks ? (showBlocks(at.blocks), all('id', at.blocks)) : at.script ? [...all('trigger', [at.script]), ...all('script', [at.script])] : at.sounds ? all('sound', at.sounds) : all('file', at.files);
  for (const e of found.filter(Boolean)) {
    for (let d = e.closest('details'); d; d = d.parentElement?.closest('details')) d.open = true;
    e.classList.add('marked');
  }
  const first = found.find(Boolean);
  if (!first) return;
  first.scrollIntoView({ block: 'center' });
  (first.matches('input,textarea,button') ? first : first.querySelector('input,button,[tabindex]') ?? first).focus({ preventScroll: true });
  setTimeout(() => addEventListener('pointerdown', () => document.querySelectorAll('.marked').forEach(e => e.classList.remove('marked')), { once: true }));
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
    { path: `addons/sourcemod/configs/freak_fortress_2/${name}.cfg`, data: exported() },
    ...[...files].map(([path, data]) => ({ path, data })),
  ];
  $('zip').disabled = true;
  $('saved').textContent = 'Making the zip…';
  try {
    for (const b of bossParts().filter(x => x.whole.length)) { const all = await loadWhole(b); enc.push(...b.whole.map(([path]) => ({ path, data: all.get(path) }))); }
    await save(`${name}.zip`, await writeZip(enc.map(f => ({ ...f, path: `${name}/${f.path}` }))));
    $('saved').textContent = `${name}.zip, ${enc.length} files`;
  } catch (e) { $('saved').textContent = `The download did not start: ${e.message ?? e}. Copy the config instead.`; }
  $('zip').disabled = false;
}

// ---------- Opening and adding files ----------

// Says what went wrong with files: on the Files page until people close it, and for a moment on the other pages
function failed(text, pasted = false) {
  if (!pasted) warnFiles(text);
  if (pasted || tab !== 'files') toast(text); else $('toast').hidden = true;
}

// more is for when it fails, also for when it works
function openConfig(text, name, more = '', also = '') {
  const warned = also && tab === 'files';
  try {
    const past = fromOld(text), boss = readConfig(past?.text ?? text, name), called = boss.props.name || name || 'the boss', without = new Set(past?.lost.filter(([, plugin]) => plugin).map(([ability]) => ability)).size;
    replaceBoss(boss, `${past?.old ? `Converted ${called} from an older Freak Fortress 2.${without ? ` ${without} of its abilities ${without === 1 ? 'has' : 'have'} no card here, see the warnings.` : ''}` : `Opened ${called}.`}${warned ? '' : also}`);
    if (also) warnFiles(also.trim());
    opened = [...emptySlots(past?.text ?? text), leftText(past?.left ?? [])].filter(Boolean);
    $('hello').hidden = true;
    draw();
    status();
    return true;
  } catch (e) { failed(`${name}: ${e.message}.${more}`, !name); return false; }
}

async function take(found, { event, weapon } = {}) {
  toast('Reading files…');
  let { list, skipped } = await unpack(found);
  const made = await convert(list, weapon);
  if (made) {
    if (!made.files.length) { $('toast').hidden = true; return; }
    list = [...list.filter(([p]) => !made.used(p)), ...made.files];
  }
  const heard = await convertSounds(list, toast), { converted, kept } = heard, few = names => `${names.slice(0, 2).join(', ')}${names.length > 2 ? ` and ${names.length - 2} more` : ''}`;
  const silent = kept.length ? ` This browser can't convert ${few(kept)}, so TF2 may not play ${kept.length === 1 ? 'it' : 'them'}.` : '', left = names => (names.length ? ` Skipped ${few(names)}.` : '');
  list = heard.list;
  skipped.push(...heard.skipped);
  const configs = findConfigs(list), config = configs.length > 1 ? await choose(configs) : configs[0];
  if (configs.length && !config) { $('toast').hidden = true; return; }
  const { added, ...more } = addFiles(list, slug(app.boss));
  skipped = [...skipped, ...more.skipped];
  const opened = config && openConfig(config.text, config.name, added.length ? ' Its files were added to the open boss.' : '', left(heard.skipped) + silent);
  const mdl = added.filter(p => /\.mdl$/i.test(p)), sounds = added.filter(p => p.startsWith('sound/'));
  // Files that came with a config are already named in it
  if (opened && added.length) for (const p of [...files.keys()]) if (!added.includes(p)) removeFile(p);
  if (added.length) version++;
  if (!opened && added.length) change(() => {
    if (made) made.put();
    else if (mdl.length) {
      // Files with only animations have no .vvd next to them
      const shape = mdl.filter(p => findFile(`${p.slice(0, -4)}.vvd`)), size = p => files.get(p).length;
      const model = (shape.length ? shape : mdl).sort((a, b) => size(b) - size(a))[0], w = app.boss.weapons[weapon];
      if (w) setWeaponModel(w, model); else app.boss.props.model = model;
    }
    if (event) for (const s of sounds) addSound(event, s.slice(6));
  });
  draw();
  status();
  const problem = left(skipped) + silent, tell = problem || !added.length ? failed : toast;
  if (!opened && !config) tell([
    added.length ? `Added ${added.length} ${added.length === 1 ? 'file' : 'files'}.` : 'There was nothing in there that a boss uses.',
    converted ? ` Converted ${converted} ${converted === 1 ? 'sound' : 'sounds'}.` : '',
    problem,
  ].join(''));
}
// One of the bosses in a download, or nothing
function choose(configs) {
  return new Promise(done => {
    const nameOf = c => { try { return readConfig(fromOld(c.text)?.text ?? c.text).props.name || c.name; } catch { return c.name; } };
    ask('Which boss do you want to open?', ...configs.map(c => [nameOf(c), c.name, () => done(c)]));
    $('dialog').addEventListener('close', () => done(null), { once: true }); // after the choice, if there was one
  });
}
// Models from other programs become models of TF2. Returns null when there are none
async function convert(list, weapon) {
  if (!list.some(([p]) => SOURCES.test(p)) || list.some(([p]) => /\.mdl$/i.test(p))) return null;
  if (!hasTf2()) throw new Error('This copy of the site can only open .mdl models, because the files of TF2 are not here');
  const { convertModel } = await import('./convert/dialog.js'), sources = list.filter(([p]) => SOURCES.test(p)), all = await loadWeapons(), made = [];
  const uses = app.boss.weapons.map((w, n) => ({ n, name: weaponOf(w, all)?.name ?? w.name, kind: weaponOf(w, all)?.kind }));
  for (const source of sources) {
    const m = await convertModel(source, list.filter(x => x !== source), { weapon, weapons: uses, cls: classNow() || 'scout', slug: slug(app.boss) });
    if (m) made.push(m);
  }
  return {
    files: made.flatMap(m => m.files),
    used: p => SOURCES.test(p) || PICTURES.test(p) || /\.(mtl|bin)$/i.test(p),
    put: () => made.forEach(m => {
      if (m.use === 'boss') Object.assign(app.boss.props, { model: m.path, class: m.cls === 'demo' ? 'demoman' : m.cls });
      else if (m.use !== 'thing') setWeaponModel(app.boss.weapons[m.use], m.path);
    }),
  };
}
function setWeaponModel(w, model) { for (const [k, v] of [['worldmodel', model], ['show', 'true']]) { const at = find(w.nodes, k); if (at) at.v = v; else w.nodes.push({ k, v }); } }

let pickFor;
// For the boss, or for one of its weapons
function pick(weapon) { pickFor = weapon; $('picker').click(); }

// Cancel and the thing to do, next to each other
function confirm(title, text, action, run) {
  const d = $('dialog');
  fill(d, el('h2', {}, title), text && el('p', {}, text), el('div.two', {}, el('button', { onclick: () => d.close() }, 'Cancel'), el('button.main', { onclick: () => { d.close(); run(); } }, action)));
  d.showModal();
}
function ask(title, ...buttons) {
  const d = $('dialog');
  // A long list goes in two columns, so it fits on the screen
  d.classList.toggle('many', buttons.length > 6);
  d.addEventListener('close', () => d.classList.remove('many'), { once: true });
  fill(d, el('h2', {}, title), el('div.choices', {}, buttons.map(([text, help, run]) => el('button.choice', { onclick: () => { d.close(); run(); } }, el('b', {}, text), help))), el('button', { onclick: () => d.close() }, 'Cancel'));
  d.showModal();
}
const example = file => fetchFile(`examples/${file}`).then(r => (r.ok ? r.text() : Promise.reject(new Error('The example did not load'))));

// ---------- Changelog ----------

// CHANGELOG.md has "## Version 1.2026.12.28" and then lines with "- ", the newest first
async function initChangelog() {
  const text = await fetchFile('CHANGELOG.md').then(r => (r.ok ? r.text() : '')), versions = [];
  for (const line of text.split(/\r?\n/)) {
    const name = /^## (Version .*)/.exec(line)?.[1];
    if (name) versions.push({ name, lines: [] }); else if (line.startsWith('- ')) versions.at(-1)?.lines.push(line.slice(2).replace(/\[([^\]]*)\]\([^)]*\)|`/g, '$1'));
  }
  if (!versions.length) return;
  const b = $('version'), d = $('dialog'), now = JSON.stringify(versions), get = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const put = (key, value) => { try { localStorage.setItem(key, value); } catch { /* forgotten when the page closes */ } };
  let seen = get(SEEN) === now, wanted = get(QUIET) !== '1';
  const mark = el('b', {}, '!'), show = () => { mark.hidden = seen || !wanted; };
  fill(b, versions[0].name, mark);
  show();
  b.hidden = false;
  b.onclick = () => {
    seen = true;
    put(SEEN, now);
    show();
    const list = el('div', { id: 'changelog', tabIndex: 0, autofocus: true }, versions.map(v => [el('h3', {}, v.name), el('ul', {}, v.lines.map(l => el('li', {}, l)))]));
    // The last two rows fade out while there is more below them
    const fade = () => fadeEnd(list);
    list.onscroll = fade;
    new ResizeObserver(fade).observe(list);
    fill(d, el('div.top', {}, el('h2', {}, 'What is new'), flip('notify', 'Update notifications', wanted, on => { wanted = on; put(QUIET, on ? '' : '1'); show(); })), list, el('button.x', { title: 'Close', onclick: () => d.close() }, '×'));
    d.classList.add('wide', 'notes');
    d.addEventListener('close', () => d.classList.remove('wide', 'notes'), { once: true });
    d.showModal();
  };
}

// ---------- Pasting and links ----------

function pasteConfig() {
  const d = $('dialog'), box = el('textarea', { rows: 14, spellcheck: false, ariaLabel: 'Config', placeholder: '"character"\n{\n\t"name"  "Saxton Hale"\n}' });
  fill(d, el('h2', {}, 'Paste a config'), box, el('div.two', {}, el('button', { onclick: () => d.close() }, 'Cancel'), el('button.main', { onclick: () => { if (openConfig(box.value, '')) d.close(); } }, 'Open')));
  d.showModal();
  box.focus();
}

// The whole boss in a link: #config= with the text as it is, or #config64= with base64url, compressed or not
const stream = async (bytes, by) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(by)).arrayBuffer());
async function makeLink() {
  const bytes = await stream(new TextEncoder().encode(exported()), new CompressionStream('deflate'));
  return `${globalThis.claude ? SITE : location.href.split('#')[0]}#config64=${btoa(Array.from(bytes, b => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}
async function readLink() {
  const [, kind, data] = /^#(config|config64)=(.+)$/s.exec(location.hash) ?? [];
  if (!data) return;
  history.replaceState(null, '', location.pathname + location.search); // so that a reload keeps later changes
  let text;
  try {
    if (kind === 'config') text = decodeURIComponent(data);
    else {
      let bytes = Uint8Array.from(atob(decodeURIComponent(data).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      if (bytes[0] === 0x78) bytes = await stream(bytes, new DecompressionStream('deflate'));
      text = new TextDecoder().decode(bytes);
    }
    const name = readConfig(fromOld(text)?.text ?? text).props.name || 'this boss';
    confirm(`Open ${name}?`, 'The link has a boss in it. It replaces the one you have open. Look it over before you put it on a server.', 'Open', () => openConfig(text, ''));
    waiting = name;
    $('dialog').addEventListener('close', () => { waiting = ''; }, { once: true });
  } catch (e) { toast(`The boss in this link does not open: ${e.message}. Paste the config instead.`); }
}

// The same for assistants that run scripts on the page, and as tools in browsers with WebMCP
let waiting = ''; // the name of a boss in a link, until someone opens it or not
const texts = () => [...(waiting ? [`${waiting} from the link is not open yet. Press Open in the question on the page. These warnings are about the boss that is open now.`] : []), ...checks().map(c => c.text)];
function offerTools() {
  const open = text => { readConfig(fromOld(text)?.text ?? text); openConfig(text, ''); return texts(); }; // the first one throws when the text is wrong
  globalThis.bossCreator = { open, config: exported, warnings: texts };
  const tool = (name, description, properties, execute, readOnlyHint) => document.modelContext?.registerTool({
    name, description, inputSchema: { type: 'object', properties, required: Object.keys(properties) }, annotations: { readOnlyHint },
    execute: async x => ({ content: [{ type: 'text', text: execute(x) }] }),
  })?.catch?.(() => { /* only a help */ });
  const list = l => l.join('\n') || 'No warnings';
  try {
    tool('open_boss', 'Opens a Freak Fortress 2: Overtime boss config on this page, in place of the open boss. Returns the warnings. llms.txt on this site explains the format', { config: { type: 'string', description: 'The whole config file' } }, x => list(open(x.config)), false);
    tool('get_boss', 'Returns the config of the open boss', {}, () => exported(), true);
    tool('get_warnings', 'Returns what is wrong with the open boss', {}, () => list(texts()), true);
  } catch { /* only a help */ }
}

// ---------- Page ----------

function go(name) {
  if (name !== tab) stopSound();
  tab = name;
  if (name !== 'boss') { $('hello').hidden = true; try { localStorage.setItem(GUIDED, '1'); } catch { /* shown again next time */ } }
  for (const b of document.querySelectorAll('[data-tab]')) {
    b.setAttribute('aria-selected', b.dataset.tab === name);
    $(b.dataset.tab).hidden = b.dataset.tab !== name;
  }
  keepBar(name === 'sounds');
  draw();
}
function draw() {
  $('title').hidden = !['abilities', 'sounds', 'files'].includes(tab);
  fill($('title'), icon('boss'), app.boss.props.name || 'Boss without a name');
  if (tab === 'boss') { drawForm(); drawModel(); holdWeapon(); }
  if (tab === 'abilities') drawBlocks();
  if (tab === 'sounds') drawSounds();
  if (tab === 'guide') drawGuide();
  if (tab === 'export') drawExport();
  if (tab === 'files') drawFiles();
}

// ---------- Guide screen ----------

// Who made what is on the site, in the words of README.md, which names the libraries and fonts too
function aboutSite() {
  const link = (href, text) => el('a', { href, target: '_blank', rel: 'noopener' }, text), repo = 'https://github.com/Autismobox-TF2/FF2-Boss-Creator';
  const section = (title, ...lines) => [el('h3', {}, title), ...lines.map(l => el('p', {}, l))];
  return el('div', { id: 'about' }, el('h2', {}, 'About this site'),
    el('p', {}, 'Everything stays on your device. Nothing is ever uploaded to a server.'),
    el('p', {}, 'The abilities come from ', link('https://github.com/Autismobox-TF2/Freak-Fortress-2-Overtime', 'Freak Fortress 2: Overtime'), ', which is based on ', link('https://github.com/Batfoxkid/Freak-Fortress-2-Rewrite', 'Freak Fortress 2 Rewrite'), ' by Batfoxkid and others.'),
    section('AI Disclaimer',
      'The code for this website is checked by humans, and generated with AI.'),
    section('Issues',
      ['Got an issue or suggestion? ', link(`${repo}/issues`, 'Create an issue'), '.']),
    section('License',
      ['The ', link(repo, 'source code'), ' is under the AGPL-3.0.'],
      ['The icons are from ', link('https://game-icons.net', 'game-icons.net'), ', made by Lorc, Delapouite and others, under ', link('https://creativecommons.org/licenses/by/3.0/', 'CC BY 3.0'), '.'],
      ['The model of Saxton Hale is by Maxxy, the voice by Druoxtheshredder.'],
      ['Everything from Team Fortress 2 was made by Valve, except for some weapons that community members made for the Steam Workshop. This project is not made by or connected to Valve.']));
}
function drawGuide() {
  const make = (name, values, mouths) => { const b = newBlock(parts.list.find(p => p.name === name)); Object.assign(b.values, values); for (const [m, l] of Object.entries(mouths ?? {})) b.mouths[m] = l; return b; };
  const tree = [make('rage_target_aim', { distance: '1000' }, { '': [make('rage_freeze', { duration: '3' })], miss_: [make('rage_daze', { duration: '2' })] })];
  const prompt = `Read ${SITE}llms.txt and make a Freak Fortress 2 boss with it: `;
  const step = (name, title, sign, ...text) => el('li', {}, el('h3', {}, icon(sign), title), ...text, el('button', { onclick: () => go(name) }, `Go to ${title}`));
  fill($('guide'), el('div', {}, el('h2', {}, 'How to make a boss'), el('p', {}, 'Saxton Hale is open the first time. Change him, or press New for an empty boss.'), el('ol', {},
    step('boss', 'Boss', 'crown', el('p', {}, 'Fill in the name, class, health and weapons. Drop a model on the page to see it move.')),
    step('abilities', 'Abilities', 'lightning-trio', el('p', {}, 'Drag cards from the bottom to a trigger. A card connected to another card happens after it. Click a card for its settings.'), showTree([{ trigger: '0', blocks: tree }]), el('p', {}, 'This rage freezes the enemy the boss looks at. If there is nobody, the other card happens.')),
    step('sounds', 'Sounds', 'sound-on', el('p', {}, 'Pick sounds from TF2 or drop in your own.')),
    step('export', 'Export', 'chest', el('p', {}, 'Fix what is on the list, then download the boss and put it on your server.')),
    el('li', {}, el('h3', {}, icon('talk'), 'With an AI assistant'), el('p', {}, 'Claude, ChatGPT and others can make a boss for you. Send them this and add what you want.'), el('textarea', { readOnly: true, rows: 2, ariaLabel: 'Text for an AI assistant', value: prompt }), el('button', { onclick: () => navigator.clipboard.writeText(prompt).then(() => toast('Copied the text.'), () => toast('Your browser refused to copy.')) }, 'Copy'), el('p', {}, 'Open their config with Open, then Paste a config.'))), aboutSite()));
}

async function start() {
  await loadParts();
  await loadIndex();
  await restoreFiles().catch(() => {});
  const examples = await fetchFile('examples/index.json').then(r => r.json()).catch(() => []);
  try { app.boss = upgrade(JSON.parse(localStorage.getItem(KEY))); } catch { /* start fresh */ }
  if (!app.boss?.scripts) app.boss = examples[0] ? readConfig(await example(examples[0].file), examples[0].file) : emptyBoss();

  await Promise.all(examples.map(x => example(x.file).then(text => { const boss = readConfig(text, x.file); originals.set(writeConfig(boss, []), text); defaultProps.push({ ...boss.props, file: boss.file }); }).catch(() => {})));

  makeBar();
  initBlocks(app);
  initChangelog().catch(() => {}); // the site works without it
  // Drawing the slider again for every picture costs more than moving the boss
  let moved = 0;
  viewer = createViewer($('view'), modelInfo, t => { const now = performance.now(); if (now - moved > 60) { moved = now; $('time').value = t; } }, firstInfo);
  if (new URLSearchParams(location.search).has('fps') && viewer.angle) import('./fps.js').then(m => m.showFps($('view'), viewer.angle));
  document.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => go(b.dataset.tab); });
  $('skin').onchange = e => (viewer.first?.on ? viewer.first.skin(+e.target.value) : viewer.set('skin', +e.target.value));
  $('anim').onpointerdown = () => { listOpen = true; };
  $('anim').onblur = () => { listOpen = false; };
  $('anim').onchange = e => { listOpen = false; (viewer.first?.on ? viewer.first.choose(e.target.value) : pickMove(e.target.value)); };
  $('first').hidden = !hasTf2() || !viewer.first;
  $('first').onclick = () => showFirst(!viewer.first.on);
  $('first-weapon').onchange = e => { firstWeapon = +e.target.value; armFirst(); };
  $('first-attack').onpointerdown = () => viewer.first.press(0, true);
  for (const e of ['pointerup', 'pointerleave', 'pointercancel']) $('first-attack').addEventListener(e, () => viewer.first?.press(0, false));
  $('first-attack').onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) viewer.first.press(0, true); };
  $('first-attack').onkeyup = $('first-attack').onblur = () => viewer.first?.press(0, false);
  $('first-reload').onclick = () => viewer.first.reload();
  for (const k of ['world', 'near']) $(`fov-${k}`).oninput = e => { viewer.first.fov[k] = +e.target.value; e.target.nextElementSibling.textContent = e.target.value; viewer.first.zoom(); };
  $('first-keys').textContent = matchMedia('(pointer: coarse)').matches ? 'Drag to look around. Tap to attack.' : 'Click to look around, then attack with the mouse. R to reload, F to inspect, Esc to stop.';
  const play = on => { viewer.set('paused', !on); fill($('play'), icon(on ? 'pause-button' : 'play-button')); $('play').setAttribute('aria-label', on ? 'Pause' : 'Play'); };
  play(!matchMedia('(prefers-reduced-motion: reduce)').matches);
  $('play').onclick = () => play(viewer.options.paused);
  $('time').oninput = () => { play(false); viewer.first?.on ? viewer.first.seek(+$('time').value) : viewer.seek(+$('time').value); };
  $('form').onsubmit = e => e.preventDefault();
  $('undo').onclick = () => step(undo, redo);
  $('redo').onclick = () => step(redo, undo);
  $('new').onclick = () => ask('Starting a new boss will remove your previous edits',
    ...examples.map(x => [x.name, x.about, () => example(x.file).then(text => { clearFiles(); version++; openConfig(text, x.file); }).catch(fail)]),
    ['Empty boss', 'Only health, speed and fists', () => { clearFiles(); version++; replaceBoss(emptyBoss(), 'Started a new boss.'); }]);
  $('hello-go').onclick = () => go('guide');
  $('hello-close').onclick = () => { $('hello').hidden = true; try { localStorage.setItem(GUIDED, '1'); } catch { /* shown again next time */ } };
  $('open').onclick = () => ask('Open a boss', ['From your computer', 'A config or a zip, also of an older Freak Fortress 2', () => pick()], ['Paste a config', 'Such as one from an AI assistant', pasteConfig],
    ...examples.map(x => [x.name, x.about, async () => openConfig(await example(x.file), x.file)]));
  $('zip').onclick = download;
  $('copy').onclick = () => navigator.clipboard.writeText(exported()).then(() => toast('Copied the config.'), () => toast('Your browser refused to copy.'));
  $('link').onclick = () => makeLink().then(l => navigator.clipboard.writeText(l)).then(() => toast('Copied a link that opens this boss. Your own files are not in it.'), () => toast('Your browser refused to copy.'));
  $('file').oninput = e => change(() => { app.boss.file = e.target.value; }, 'file');
  $('picker').onchange = async e => { const list = [...e.target.files].map(f => [f.name, f]); e.target.value = ''; await take(list, { weapon: pickFor }).catch(x => failed(x.message)); };

  const fail = e => toast(e.message);
  let depth = 0;
  const hasFiles = e => [...(e.dataTransfer?.types ?? [])].includes('Files');
  addEventListener('dragenter', e => { if (hasFiles(e)) { depth++; if (tab === 'export' || tab === 'abilities') $('drop').hidden = false; } });
  addEventListener('dragleave', e => { if (hasFiles(e) && --depth <= 0) { depth = 0; $('drop').hidden = true; } });
  addEventListener('dragover', e => { if (hasFiles(e)) { e.preventDefault(); document.querySelectorAll('.event, .weapon, .stage').forEach(x => x.classList.toggle('over', x.contains(e.target))); } });
  addEventListener('drop', async e => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    depth = 0;
    $('drop').hidden = true;
    const event = e.target.closest?.('[data-event]')?.dataset.event, weapon = e.target.closest?.('[data-weapon]')?.dataset.weapon;
    try { await take(await collect(e.dataTransfer), { event, weapon }); } catch (x) { failed(x.message); }
  });
  addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.target.closest('dialog')) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); step(undo, redo); } else if (k === 'y' || k === 'z') { e.preventDefault(); step(redo, undo); }
  });
  go('boss');
  status();
  try { $('hello').hidden = !!localStorage.getItem(GUIDED); } catch { /* no guide */ }
  // In the middle below the tab, which moves when something in the header gets another size
  const under = () => { const r = $('tab-guide').getBoundingClientRect(), middle = (r.left + r.right) / 2, w = $('hello').offsetWidth, left = Math.max(8, Math.min(middle - w / 2, document.documentElement.clientWidth - 8 - w)); $('hello').style.cssText = `top: ${r.bottom + 10}px; left: ${left}px; --tip: ${Math.min(middle - 8 - left, w - 24)}px`; };
  const sizes = new ResizeObserver(under);
  document.querySelectorAll('header, header > *, nav button').forEach(e => sizes.observe(e));
  addEventListener('resize', under);
  addEventListener('scroll', under, true);
  offerTools();
  addEventListener('hashchange', readLink);
  readLink();
  // The list of names is only for the warnings, so nothing waits for it
  await loadNames();
  if (tab === 'abilities' || tab === 'export') draw();
  status();
}
start().catch(e => { document.querySelector('main').replaceChildren(el('p.fatal', {}, `The boss creator could not start: ${e.message}`)); });
