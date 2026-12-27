// The settings of a card: what they are called, in what unit they are, and the boxes to fill them in.
// The names come from the descriptions in the engine's list, with data/setting-looks.json for those that need more.

import { el, fill } from './dom.js';
import { parseKV, writeKV } from './keyvalues.js';
import { hasTf2, loadWeapons } from './tf2.js';

export const BUTTONS = { M2: 'alt-fire', 'Alt-fire': 'alt-fire', Reload: 'reload', M3: 'special attack', 'Special attack': 'special attack', Jump: 'jump', Attack: 'attack', None: 'none' };
const CLASSES = [['scout', 'Scout'], ['soldier', 'Soldier'], ['pyro', 'Pyro'], ['demoman', 'Demoman'], ['heavy', 'Heavy'], ['engineer', 'Engineer'], ['medic', 'Medic'], ['sniper', 'Sniper'], ['spy', 'Spy']];
const WHO = ['boss', 'target', 'enemies', 'allies'];
let conditions = {};
export function setConditions(list) { conditions = list; }

const capital = t => t && t[0].toUpperCase() + t.slice(1);
const DECIMAL = /^-?\d*\.?\d+$/;

// ---------- Names and units ----------

// Values in brackets, such as "Gravity (1.0=Normal)", are a note about the number. Only a full list of them is a choice
function inlineNotes(text) {
  const notes = [];
  const rest = text.replace(/ ?\(([^()]*\d ?= ?[^()]*)\)/g, (_all, inside) => { for (const x of inside.split(/, (?=-?\d)/)) { const m = /^(-?[\d.]+) ?= ?(.*)$/.exec(x.trim()); if (m) notes.push([m[1], m[2]]); } return ''; });
  return { rest, notes };
}
const bits = o => o.length > 1 && o.every(([v]) => +v > 0 && (+v & (+v - 1)) === 0);

function unitOf(s, name, text) {
  if (!['number', 'formula'].includes(s.type)) return '';
  const all = `${name} ${text}`.toLowerCase(), first = text.toLowerCase().split('.')[0];
  if (/\b(in percent|percent)\b/.test(all)) return '%';
  if (/multiplier|chance|part of|fraction|times|amount|number|scale|gravity|transparency/.test(first)) return '';
  if (/\bduration\b|how long|respawn time|flight time/.test(first)) return 'seconds';
  if (/degrees|\bangle\b/.test(all)) return /per second/.test(first) ? 'degrees per second' : 'degrees';
  if (/speed|velocity/.test(first)) return +s.example >= 30 || +s.example === 0 ? 'units per second' : '';
  if (/^(max |min(imum)? |shortest |longest |initial |extra |total |attack |hold )?(duration|delay|cooldown|time|lifetime)\b|\b(duration|cooldown|delay|lifetime)$|^(time|delay|cooldown|duration) |\btime (to|between|before|until|without)\b/.test(first)) return 'seconds';
  if (/distance|radius|\breach\b|range|\bwidth\b|\bheight\b|length/.test(first) && !/ position/.test(first)) return 'units';
  return '';
}

// Turns a setting from the engine's list into what the page shows: label, hint, blank (what an empty box means), unit, type and options
export function prepareSetting(s, own, titleOf) {
  const over = typeof own === 'string' ? { t: own } : own ?? {}, out = { ...s };
  const { rest, notes } = inlineNotes(over.t ?? s.description ?? '');
  let text = rest.trim(), hints = [];
  const listed = /^\s*(?:\d+|-\d+)$/.test(String(s.options?.[0]?.value ?? '')) && !inlineNotes(s.description ?? '').notes.length ? s.options.map(o => [String(o.value), o.text]) : inlineNotes(s.description ?? '').notes;
  if (over.o) out.options = over.o.map(([value, t]) => ({ value, text: t }));
  else if (listed.length) out.options = listed.map(([value, t]) => ({ value: DECIMAL.test(value) ? String(+value) : value, text: t }));
  if (over.y) out.type = over.y;
  else if (over.o) out.type = s.type === 'flags' && bits(over.o) ? 'flags' : 'choice';
  else if (['choice', 'flags'].includes(s.type)) {
    const whole = listed.length > 1 && listed.every(([v]) => /^-?\d+$/.test(v));
    if (!whole) { out.type = 'number'; hints.push(...notes.map(([v, t]) => `${v} means ${t[0].toLowerCase()}${t.slice(1)}`)); } else out.type = s.type === 'flags' && bits(listed) ? 'flags' : 'choice';
  }
  if (!['choice', 'flags', 'suggest', 'class'].includes(out.type)) delete out.options;
  if (out.type === 'text' && /colou?r/i.test(s.name) && !/colors/.test(s.name)) out.type = 'color';
  if (/^(target )?(condition|without)$|^while$/.test(s.name)) out.type = 'condition';

  text = text.replace(/^(red ?[;,] ?green ?(?:[;,]|and) ?blue(?:(?: ?[;,]| and) ?alpha)?)(?= of|[.]|$)/i, 'Color');
  // "X if left blank" goes in the empty box
  text = text.replace(/(?:^|(?<=[.] ))([^.]*?) if left blank\b[^.]*(?:\.|$)/g, (_all, blank) => { out.blank = blank.replace(/^Uses (the )?/, '').trim(); return ''; }).trim();
  // Names of other settings and abilities become what the page calls them
  const named = t => t.replace(/"([\w ]+)"/g, (all, name) => titleOf(name) ?? all);
  if (out.blank) out.blank = capital(named(out.blank));
  if (!out.blank && s.name === 'distance' && !s.example) out.blank = 'No max range';
  text = named(text).replace(/ ?Can use "text_en"[^.]*\.?| ?Can use "\w+_en"[^.]*\.?/g, '').replace(/ ?\((?:Can be a formula|\w+ supported)\)/g, '').replace(/ Formulas supported\.?/, '').replace(/ if false\b/g, ' if off').replace(/, in degrees/g, '').replace(/ in (?:degrees|percent)\b/g, '');
  const range = /\(0(?:\.0)? ?(?:-|to) ?(\d+)(?:\.0)?\)/.exec(text);
  if (range) { text = text.replace(range[0], '').replace(/ +\./, '.'); hints.push(`0 to ${range[1]}`); }
  const [, first, more] = /^(.*?)(?:\.\s+(.*))?$/s.exec(text.replace(/\.$/, ''));
  out.label = capital(first.replace(/^If (to )?(?=\w)/, '').replace(/^they /, 'They ').replace(/\s+/g, ' ').trim()) || capital(s.name.replace(/_/g, ' '));
  if (more) hints.unshift(more.replace(/\.$/, ''));
  out.hint = hints.join('. ');
  out.unit = over.u ?? unitOf(out, s.name, over.t ?? s.description ?? '');
  if (over.n !== undefined) out.start = over.n;
  out.hidden = !!over.hide || s.type === 'slot';
  if (s.settings) out.settings = s.settings;
  return out;
}

// Settings that belong together become one box: who it is for, and the parts of a color
export function group(settings) {
  const out = [], has = n => settings.find(s => s.name === n);
  const who = WHO.map(has).filter(s => s?.type === 'boolean');
  const rgb = ['red', 'green', 'blue'].every(has);
  for (const s of settings) {
    if (who.length > 1 && who.includes(s)) { if (s === who[0]) out.push({ name: 'who', type: 'who', label: 'Who', hint: '', members: who }); continue; }
    if (rgb && ['red', 'green', 'blue', 'alpha'].includes(s.name)) { if (s.name === 'red') out.push({ ...s, type: 'color', members: ['red', 'green', 'blue', 'alpha'].map(has).filter(Boolean) }); continue; }
    if (s.type === 'weapon') { out.push({ ...s, members: [has('classname'), s] }); continue; }
    out.push(s);
  }
  return out;
}

// ---------- Boxes ----------

const same = (a, b) => a === b || (DECIMAL.test(a ?? '') && DECIMAL.test(b ?? '') && +a === +b);
const optionText = o => BUTTONS[o.text] ? capital(BUTTONS[o.text]) : o.text;
const UNIT_HELP = { units: 'A Soldier is 82 units tall', 'units per second': 'A Scout runs 400 units per second, a Heavy 230' };

export function shownValue(values, s) {
  const v = values[s.name];
  if (Array.isArray(v)) return 'a list';
  const o = s.options?.find(x => same(String(x.value), v ?? ''));
  if (o) return BUTTONS[o.text] ?? o.text;
  if (s.type === 'class') return CLASSES.find(c => c[0] === v)?.[1] ?? v ?? '…';
  if (s.type === 'conditions' || s.type === 'conditionlist') return v ? conditionNames(v, s.type === 'conditions') : 'nothing';
  if (s.type === 'model' && v) return v.replace(/^.*\/|\.mdl$/g, '');
  return (v || '…').replace(/^(-?\d+)\.0+$/, '$1');
}
const conditionNames = (v, pairs) => v.split(';').map(x => x.trim()).filter((x, n) => x && (!pairs || n % 2 === 0)).map(x => conditions[x] ?? x).join(', ');

// ---------- Titles ----------

const isOn = v => /^(true|1|yes|on)$/i.test(v ?? '');
const join = list => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);
const NAMES = { boss: 'the boss', target: 'the target', enemies: 'enemies', allies: 'allies' };

// Who a card is for, as FF2R reads it. Most fall back to their usual group when the config chooses nobody.
// The ones for several groups look at each group on its own
export function whoOf(settings, values) {
  const list = WHO.map(n => settings.find(s => s.name === n && s.type === 'boolean')).filter(Boolean), usual = list.filter(s => isOn(s.example));
  const any = list.some(s => isOn(values[s.name]));
  return list.filter(s => (usual.length < 2 && any ? isOn(values[s.name]) : values[s.name] ? isOn(values[s.name]) : usual.includes(s))).map(s => s.name);
}

// The title of a card in pieces: text, and { value } for what the settings fill in
export function titleBits(part, values) {
  // An empty distance has no limit, so it isn't mentioned
  const title = part.title.replace(/,? (?:up to|within) \{([^}]+)\}(?: units away| units)?/g, (all, name) => (values[name] ? all : ''));
  return title.split(/(\{[^}]+\})/).filter(Boolean).map(t => {
    if (t[0] !== '{') return t;
    const name = t.slice(1, -1), has = n => part.settings.find(s => s.name === n);
    if (name === 'who') { const on = whoOf(part.settings, values); return { value: on.length === 4 ? 'everyone' : join(on.map(n => NAMES[n])) || 'nobody' }; }
    if (name === 'each') return { value: join(WHO.filter(n => has(n) && values[n] && values[n] !== '0').map(n => `${n} ${shownValue(values, has(n))}`)) || 'nobody' };
    return has(name) ? { value: shownValue(values, has(name)) } : '';
  });
}
// The title without the values in it: "Freeze {who} for {duration} seconds" is "Freeze players"
export const shortTitle = title => title.replace('{who}', 'players').replace(/[,:]? ?(for|every|up to|after|to|within|with|by|of|under)? (exactly )?\{[^}]+\}( seconds| units away| units| lives| health| damage|%| times)?/g, '').replace(/\s+/g, ' ').replace(/[,: ]+$/, '').trim() || title.replace(/[{}]/g, '');

function conditionPicker(value, put, empty) {
  const known = Object.entries(conditions);
  return el('select', { onchange: e => put(e.target.value) }, el('option', { value: '' }, empty), value && !conditions[value] && el('option', { value, selected: true }, `Condition ${value}`), known.map(([n, t]) => el('option', { value: n, selected: n === value }, t)).sort((a, b) => a.textContent.localeCompare(b.textContent)));
}
// "33 ; 5.0 ; 28 ; 5.0", or without the seconds "33 ; 28"
function conditionEditor(value, put, timed) {
  const box = el('div.rows'), read = () => { const p = String(value ?? '').split(';').map(x => x.trim()).filter(Boolean), out = []; for (let n = 0; n < p.length; n += timed ? 2 : 1) out.push([p[n], p[n + 1] ?? '5']); return out; };
  const rows = read(), save = () => put(rows.map(r => (timed ? r.join(' ; ') : r[0])).join(' ; '));
  const draw = () => fill(box, rows.map((r, n) => el('div.row', {}, conditionPicker(r[0], v => { r[0] = v; if (!v) rows.splice(n, 1); save(); draw(); }, 'Remove'),
    timed && unitBox(el('input', { value: r[1], inputMode: 'decimal', ariaLabel: 'Seconds', oninput: e => { r[1] = e.target.value; save(); } }), 'seconds'),
    el('button.x', { type: 'button', title: 'Remove', onclick: () => { rows.splice(n, 1); save(); draw(); } }, '×'))),
  conditionPicker('', v => { if (v) { rows.push([v, '5.0']); save(); draw(); } }, rows.length ? 'Add another condition' : 'Add a condition'));
  draw();
  return box;
}

const hex = n => Math.max(0, Math.min(255, Math.round(+n || 0))).toString(16).padStart(2, '0');
// parts is [red, green, blue, alpha], alpha is left out when the ability has none
function colorEditor(parts, put, blank) {
  const now = parts ?? ['255', '255', '255', '255'], hasAlpha = now.length > 3;
  const send = c => { now.splice(0, 3, ...[1, 3, 5].map(n => String(parseInt(c.slice(n, n + 2), 16)))); put(now); };
  const pick = el('input', { type: 'color', value: `#${now.slice(0, 3).map(hex).join('')}`, ariaLabel: 'Color', oninput: e => send(e.target.value) });
  const alpha = hasAlpha && el('input', { type: 'range', min: 0, max: 100, value: Math.round(now[3] / 2.55), ariaLabel: 'How solid', title: 'How solid it is', oninput: e => { now[3] = String(Math.round(e.target.value * 2.55)); percent.textContent = `${e.target.value}%`; put(now); } });
  const percent = hasAlpha && el('span', {}, `${Math.round(now[3] / 2.55)}%`);
  if (parts) return el('div.row.color', {}, pick, alpha, percent, blank && el('button.x', { type: 'button', title: blank, onclick: () => put(null, true) }, '×'));
  return el('div.row.color', {}, el('button', { type: 'button', onclick: () => put(now, true) }, 'Choose a color'), blank);
}
const unitBox = (input, unit) => (unit ? el('span.unit', { title: UNIT_HELP[unit] }, input, el('span', {}, unit)) : input);

function sectionEditor(value, put) {
  const t = el('textarea', { rows: 6, spellcheck: false, value: Array.isArray(value) ? writeKV(value) : value ?? '', placeholder: '"name"  "value"' }), error = el('span.error');
  t.onchange = () => {
    const text = t.value.trim();
    try { put(text && /["{]/.test(text) ? parseKV(text) : text); error.textContent = ''; } catch (e) { error.textContent = e.message; }
  };
  return [t, error];
}

// The weapons of TF2 by name. Choosing one fills in the weapon class and the item number
function weaponEditor(values, s, put) {
  const pick = el('select', {}, el('option', { value: '' }, values[s.name] ? `Item ${values[s.name]}` : 'Choose a weapon'));
  loadWeapons().then(list => {
    pick.append(...list.map(x => el('option', { value: x.index, selected: String(x.index) === values[s.name] }, x.name)).sort((a, b) => a.textContent.localeCompare(b.textContent)));
    pick.onchange = () => { const x = list.find(i => String(i.index) === pick.value); if (x) put({ classname: x.class, [s.name]: String(x.index) }, true); };
  });
  return pick;
}

// One setting. change(edits, again, merge) gets the new values, null to remove one. again draws the settings anew
export function settingRow(values, s, change, files) {
  const v = values[s.name], put = (x, merge) => change({ [s.name]: x === '' ? null : x }, false, merge && s.name);
  const names = (s.members ?? [s]).filter(Boolean).map(m => m.name).join(', '), hint = s.hint && el('span.hint', {}, s.hint);
  const box = (...inside) => el('label', { title: names }, el('span', {}, s.label), ...inside, hint), set = (...inside) => el('fieldset', { title: names }, el('legend', {}, s.label), ...inside, hint);
  if (s.type === 'who') return set(el('div.chips', {}, s.members.map(m => el('label', {}, el('input', { type: 'checkbox', checked: whoOf(s.members, values).includes(m.name), onchange: e => { const on = whoOf(s.members, values); change(Object.fromEntries(s.members.map(x => [x.name, String(x === m ? e.target.checked : on.includes(x.name))]))); } }), el('span', {}, capital(m.name))))));
  if (s.type === 'section' || Array.isArray(v)) return box(sectionEditor(v, x => put(x)));
  if (s.type === 'boolean') return el('label.switch', { title: names }, el('input', { type: 'checkbox', role: 'switch', checked: /^(true|1|yes|on)$/i.test(v ?? s.default?.replace(/"/g, '') ?? s.example ?? ''), onchange: e => put(String(e.target.checked)) }), el('span', {}, s.label, hint));
  if (s.type === 'color') {
    const parts = s.members ? s.members.map(m => values[m.name] ?? '255') : v ? v.split(';').map(x => x.trim()) : null;
    return set(colorEditor(parts, (now, again) => change(s.members ? Object.fromEntries(s.members.map((m, n) => [m.name, now[n]])) : { [s.name]: now && now.join(' ; ') }, again, s.name), s.blank ?? (s.members || s.example ? '' : 'None')));
  }
  if (s.type === 'conditions' || s.type === 'conditionlist') return set(conditionEditor(v, x => put(x), s.type === 'conditions'));
  if (s.type === 'condition') return box(conditionPicker(v ?? '', x => put(x), s.blank ?? 'Not needed'));
  if (s.type === 'weapon' && hasTf2()) return box(weaponEditor(values, s, change));
  if (s.type === 'choice' || s.type === 'class') {
    const options = s.type === 'class' ? [...CLASSES.map(([value, text]) => ({ value, text })), ...(s.options ?? [])] : s.options, found = options.some(o => same(String(o.value), v ?? ''));
    return box(el('select', { onchange: e => put(e.target.value) }, !found && el('option', { value: v ?? '' }, v ? v : s.blank ?? 'Not set'), options.map(o => el('option', { value: o.value, selected: same(String(o.value), v ?? '') }, optionText(o)))));
  }
  if (s.type === 'flags') { const on = +(v ?? 0); return set(s.options.map(o => el('label.switch', {}, el('input', { type: 'checkbox', checked: on & o.value, onchange: e => change({ [s.name]: String(e.target.checked ? on | o.value : on & ~o.value) }, true) }), el('span', {}, o.text)))); }
  const input = el('input', { value: v ?? '', placeholder: s.blank ?? (s.example ? `Usually ${s.example}` : 'Not set'), spellcheck: false, inputMode: s.type === 'number' ? 'decimal' : 'text', oninput: e => put(e.target.value, true) });
  const options = s.type === 'suggest' ? s.options.map(o => [o.value, o.text]) : s.type === 'model' ? files.filter(f => /\.mdl$/i.test(f)).map(f => [f]) : [];
  if (!options.length) return box(unitBox(input, s.unit));
  const list = el('datalist', { id: `list-${Math.random().toString(36).slice(2)}` }, options.map(([value, text]) => el('option', { value }, text ?? '')));
  input.setAttribute('list', list.id);
  return box(input, list);
}
