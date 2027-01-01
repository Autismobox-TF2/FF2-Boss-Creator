// The Abilities screen: the palette, the blocks and the settings of the selected block.
import { $, el, fill, icon, draggable, scrollButton, scrollRow, toast } from './dom.js';
import { findPart, parts, partById, partOf, mouthLabel, shownSettings, splitSettings } from './parts.js';
import { OF_SLOT, newSound, valueOf } from './sounds.js';
import { ALWAYS, group as grouped, settingRow, titleBits, shownValue } from './settings.js';
import { loadNames } from './lists.js';
import { accepts, apply, cardsIn, changePart, dropPart, nameOfPart, offered, partIn, putCard, putPart, say, settingsIn, swapCard, swapPart, takeCard } from './targets.js';
import { partRow, partSettings, targetPicture } from './chooser.js';
import { demo, demoOf, tip } from './demos.js';
import { rangeOf, rangeOfPart, rangeTip } from './range.js';
import { loadTutorials, openTutorial, tutorialFor, tutorialOf } from './tutorial.js';
import { TRIGGERS, newBlock, newItem, newId, lists, eachBlock, rowOf, rowName, rowNames, rowCount, describe, settleAlways, targetName, needsTarget, withoutTarget, hasTarget, sharedWaits, mostOf, freshCard, cardByName, cardChoices, namesFor, SUMS } from './boss.js';

let app, selected = null, chosen = null, search = '', group = 'trigger';
// The selected target card: { place, name } of the selected block. spot is an empty place that the next clicked target card goes to: { id, key }
let picked = null, spot = null;
const TRIGGER_ICONS = { 0: 'rage', '-1': 'life', 4: 'kill', 5: 'death', 6: 'stab', 7: 'market', 1: 'tick', 2: 'tick', 3: 'tick', always: 'always', chain: 'chain' };

export function initBlocks(a) {
  app = a;
  loadTutorials().then(() => drawInspector());
  loadNames().then(() => { if (app.boss) drawCanvas(); });
  $('inspector').after(scrollButton($('inspector'), 'More settings'));
  addEventListener('keydown', e => {
    if ((e.key === 'Delete' || e.key === 'Backspace') && selected && !$('abilities').hidden && !e.target.closest('input,select,textarea,dialog')) {
      e.preventDefault();
      if (picked) removeTarget(); else askRemove(selected);
    }
  });
}

// Opens the settings of the first of these blocks
export function showBlocks(ids) { select(ids[0]); }

// The list that the next clicked card goes to, for people and assistants that don't drag
function choose(list) {
  selected = picked = spot = null;
  chosen = list;
  drawBlocks();
}
const stillThere = list => { let hit = false; const look = l => { if (l === list) hit = true; l.forEach(b => lists(b).forEach(look)); }; app.boss.scripts.forEach(s => look(s.blocks)); return hit; };

// A small tree to look at, for the guide
export function showTree(scripts) {
  return el('div.example', {}, el('div', { inert: true }, scripts.map(s => el('div.script', { dataset: { trigger: s.trigger } }, el(`div.hat${s.trigger === 'always' ? '.always' : ''}`, {}, icon(TRIGGER_ICONS[s.trigger]), el('span', {}, s.trigger === 'always' ? 'Always on' : s.trigger === 'chain' ? s.name : TRIGGERS[s.trigger])), drawList(s.blocks, '')))));
}

// ---------- Tutorials ----------

// Cards look up other cards on the boss, such as the button that gets uses. Here they find those of the example
function during(boss, run) { const own = app.boss; app.boss = boss; try { return run(); } finally { app.boss = own; } }
// The button below the clip. Opens a small example of the card, which can go on the boss
function tutorialButton(card, title, b) {
  const t = tutorialFor(card, b);
  return t && el('button.tutorial', { type: 'button', onclick: () => openTutorial(t, title, {
    draw: boss => during(boss, () => showTree(boss.scripts)),
    setting: (boss, b, s) => during(boss, () => aboutCards(b, s)),
    adder: example => adderOf(example, b),
  }) }, icon('spell-book'), 'Tutorial');
}
// The abilities that the boss would have too many of with the example on it, because they only work once or a few times
function tooMany(example, without) {
  const count = (boss, part, skip) => { let n = 0; eachBlock(boss, x => { if (x.id !== skip?.id && partById(x.part)?.id === part.id) n++; }); return n; }, found = new Set();
  eachBlock(example, x => { const part = partById(x.part), most = part?.single ? 1 : part && mostOf(part); if (most && count(app.boss, part, without) + count(example, part) > most) found.add(part); });
  return [...found];
}
// What the button of an example does. The card that the tutorial was opened from makes room when it is one that only works once
function adderOf(example, b) {
  const full = tooMany(example), own = full.length > 0 && b && !tooMany(example, b).length;
  if (!full.length) return { text: 'Add this example to my boss', run: () => addExample(example) };
  return own ? { text: `Replace my "${nameOf(b)}" with this example`, run: () => addExample(example, b) } : { full: full.map(p => p.short) };
}
function addExample(example, instead) {
  const all = [...example.scripts].sort((a, b) => (b.trigger === 'always') - (a.trigger === 'always')), names = new Map(), { boss } = app, made = []; // the cards that others are about come first
  const look = (b, run) => { run(b); lists(b).flat().forEach(x => look(x, run)); };
  app.change(() => {
    const old = instead && locate(instead.id);
    if (old) old.list.splice(old.n, 1);
    for (const s of all) for (const b of s.blocks) {
      const old = new Map();
      look(b, x => { old.set(x, x.name); if (x.values?.ability && names.has(x.values.ability)) x.values.ability = names.get(x.values.ability); });
      freshCard(boss, b);
      look(b, x => names.set(old.get(x), x.name));
      if (s.trigger === 'chain') continue;
      let to = boss.scripts.find(x => x.trigger === s.trigger);
      if (!to) boss.scripts.splice(boss.scripts.findLastIndex(x => !['always', 'chain'].includes(x.trigger)) + 1, 0, to = { id: newId(), trigger: s.trigger, blocks: [] });
      to.blocks.push(b);
      made.push(b);
    }
    for (const s of example.sounds) if (!boss.sounds.some(x => x.event === s.event && x.path === s.path)) boss.sounds.push(s);
    const chains = all.filter(s => s.trigger === 'chain'), at = boss.scripts.findIndex(x => x.trigger === 'always');
    boss.scripts.splice(at < 0 ? boss.scripts.length : at, 0, ...chains);
  });
  select(made[0].id);
  drawBlocks();
  toast('The example is on the boss.', 'Undo', app.undo);
}

export function drawBlocks() {
  drawPalette();
  drawCanvas();
  drawInspector();
}

// ---------- Finding things ----------

const passive = b => partById(b.part)?.kind === 'passive';
// Some parts only work once on a boss
function used(part) {
  let n = 0;
  const most = mostOf(part);
  if (most) { eachBlock(app.boss, b => { if (partById(b.part)?.id === part.id) n++; }); return n >= most; }
  if (part?.single) eachBlock(app.boss, b => { if (partById(b.part)?.id === part.id) n++; });
  return n > 0;
}
// The triggers that a list is in, and if a card or anything in it is one of those
function triggersOf(list) {
  const look = (l, on) => {
    if (l === list) return on;
    for (const b of l) for (const x of lists(b)) { const hit = look(x, b.on != null ? [...on, b.on] : on); if (hit) return hit; }
  };
  for (const s of app.boss.scripts) { const hit = look(s.blocks, [s.trigger]); if (hit) return hit; }
  return [];
}
const hasOn = (b, on) => (b.on != null && on.includes(b.on)) || lists(b).flat().some(x => hasOn(x, on));
const alwaysOn = () => app.boss.scripts.find(s => s.trigger === 'always');
// Everything can be always on, but a passive part only goes inside another trigger if it is one itself
function fits(b, list) {
  if (b.target) return false;
  if (list === alwaysOn()?.blocks) return passive(b) || !!partById(b.part);
  // A trigger inside the same trigger would already run the first time
  if (hasOn(b, triggersOf(list))) return false;
  if (b.on != null) return true;
  return !passive(b) || partById(b.part).nests;
}
// A new card that only works on a target goes to all enemies, where nothing picks a target
function settle(b) {
  settleAlways(b, alwaysOn()?.blocks.includes(b));
  if (!b.sound && !b.run && b.on == null && needsTarget(b) && !hasTarget(app.boss, b)) withoutTarget(b);
}

// A wait that got inside "For each target" has to run for every player
const settleWaits = before => sharedWaits(app.boss).filter(w => !before.has(w)).forEach(w => { w.values.restart = 'false'; });

function locate(id) {
  const look = list => {
    for (let n = 0; n < list.length; n++) {
      if (list[n].id === id) return { list, n, block: list[n] };
      for (const l of lists(list[n])) { const hit = look(l); if (hit) return hit; }
    }
  };
  for (const s of app.boss.scripts) { const hit = look(s.blocks); if (hit) return hit; }
}

function copy(b) {
  const c = structuredClone(b);
  const renew = x => { x.id = newId(); lists(x).flat().forEach(renew); };
  renew(c);
  return c;
}

function remove(id) {
  const at = locate(id);
  if (!at) return;
  app.change(() => at.list.splice(at.n, 1));
  selected = null;
  drawBlocks();
}

function askRemove(id) {
  const at = locate(id);
  if (!at) return;
  const inside = lists(at.block).flat().length;
  app.confirm(`Delete "${nameOf(at.block)}"?`, inside ? 'Everything connected to it is deleted too.' : '', 'Delete', () => remove(id));
}

function select(id, card = null) {
  if (chosen || spot) { chosen = spot = null; drawCanvas(); }
  selected = id;
  picked = card;
  markSelected();
  drawInspector();
}
function markSelected() {
  document.querySelectorAll('#canvas .block').forEach(b => b.classList.toggle('on', b.dataset.id === selected && !picked));
  document.querySelectorAll('#canvas .target').forEach(t => t.classList.toggle('on', !!picked && t.closest('.block').dataset.id === selected && t.dataset.key === picked.key && t.dataset.name === picked.name));
}

// ---------- Target cards ----------

// A spell in a list has places of its own. item is which spell
const itemPlaces = (b, item) => (b.items?.[item] ? (partOf(b)?.items?.places ?? []).map(p => ({ ...p, key: `${item}/${p.key}`, item })) : []);
const allPlaces = b => [...(partOf(b)?.places ?? []), ...(b.items ?? []).flatMap((_, n) => itemPlaces(b, n))];
const placeOf = (b, key) => allPlaces(b).find(p => p.key === key);
const valuesOf = (b, place) => (place.item == null ? b : b.items[place.item]).values;
const settingsOf = (b, place) => (place.item == null ? partOf(b) : partOf(b).items).settings;
const isReady = name => !!parts.targets[name]?.part;
// The setting for what the players of a target card get, for abilities with an amount for each
const amountOf = (b, place, part) => place.kind === 'amount' && settingsOf(b, place).find(s => s.name === (place.names.includes(part?.who) ? part.who : place.names.includes('enemies') ? 'enemies' : place.names[0]));
const SIGNS = { look: 'crosshair', 'aimed enemy': 'semi-closed-eye', 'nearest enemy': 'radar-sweep', 'random enemy': 'perspective-dice-six-faces-random', target: 'bullseye', allies: 'minions', enemies: 'three-friends' };
// The name, icon and description of a target card. One of the "targets" section has a name that says what is set
function cardOf(b, place, name) {
  if (parts.targets[name]) return parts.targets[name];
  const part = partIn(place, valuesOf(b, place), name) ?? {}, who = part.who ?? 'enemies';
  return { name, category: 'aim', part, title: say(part, { single: place.single, target: targetName(app.boss, b) }), icon: { boss: 'crown', target: 'bullseye', 'other bosses': 'crown', minions: 'minions', 'random spot': 'position-marker' }[who] ?? SIGNS[part.around] ?? (who === 'allies' ? 'minions' : 'three-friends') };
}
const targetTitle = (b, place, name) => (name === 'target' && place.kind !== 'map' && targetName(app.boss, b)) || cardOf(b, place, name).title;
// The names of target cards with what is set on them, such as "Every enemy, within 800 units"
function targetText(b, place, name) {
  const all = settingsOf(b, place), bits = [], own = !parts.targets[name] && cardOf(b, place, name);
  if (own) return [own.title, own.part.amount && el('b', {}, `: ${shownValue({ amount: own.part.amount }, { ...amountOf(b, place, own.part), name: 'amount' })}`)];
  if (place.kind === 'amount') bits.push(`: ${shownValue(b.values, all.find(s => s.name === name))}`);
  if (place.kind === 'addons') {
    const { setting: s, key } = place.addons[name];
    if (['number', 'formula', 'choice', 'condition', 'conditionlist', 'class'].includes(s.type) && b.values[key]) bits.push(`: ${shownValue(b.values, s)}${s.unit === '%' ? '%' : s.unit ? ` ${s.unit}` : ''}`);
    return [targetTitle(b, place, name), bits.length > 0 && el('b', {}, bits)];
  }
  const far = settingsIn(place, name).find(k => /distance/.test(k));
  if (far && parseFloat(b.values[far]) > 0) bits.push(`, within ${shownValue(b.values, all.find(s => s.name === far))} units`);
  return [targetTitle(b, place, name), bits.length > 0 && el('b', {}, bits)];
}
// What changes when a card is taken out of a place
const takeTarget = (place, values, name) => (parts.targets[name] ? takeCard(place, values, name) : dropPart(place, values, name));
// The arrow on a target card, to put another one there
function targetMenu(b, place, name) {
  if (['rules', 'addons'].includes(place.kind) || place.names.length < 2) return null;
  const ready = place.list ? Object.values(parts.targets).filter(t => t.part && accepts(place, t.name, t.part)) : [], own = !place.names.includes(name);
  const now = cardsIn(place, valuesOf(b, place)), change = e => {
    const other = e.target.value;
    if (place.list && other && (own || isReady(other))) {
      const { edits, part } = swapPart(place, valuesOf(b, place), name, other, parts.targets[other].part);
      app.change(() => apply(valuesOf(b, place), edits));
      select(b.id, { key: place.key, name: nameOfPart(place, valuesOf(b, place), part) });
      drawBlocks();
      return;
    }
    const edits = other ? swapCard(place, valuesOf(b, place), name, other) : takeTarget(place, valuesOf(b, place), name);
    if (!edits) { toast('This card can\'t go there.'); drawBlocks(); return; }
    app.change(() => apply(valuesOf(b, place), edits));
    if (other) select(b.id, { key: place.key, name: other }); else picked = null;
    drawBlocks();
  };
  return el('select.swap', { ariaLabel: 'Change the target', title: 'Change the target', onclick: e => e.stopPropagation(), onkeydown: e => e.stopPropagation(), onchange: change },
    own && el('option', { value: name, selected: true, disabled: true }, targetTitle(b, place, name)),
    place.names.map(n => el('option', { value: n, selected: n === name, disabled: n !== name && now.includes(n) }, targetTitle(b, place, n))), ready.map(t => el('option', { value: t.name }, t.title)), takeTarget(place, valuesOf(b, place), name) && el('option', { value: '' }, 'Remove'));
}
function drawTarget(b, place, name) {
  const { icon: sign, category, part } = cardOf(b, place, name), open = e => { e.stopPropagation(); select(b.id, { key: place.key, name }); };
  const node = el(`div.target.${category}`, { tabIndex: 0, role: 'button', dataset: { key: place.key, name }, onclick: open, onkeydown: e => { if (e.key === 'Enter' && e.target === e.currentTarget) open(e); } }, icon(sign), el('span', {}, targetText(b, place, name)), targetMenu(b, place, name));
  dragBlock(node, () => ({ target: name, part, from: { id: b.id, key: place.key } }), true);
  return node;
}
const placeInfo = new WeakMap(); // the page's places -> { b, place }
function drawPlaces(b, places = partOf(b)?.places ?? []) {
  return places.map(place => {
    const own = place.kind === 'addons', what = own ? 'add-on' : place.kind === 'rules' ? 'rule' : 'target', cards = cardsIn(place, valuesOf(b, place)), waits = spot?.id === b.id && spot.key === place.key;
    const more = place.list ? !place.single : !place.one && offered(place).some(n => !cards.includes(n)), wait = e => { e.stopPropagation(); chooseSpot(waits ? null : { id: b.id, key: place.key }); };
    const node = el(`div.place${waits ? '.chosen' : ''}`, {}, place.label && el('span.label', {}, place.label), cards.map(n => drawTarget(b, place, n)),
      // Most cards do without add-ons, so an empty place is small
      own && !waits && !(place.filled && !cards.length) ? more && el('button.plus', { type: 'button', title: 'Add an add-on', ariaLabel: 'Add an add-on', onclick: wait }, '+')
      : waits || !cards.length ? el('button.empty', { type: 'button', ariaPressed: waits, onclick: wait }, waits ? `Click ${own ? 'an' : 'a'} ${what} below` : own ? 'Drop an add-on here' : place.none ?? `Drop a ${what} here`)
        : more && el('button.plus', { type: 'button', title: `Add a ${what}`, ariaLabel: `Add a ${what}`, onclick: wait }, '+'));
    placeInfo.set(node, { b, place });
    return node;
  });
}
// The place that the next clicked target card goes to
function chooseSpot(at) {
  selected = picked = chosen = null;
  spot = at;
  if (at) { group = parts.targets[placeOf(locate(at.id).block, at.key).names[0]].category; search = ''; }
  drawBlocks();
}
// from is the place that a card is dragged out of
// part is there for a card of the "targets" section, and add for a place that can have more than one
function putTarget(b, place, name, from, part, add = false) {
  const values = valuesOf(b, place), section = place.list && (part || cardsIn(place, values).some(n => !parts.targets[n]) || (place.one && (add || cardsIn(place, values).length > 1)));
  const made = section && (accepts(place, name, part) || !part && accepts(place, name)) ? putPart(place, values, name, part, add) : null, edits = made ? made.edits : part && !place.names.includes(name) ? null : putCard(place, values, name);
  if (!edits) { toast(`This card can't go there.`); return; }
  app.change(() => {
    if (from && !(from.id === b.id && from.key === place.key)) { const old = locate(from.id).block, left = placeOf(old, from.key); apply(valuesOf(old, left), takeTarget(left, valuesOf(old, left), name) ?? {}); }
    apply(values, edits);
  });
  select(b.id, { key: place.key, name: made ? nameOfPart(place, values, made.part) : name });
  drawBlocks();
}
// A click on a target card in the palette
function addTarget(name) {
  const at = locate(spot?.id ?? selected), all = at ? allPlaces(at.block) : [];
  const places = spot ? all.filter(p => p.key === spot.key) : picked ? all.filter(p => p.key === picked.key) : all, { part } = parts.targets[name], fit = places.filter(p => accepts(p, name, part)), place = fit.find(p => !cardsIn(p, valuesOf(at.block, p)).includes(name)) ?? fit[0];
  if (!place) { toast(places.length ? 'This card can\'t go there.' : 'Click the card of an ability first, or drag this onto one.'); return; }
  putTarget(at.block, place, name, undefined, part, !!spot);
}
function removeTarget(id = selected, card = picked) {
  const b = locate(id)?.block, place = b && placeOf(b, card.key), edits = place && takeTarget(place, valuesOf(b, place), card.name);
  if (!edits) { toast('This ability always needs a place. Put another card here instead.'); return; }
  app.change(() => apply(valuesOf(b, place), edits));
  picked = null;
  drawBlocks();
}

// ---------- Dragging ----------

const listOf = new WeakMap(); // the page's list elements -> arrays of blocks
let target = null;

function dragBlock(node, make, from) {
  draggable(node, {
    start() {
      const b = make();
      node.classList.add('lifted');
      const g = b.target ? el(`div.target.${parts.targets[b.target]?.category ?? 'aim'}`, {}, icon(parts.targets[b.target]?.icon ?? 'crosshair'), el('span', {}, parts.targets[b.target]?.title ?? say(b.part))) : drawBlock(b);
      g.dragged = b;
      dragBlock.now = b;
      return g;
    },
    move(e) { aim(e, dragBlock.now, from ? node : null); },
    drop(e) {
      node.classList.remove('lifted');
      const b = dragBlock.now, t = target;
      clearAim();
      if (!e) return;
      const over = document.elementFromPoint(e.clientX, e.clientY);
      if (b.target) { if (t) putTarget(t.b, t.place, b.target, b.from, b.part); else if (b.from && over?.closest('#palette')) removeTarget(b.from.id, { key: b.from.key, name: b.target }); } else if (t) {
        app.change(() => {
          let { list, n } = t;
          const always = alwaysOn()?.blocks, old = from && locate(b.id), shared = new Set(sharedWaits(app.boss));
          if (from) {
            old.list.splice(old.n, 1);
            if (old.list === list && old.n < n) n--;
          }
          list.splice(n, 0, b);
          if (!from) settle(b); else settleAlways(b, list === always, old.list === always);
          settleWaits(shared);
        });
        selected = b.id;
        drawBlocks();
      } else if (from && over?.closest('#palette')) remove(b.id);
      else if (!from && b.on != null && over?.closest('#canvas')) addTrigger(b.on);
    },
  });
}

function clearAim() {
  document.querySelector('.gap')?.remove();
  document.querySelectorAll('.place.over').forEach(p => p.classList.remove('over'));
  $('palette').classList.remove('bin');
  target = null;
}

function aim(e, b, lifted) {
  clearAim();
  const canvas = $('canvas'), view = canvas.getBoundingClientRect();
  if (lifted && document.elementFromPoint(e.clientX, e.clientY)?.closest('#palette')) return $('palette').classList.add('bin');
  if (e.clientX < view.left || e.clientX > view.right || e.clientY < view.top || e.clientY > view.bottom) return;
  if (e.clientY < view.top + 50) canvas.scrollTop -= 14;
  if (e.clientY > view.bottom - 50) canvas.scrollTop += 14;
  if (e.clientX < view.left + 40) canvas.scrollLeft -= 14;
  if (e.clientX > view.right - 40) canvas.scrollLeft += 14;
  let best = null;
  if (b.target) {
    for (const node of canvas.querySelectorAll('.place')) {
      if (lifted && node.contains(lifted) || !accepts(placeInfo.get(node).place, b.target, b.part)) continue;
      const r = node.closest('.head, .say').getBoundingClientRect(), p = node.getBoundingClientRect();
      const away = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)), score = away * 1000 + Math.abs(e.clientY - (p.top + p.bottom) / 2);
      if (away < 60 && (!best || score < best.score)) best = { node, score };
    }
    if (best) { best.node.classList.add('over'); target = placeInfo.get(best.node); }
    return;
  }
  for (const node of canvas.querySelectorAll('.list')) {
    if (lifted?.contains(node) || !fits(b, listOf.get(node))) continue;
    const r = node.getBoundingClientRect(), dx = Math.max(r.left - 24 - e.clientX, 0, e.clientX - r.right - 40), dy = Math.max(r.top - 14 - e.clientY, 0, e.clientY - r.bottom - 26);
    const score = Math.hypot(dx, dy) * 1000 + r.width * r.height / 1e4; // the closest one, and the innermost of those
    if (dx + dy < 90 && (!best || score < best.score)) best = { node, score };
  }
  if (!best) return;
  const kids = [...best.node.children].filter(c => c.classList.contains('block'));
  let n = kids.findIndex(k => { const r = k.getBoundingClientRect(); return e.clientY < r.top + Math.min(r.height / 2, 24); });
  if (n < 0) n = kids.length;
  best.node.insertBefore(el('div.gap'), kids[n] ?? null);
  target = { list: listOf.get(best.node), n };
}

// ---------- Palette ----------

function add(b) {
  const at = selected && locate(selected), always = alwaysOn(), to = chosen && stillThere(chosen) && chosen;
  if (to && !fits(b, to)) { toast(to === always.blocks ? 'This card can\'t be always on. Choose another place.' : 'This card can\'t go there.'); return; }
  app.change(() => {
    const shared = new Set(sharedWaits(app.boss));
    if (to) to.push(b);
    else if (passive(b)) always.blocks.push(b);
    else if (at && fits(b, at.list)) at.list.splice(at.n + 1, 0, b);
    else app.boss.scripts.find(s => s.trigger === '0').blocks.push(b);
    settle(b);
    settleWaits(shared);
  });
  selected = b.id;
  picked = spot = chosen = null;
  drawBlocks();
  document.querySelector('#canvas .block.on')?.scrollIntoView({ block: 'nearest' });
}

// A trigger of its own. The boss has each of them at most once
function addTrigger(t) {
  const { boss } = app;
  if (!boss.scripts.some(s => s.trigger === t)) app.change(() => boss.scripts.splice(boss.scripts.findLastIndex(s => !['always', 'chain'].includes(s.trigger)) + 1, 0, { id: newId(), trigger: t, blocks: [] }));
  drawBlocks();
  document.querySelector(`[data-trigger="${t}"]`)?.scrollIntoView({ block: 'nearest' });
}

// off is for a card that can't be added again. It can still be looked at
function paletteItem(cat, sign, text, help, make, click = () => add(make()), off = '', sort) {
  const b = el(`button.piece.${cat}`, { dataset: sort ? { sort } : {}, type: 'button', ariaDisabled: off ? 'true' : null, onclick: off ? null : click }, icon(sign), el('span', {}, text));
  if (!off) dragBlock(b, make, false);
  tip(b, () => ({ title: text, icon: sign, about: help, off, card: demoOf(make()) }));
  return b;
}

function newChain() {
  const { boss } = app, b = el('button.piece.chain', { type: 'button', onclick: () => {
    const n = boss.scripts.filter(s => s.trigger === 'chain').length + 1, s = { id: newId(), trigger: 'chain', name: `Chain ${n}`, blocks: [] };
    app.change(() => boss.scripts.splice(boss.scripts.findIndex(x => x.trigger === 'always'), 0, s));
    drawBlocks();
    document.querySelector(`[data-script="${s.id}"] input`)?.select();
  } }, icon('chain'), el('span', {}, 'New chain'));
  tip(b, () => ({ title: 'New chain', icon: 'chain', about: 'Blocks to use from more than one place', card: 'chain' }));
  return b;
}

// The add-ons that a card in the list takes
const addons = () => [...new Set(parts.list.filter(p => !p.hidden).flatMap(p => p.variants ?? [p]).flatMap(p => p.places.filter(x => x.kind === 'addons').flatMap(offered)))];
// [category, name, blocks] for everything that can be added
function groups() {
  const match = (...t) => search.toLowerCase().split(/\s+/).every(w => t.join(' ').toLowerCase().includes(w)), { boss } = app;
  // Target cards, and the rules of spells
  // An empty place only shows the add-ons that fit there
  const at = spot && locate(spot.id)?.block, here = at && placeOf(at, spot.key), only = here?.kind === 'addons' && offered(here).filter(n => !cardsIn(here, valuesOf(at, here)).includes(n));
  const small = (cat, name) => Object.values(parts.targets).filter(t => t.category === cat && (cat !== 'addon' || (only || addons()).includes(t.name)) && match({ aim: 'target', addon: 'add-on' }[cat] ?? 'rule', t.title, t.about, name)).map(t => paletteItem(cat, t.icon, t.title, t.popup, () => ({ target: t.name, part: t.part }), () => addTarget(t.name)));
  const all = Object.entries(parts.categories).map(([cat, name]) => [cat, name, [
    cat === 'aim' && small(cat, name),
    cat === 'trigger' && ['0', '-1', '4', '5', '7'].filter(t => match('trigger', TRIGGERS[t])).map(t => paletteItem('trigger', TRIGGER_ICONS[t], TRIGGERS[t], 'Can also go inside another trigger', () => ({ id: newId(), on: t, mouths: { '': [] } }), () => addTrigger(t))),
    cat === 'sounds' && match('play a sound') && paletteItem('sounds', 'sounds', 'Play a sound', 'Plays one of the sounds you list', () => ({ id: newId(), sound: [''] })),
    ...parts.list.flatMap(p => [...(p.hidden ? [] : p.variants ?? [p]), ...p.presets]).filter(p => (p.category === 'when' ? 'trigger' : p.category) === cat && match(p.title, p.short, p.name, p.description, name)).map(p => (
      paletteItem(p.category, p.icon, p.short, p.popup, () => freshCard(app.boss, newBlock(p)), undefined, used(p) && (mostOf(p) ? `The boss has ${mostOf(p)} of these already, and can't have more` : p.value ? 'The boss has one of these already, and can only have one' : 'The boss already has this. It only works once'), p.sort)
    )).sort((a, b) => (a.dataset.sort ?? a.textContent).localeCompare(b.dataset.sort ?? b.textContent)),
    cat !== 'aim' && small(cat, name),
  ].flat().filter(Boolean)]);
  all.push(['chain', 'Chains', [
    ...boss.scripts.filter(s => s.trigger === 'chain' && match('run', s.name)).map(s => paletteItem('chain', 'chain', `Run ${s.name}`, 'Runs the blocks of this chain', () => ({ id: newId(), run: s.id }))),
    match('new chain') && newChain(),
  ].filter(Boolean)]);
  return all.filter(g => g[2].length);
}

function drawPalette() {
  const box = $('palette'), typing = document.activeElement?.id === 'find', at = typing && document.activeElement.selectionStart, all = groups();
  const find = el('input', { id: 'find', type: 'search', value: search, placeholder: 'Search', ariaLabel: 'Search abilities', oninput: e => { search = e.target.value; drawPalette(); } });
  if (!all.some(g => g[0] === group)) group = search ? all[0]?.[0] ?? group : group;
  const tab = ([cat, name]) => el(`button.tab.${cat}`, { type: 'button', ariaPressed: cat === group, onclick: () => { group = cat; search = ''; drawPalette(); } }, icon(cat), el('span', {}, name));
  const left = box.querySelector('.tabs')?.scrollLeft ?? 0, now = all.filter(g => search || g[0] === group);
  const shown = `${group}/${search}`, down = box.dataset.shown === shown ? box.querySelector('.shelf').scrollTop : 0;
  const tabs = el('div.tabs', {}, all.map(tab)), shelf = el('div.shelf', {}, find, el('div.pieces', {}, now.map(g => g[2])));
  const { row, look } = scrollRow(tabs, 'Previous categories', 'More categories');
  fill(box, row, shelf, scrollButton(shelf, 'More cards'));
  box.dataset.shown = shown;
  look();
  tabs.scrollLeft = left;
  shelf.scrollTop = down;
  if (typing) { $('find').focus(); $('find').setSelectionRange(at, at); }
}

// ---------- Canvas ----------

function drawList(array, empty) {
  const l = el(`div.list${array === chosen ? '.chosen' : ''}`, {}, array.map(b => {
    const node = drawBlock(b);
    dragBlock(node, () => b, true);
    return node;
  }));
  if (!array.length || array === chosen) l.append(el('button.empty', { type: 'button', ariaPressed: array === chosen, onclick: e => { e.stopPropagation(); choose(array === chosen ? null : array); } }, array === chosen ? 'Click a card below to put it here' : empty));
  listOf.set(l, array);
  return l;
}

function drawBlock(b) {
  const part = partOf(b), pick = e => { e.stopPropagation(); if (selected !== b.id || picked) select(b.id); };
  const shell = (cat, sign, head, ...rest) => el(`div.block.${cat}${selected === b.id ? '.on' : ''}${rest.some(Boolean) ? '.has' : ''}`, { onclick: pick, dataset: { id: b.id } }, el('div.head', { tabIndex: 0, role: 'button', onkeydown: e => { if (e.target === e.currentTarget && e.key === 'Enter') select(b.id); } }, icon(sign), el('span', {}, head), b.values && drawPlaces(b)), ...rest);
  if (b.sound) return shell('sounds', 'sounds', ['Play ', el('b', {}, b.sound.filter(Boolean).length > 1 ? `one of ${b.sound.length} sounds` : b.sound[0]?.replace(/^.*\//, '') || 'a sound')]);
  if (b.run) return shell('chain', 'chain', ['Run ', el('b.name', {}, app.boss.scripts.find(s => s.id === b.run)?.name ?? 'a chain that is gone')]);
  const lasts = b.lasts ? [', for ', el('b', {}, b.lasts), ' seconds'] : [];
  const head = b.on != null ? [TRIGGERS[b.on], lasts] : part ? [titleBits(part, b.values, true, targetName(app.boss, b), namesFor(app.boss, b)).map(t => (t.value != null ? el('b', {}, t.value) : t)), lasts] : b.name;
  const mouths = [];
  const mouth = (label, list, places = []) => mouths.push(el('div.mouth', {}, label && el('div.say', {}, label, drawPlaces(b, places)), drawList(list, 'Drop here')));
  for (const [m, l] of Object.entries(b.mouths)) if (l.length || !part?.unlinked?.includes(m)) mouth(b.on != null ? '' : part ? mouthLabel(part, m) : m || 'then', l);
  for (const l of part?.links ?? []) if (b.rows?.[l.key]) rowOf(b, l).forEach((list, n) => mouth((l.key && l.type === 'row' ? `${mouthLabel(part, l.key)}: ` : '') + rowName(b, l, n), list));
  (b.items ?? []).forEach((i, n) => {
    let rules = itemPlaces(b, n);
    for (const [m, l] of Object.entries(i.mouths)) {
      if (m === 'nocast_' && !l.length) continue;
      const cost = typeof i.values.cost === 'string' ? `, ${parseFloat(i.values.cost)}% rage` : '';
      mouth(m === 'nocast_' ? `${i.values.name}: when it can't be used` : `${i.values.name ?? 'Spell'}${cost}`, l, m === 'nocast_' ? [] : rules);
      if (m !== 'nocast_') rules = [];
    }
  });
  return shell(b.on != null ? 'trigger' : part?.category ?? 'other', b.on != null ? TRIGGER_ICONS[b.on] : part?.icon ?? 'other', head, mouths.length ? el('div.mouths', {}, mouths) : null);
}

// What is wrong with the abilities, above the tree
let notesOpen = true;
const warningsOf = (id, all = app.checks()) => all.filter(c => c.at.blocks?.includes(id)).map(c => el('p.warning', {}, icon('hazard-sign'), el('span', {}, c.text), app.solver(c)));
function drawNotes() {
  const all = app.checks().filter(c => c.tab === 'abilities'), box = $('notes');
  box.hidden = !all.length;
  if (all.length) fill(box, el('details', { open: notesOpen, ontoggle: e => { notesOpen = e.target.open; } }, el('summary', {}, icon('hazard-sign'), all.length === 1 ? 'One warning' : `${all.length} warnings`),
    el('ul', {}, all.map(c => el('li', {}, el('span', {}, c.text), app.solver(c), Object.keys(c.at).length > 0 && el('button', { onclick: () => app.reveal(c) }, 'Show'))))));
  document.querySelectorAll('.warnings').forEach(w => fill(w, warningsOf(w.dataset.of, all)));
  const marked = new Set(all.flatMap(c => c.at.blocks ?? []));
  document.querySelectorAll('#canvas .block').forEach(b => { if (marked.has(b.dataset.id)) b.querySelector('.head').append(el('span.mark', { title: all.filter(c => c.at.blocks?.includes(b.dataset.id)).map(c => c.text).join('\n') }, icon('hazard-sign'))); });
}

const folded = new Set(); // scripts that are closed
function drawCanvas() {
  const c = $('canvas'), top = c.scrollTop, left = c.scrollLeft, { boss } = app;
  fill(c, boss.scripts.map(s => {
    const always = s.trigger === 'always', chain = s.trigger === 'chain', closed = folded.has(s.id);
    const name = always ? 'Always on' : chain ? el('input', { value: s.name, ariaLabel: 'Name of the chain', oninput: e => {
      app.change(() => { s.name = e.target.value; }, s.id);
      drawPalette();
      document.querySelectorAll('.block.chain').forEach(n => { const b = locate(n.dataset.id)?.block; if (b?.run === s.id) n.querySelector('.name').textContent = s.name; });
    } }) : TRIGGERS[s.trigger];
    const inUse = JSON.stringify(boss.scripts).includes(`"run":"${s.id}"`);
    const removable = !always && s.trigger !== '0' && !s.blocks.length && !inUse;
    return el(`div.script${closed ? '.closed' : ''}`, { dataset: { script: s.id, trigger: s.trigger } },
      el(`div.hat${always ? '.always' : chain ? '.chain' : ''}`, {}, icon(TRIGGER_ICONS[s.trigger] ?? 'trigger'), chain ? el('span', {}, name) : el('button.name', { type: 'button', title: 'Add a card here', onclick: () => { folded.delete(s.id); choose(s.blocks === chosen ? null : s.blocks); } }, name),
        removable ? el('button.x', { title: 'Remove', onclick: () => { app.change(() => boss.scripts.splice(boss.scripts.indexOf(s), 1)); drawBlocks(); } }, '×')
          : s.blocks.length > 0 && el('button.fold', { ariaExpanded: !closed, title: closed ? 'Open' : 'Close', onclick: () => { folded[closed ? 'delete' : 'add'](s.id); drawCanvas(); } }, closed ? `${s.blocks.length} hidden` : '–')),
      !closed && drawList(s.blocks, always ? 'Drop abilities here that work all round' : 'Drop abilities here'));
  }));
  markSelected();
  drawNotes();
  c.scrollTop = top;
  c.scrollLeft = left;
}

// ---------- Settings of the selected block ----------

const hasSingle = b => partById(b.part)?.single || (mostOf(partById(b.part)) && used(partById(b.part))) || lists(b).flat().some(hasSingle);

// The box for a setting. Typing in the same box counts as one step for Undo
// part is the ability it belongs to. With that, a distance gets a picture of its range
const row = (values, s, key, part) => {
  const node = settingRow(values, s, (edits, again, merge) => {
    app.change(() => { for (const [k, v] of Object.entries(edits)) if (v == null) delete values[k]; else values[k] = v; }, merge && `${key}/${merge}`);
    drawCanvas();
    if (again) drawInspector(true);
  }, app.files(), app.soundInput, app.lengthReset);
  return part ? rangeTip(node, () => rangeOf(part, values, s), app.bossModel) : node;
};

// Text with web addresses as links
const linkify = text => text.split(/(https:\/\/[^\s,]*[^\s,.])/).map((t, n) => (n % 2 ? el('a', { href: t, target: '_blank', rel: 'noopener' }, 'the list on the TF2 Wiki') : t));

let moreOpen = false;
const nameOf = b => { const part = partOf(b); return part ? part.short : describe({ ...b, lasts: '' }, app.boss); };
// Everything that another card can change, also what is on an add-on
const settingsOfCard = b => { const part = partOf(b); return [...shownSettings(part, b.values), ...part.places.filter(p => p.kind === 'addons').flatMap(p => offered(p).flatMap(n => settingsIn(p, n)).map(k => p.settings.find(s => s.name === k)))].filter((x, n, all) => !x.members && x.type !== 'section' && all.indexOf(x) === n); };
// A setting that is about another card of the boss: a list of those cards, and of the settings of the one that is picked
function aboutCards(b, s) {
  const name = partById(b.part)?.name, { boss } = app;
  if (!['rage_button_uses', 'rage_change_setting'].includes(name)) return s;
  const list = all => all.map(([value, text]) => ({ value, text })), to = cardByName(boss, b.values.ability);
  if (name === 'rage_button_uses') {
    if (s.name !== 'ability') return s;
    const now = b.values.ability, own = to && partById(to.part).name === 'special_button';
    return { ...s, type: 'choice', options: [...(own || !now ? [] : [{ value: now, text: 'No button yet' }]), ...list(cardChoices(boss, 'special_button'))], blank: 'No button yet', also: () => ({}) };
  }
  // Only a number can get higher or lower, and it starts with how much instead of the value that is there
  const sum = SUMS.includes(b.values.change), settings = to ? settingsOfCard(to).filter(x => !sum || ['number', 'formula'].includes(x.type)) : [], of = n => (to && partOf(to).settings.find(x => x.name === n));
  const nowOf = (card, x) => String(card.values[x.name] ?? x.start ?? x.example ?? '');
  if (s.name === 'ability') return { ...s, type: 'choice', blank: 'Choose a card', options: [...(to ? [] : [{ value: b.values.ability ?? '', text: b.values.ability ? `${findPart(b.values.ability)?.short ?? b.values.ability}, not on this boss` : 'Choose a card' }]), ...list(cardChoices(boss))],
    also: v => { const card = cardByName(boss, v), first = card && settingsOfCard(card).find(x => !sum || ['number', 'formula'].includes(x.type)); return first ? { setting: first.name, ...(!sum && { value: nowOf(card, first) }) } : {}; } };
  if (s.name === 'setting' && settings.length) { const now = b.values.setting, known = settings.some(x => x.name === now); return { ...s, type: 'choice', options: [...(known || !now ? [] : [{ value: now, text: of(now)?.label ?? now }]), ...settings.map(x => ({ value: x.name, text: x.label }))], also: v => (sum ? {} : { value: nowOf(to, of(v)) }) }; }
  if (s.name === 'value' && sum) s = { ...s, type: 'number', label: b.values.change === 'add' ? 'How much to add' : 'Multiply by' };
  const kind = s.name === 'value' && of(b.values.setting);
  return kind && kind.type !== 'section' ? { ...kind, name: 'value', label: s.label, ...(b.values.change === 'multiply' && { unit: '', hint: '' }), clear: false, top: false, also: undefined } : s;
}
// The sounds that go with an ability, such as "sound_freeze". They are sounds of the boss, so they are in the Sounds screen too.
// Those that need the slot of the ability are in the block itself, and Super Jump and Weigh-down only show those of their own slot
function cardSounds(b, part) {
  const events = [...new Set([...(part?.sounds ?? []).map(s => s.name), ...(part?.moreSounds ?? [])])];
  return events.map(event => {
    const own = OF_SLOT.has(event), slot = event === 'sound_ability' && (b.values.slot ?? part.settings.find(s => s.name === 'slot')?.example ?? '0');
    const list = () => (own ? (b.sounds ??= []) : app.boss.sounds), again = () => { drawCanvas(); drawInspector(true); }; // the canvas has the warnings too
    const mine = list().filter(s => s.event === event && (slot === false || valueOf(s) === slot));
    return el('fieldset.rows', {}, el('legend', {}, events.length > 1 ? app.eventName(event) : 'Sound'),
      mine.map(s => {
        const line = own || slot !== false ? el('div.line', {}, app.soundInput(s.path, v => { app.change(() => { s.path = v; }, `${b.id}/${event}/${list().indexOf(s)}`); drawCanvas(); })) : app.soundLine(s, again);
        line.append(el('button.x', { title: 'Remove', onclick: () => { app.change(() => list().splice(list().indexOf(s), 1)); again(); } }, '×'));
        return line;
      }),
      app.soundAdder(path => { app.change(() => { const s = newSound(event, path); if (slot !== false) { s.note = slot; b.values.slot ??= slot; } list().push(s); }); again(); }));
  });
}
// The clip of the selected block. It is kept while its settings change, so that it doesn't start over
let shownDemo = {};
function demoBox(b) {
  const card = demoOf(b);
  if (shownDemo.id !== b.id || shownDemo.card !== card) shownDemo = { id: b.id, card, box: demo(card) };
  return shownDemo.box;
}
let shownPicture = {}, chooserOpen = false;
// The tutorial of a card of the "targets" section is the one of the card in the list that is the most like it
function tutorialOfPart(part) {
  // The ready-made card with the same settings, or else one that only differs in its distance or in who it is for
  const looks = (p, ...not) => (/spot/.test(p.who) ? p.who : '') + JSON.stringify(Object.keys(p).filter(k => k !== 'amount' && !not.includes(k) && !(k === 'who' && p.who === 'enemies')).sort().map(k => [k, ['who', 'around', 'order'].includes(k) ? p[k] : '']));
  const all = Object.values(parts.targets).filter(t => t.part && Object.keys(t.part).length), like = (...not) => all.find(t => looks(t.part, ...not) === looks(part, ...not) && looks(t.part, ...not) !== '[]')?.name;
  return `target:${like() ?? like('distance') ?? like('who') ?? 'own'}`;
}
// A target card of an ability that takes all of them: a picture with who it picks, and boxes to change that
function drawChooser(box, b, place) {
  const values = valuesOf(b, place), card = picked, part = partIn(place, values, card.name), { icon: sign, popup } = cardOf(b, place, card.name), trigger = targetName(app.boss, b), key = `${b.id}/${place.key}`;
  const change = (now, again, merge) => {
    app.change(() => apply(values, changePart(place, values, card.name, now)), merge && `${key}/${merge}`);
    // A card that FF2 always could do has a name of its own
    card.name = nameOfPart(place, values, now) ?? card.name;
    picture.show(now);
    drawCanvas();
    // A box can need another one, such as who goes first when there is a number of players
    const typed = document.activeElement?.closest?.('[data-box]')?.dataset.box, at = document.activeElement?.selectionStart, boxes = list => list.map(s => s.name).join();
    if (again || boxes(partSettings(place, now, { name: partOf(b).name })[0]) !== boxes(main.filter(s => s.name !== 'amount'))) {
      drawInspector(true);
      const input = !again && typed && box.querySelector(`[data-box="${typed}"] input`);
      if (input) { input.focus(); input.setSelectionRange(at, at); }
    } else box.querySelector('h2 > span').textContent = targetTitle(b, place, card.name);
  };
  if (shownPicture.key !== key || !box.contains(shownPicture.picture.node)) shownPicture = { key, picture: targetPicture(part, { single: place.single, trigger, model: app.bossModel, instead: now => (parts.targets[picked?.name] ? `target:${picked.name}` : tutorialOfPart(now)) }) };
  const { picture } = shownPicture, [main, more] = partSettings(place, part, { name: partOf(b).name, trigger, amount: amountOf(b, place, part) });
  picture.show(part);
  const now = () => partIn(place, values, card.name) ?? part, draw = s => { const node = partRow(now, s, change, app.files()); node.dataset.box = s.name; return rangeTip(node, () => rangeOfPart(now(), s), app.bossModel); };
  fill(box, el('h2', {}, icon(sign), el('span', {}, targetTitle(b, place, card.name))),
    el('button.x', { title: 'Close', onclick: () => { selected = picked = null; drawBlocks(); } }, '×'),
    picture.node,
    tutorialButton(parts.targets[card.name] ? `target:${card.name}` : tutorialOfPart(part), targetTitle(b, place, card.name), b),
    el('div.acts', {}, el('button', { onclick: () => select(b.id) }, icon('return-arrow'), nameOf(b)), takeTarget(place, values, card.name) && el('button.main', { onclick: () => removeTarget() }, icon('trash-can'), 'Delete')),
    popup && card.name === 'target' && el('p', {}, `${popup}.`),
    main.map(draw),
    more.length > 0 && el('details.more', { open: chooserOpen, ontoggle: e => { chooserOpen = e.target.open; } }, el('summary', {}, more.length === 1 ? 'One more setting' : `${more.length} more settings`), el('div', {}, more.map(draw))));
}
// The settings of a target card
function drawTargetInspector(box, b, place) {
  if (place.list) { drawChooser(box, b, place); return; }
  const { icon: sign, about } = parts.targets[picked.name], title = targetTitle(b, place, picked.name), names = settingsIn(place, picked.name), card = picked, values = valuesOf(b, place);
  // Several cards in one place share their max distance
  const shared = cardsIn(place, values).filter(n => n !== card.name && settingsIn(place, n).some(k => names.includes(k))).map(n => parts.targets[n].title);
  fill(box, el('h2', {}, icon(sign), title),
    el('button.x', { title: 'Close', onclick: () => { selected = picked = null; drawBlocks(); } }, '×'),
    demoBox(place.kind === 'addons' ? b : { id: `${b.id}/${place.key}/${card.name}`, target: card.name }),
    tutorialButton(`target:${card.name}`, title, b),
    el('div.acts', {}, el('button', { onclick: () => select(b.id) }, icon('return-arrow'), nameOf(b)), takeCard(place, values, card.name) && el('button.main', { onclick: () => removeTarget() }, icon('trash-can'), 'Delete')),
    about && el('p', {}, `${about}.`),
    names.map(k => settingsOf(b, place).find(s => s.name === k)).filter(Boolean).map(s => row(values, s, `${b.id}/${card.name}`, partOf(b))),
    place.kind !== 'addons' && shared.length > 0 && names.length > 0 && el('p.hint', {}, `Also changes the distance of "${shared.join('" and "')}"`));
}
// "rolls" has a numbered section for each result, so the ones after a removed result move up
const withoutRoll = (rolls, gone) => rolls.filter(r => +r.k !== gone).map(r => (+r.k > gone ? { ...r, k: String(r.k - 1) } : r));
// The names of the results of a dice, or of what the boss chooses from: a box for each, next to its number on the canvas
function resultNames(b, link, setting) {
  const word = partById(b.part).word ?? 'option', count = rowOf(b, link).length, names = rowNames(b, link, count);
  const save = list => { if (list.some(Boolean) || link.count) b.values.names = list.map((n, i) => n || (link.count ? `${word} ${i + 1}` : '')).join(' ; '); else delete b.values.names; };
  const act = run => { app.change(run); drawBlocks(); };
  const costs = () => (typeof b.values.costs === 'string' && b.values.costs.trim() ? b.values.costs.split(';').map(x => x.trim()) : null);
  return el('fieldset.rows', {}, el('legend', {}, setting?.label ?? 'Names'),
    names.map((n, i) => el('div.line', {}, el('input', { value: n, placeholder: `Name of ${word} ${i + 1}`, ariaLabel: `Name of ${word} ${i + 1}`, spellcheck: false, oninput: e => { names[i] = e.target.value.replace(/;/g, ''); app.change(() => save(names), `${b.id}/name${i}`); drawCanvas(); } }),
      count > 1 && el('button.x', { type: 'button', title: `Remove ${word} ${i + 1}`, disabled: b.rows[link.key][i]?.length > 0, onclick: () => act(() => { b.rows[link.key].splice(i, 1); names.splice(i, 1); save(names); const c = costs(); if (c) { c.splice(i, 1); b.values.costs = c.join(' ; '); } if (Array.isArray(b.values.rolls) && !(b.values.rolls = withoutRoll(b.values.rolls, i + 1)).length) delete b.values.rolls; }) }, '×'))),
    el('button', { type: 'button', disabled: count >= 24, onclick: () => act(() => { b.rows[link.key].splice(count, 0, []); names.push(''); save(names); }) }, `Add a ${word}`), setting?.hint && el('span.hint', {}, setting.hint));
}
function drawInspector(force = false) {
  const box = $('inspector'), at = selected && locate(selected);
  if (!force && box.contains(document.activeElement) && document.activeElement.matches('input:not([type=checkbox]),textarea')) return; // being typed in
  box.hidden = !at;
  if (!at) return;
  const { block: b, list, n } = at, part = partOf(b), rows = [];
  const place = picked && placeOf(b, picked.key);
  if (picked && !(place && cardsIn(place, valuesOf(b, place)).includes(picked.name))) picked = null;
  if (picked) return drawTargetInspector(box, b, place);
  const inside = b.on != null || (passive(b) && list !== alwaysOn()?.blocks);
  if (inside) rows.push(row(b, { name: 'lasts', type: 'number', label: 'How long this works after it starts', unit: 'seconds', blank: 'The rest of the round', hint: '' }, b.id));
  const act = (text, run, off, sign) => el('button', { disabled: off, onclick: () => { app.change(run); drawBlocks(); } }, sign && icon(sign), text);
  if (b.sound) {
    rows.push(b.sound.length > 1 && el('p', {}, 'The game picks one of these.'), b.sound.map((path, i) => el('label', {}, `Sound ${i + 1}`, app.soundInput(path, v => { app.change(() => { b.sound[i] = v; }, `${b.id}/${i}`); drawCanvas(); }))),
      app.soundAdder(path => { app.change(() => b.sound.push(path)); drawBlocks(); }, 'Add another sound'));
  } else if (!b.run && b.on == null) {
    if (part?.about) rows.unshift(el('p', {}, linkify(`${part.about}.`)));
    const known = new Set(part?.settings.map(s => s.name)), hidden = new Set();
    for (const l of part?.links ?? []) if (l.names === 'names' && b.rows?.[l.key]) { hidden.add('names'); rows.push(resultNames(b, l, part.settings.find(s => s.name === 'names'))); }
    if (b.values.duration === ALWAYS && list === alwaysOn()?.blocks) hidden.add('duration');
    const who = targetName(app.boss, b), about = s => (who && /the player from the trigger/i.test(s.label) ? { ...s, label: s.label.replace(/the player from the trigger/i, who[0].toLowerCase() + who.slice(1)) } : s);
    const all = [...(part ? shownSettings(part, b.values, hidden) : []), ...Object.keys(b.values).filter(k => !known.has(k)).map(name => ({ name, label: name, type: 'text' }))];
    const [main, extra] = splitSettings(part, all);
    const first = part?.category === 'sounds' && cardSounds(b, part); // what these cards are for
    if (first) rows.push(first);
    rows.push(main.map(s => row(b.values, aboutCards(b, about(s)), b.id, part)));
    if (extra.length) rows.push(el('details.more', { open: moreOpen, ontoggle: e => { moreOpen = e.target.open; } }, el('summary', {}, `${extra.length} more settings`), el('div', {}, extra.map(s => row(b.values, about(s), b.id, part)))));
    for (const l of part?.links ?? []) if (b.rows?.[l.key] && l.names !== 'names' && !rowCount(b, l)) {
      const options = b.rows[l.key];
      rows.push(el('div.row', {}, act(`Add a ${part.word ?? 'option'}`, () => options.push([])), act(`Remove the last ${part.word ?? 'option'}`, () => options.pop(), options.length < 2 || options.at(-1).length > 0)));
    }
    if (!first) rows.push(cardSounds(b, part));
    if (b.items) {
      b.items.forEach((item, i) => rows.push(el('details.item', { open: b.items.length < 3 }, el('summary', {}, item.values.name || `Spell ${i + 1}`),
        grouped(part.items.settings.filter(s => s.type !== 'slot to activate' && !s.hidden && !part.items.places.some(p => p.owns.includes(s.name)))).map(s => row(item.values, s, `${b.id}/${i}`)),
        el('button', { onclick: () => { app.change(() => b.items.splice(i, 1)); drawBlocks(); } }, 'Remove this spell'))));
      rows.push(el('button', { onclick: () => { app.change(() => b.items.push(newItem(part, b.items.length))); drawBlocks(); } }, 'Add a spell'));
    }
  }
  const swap = d => () => { list.splice(n, 1); list.splice(n + d, 0, b); };
  fill(box, el('h2', { title: part ? `${b.name}, ${part.plugin}` : b.name ?? '' }, icon(b.on != null ? TRIGGER_ICONS[b.on] : part?.icon ?? (b.sound ? 'sounds' : b.run ? 'chain' : 'other')), nameOf(b)),
    el('button.x', { title: 'Close', onclick: () => { selected = null; drawBlocks(); } }, '×'),
    demoBox(b),
    tutorialButton(tutorialOf(b), nameOf(b), b),
    el('div.acts', {}, act('Move up', swap(-1), !n, 'arrow-up'), act('Move down', swap(1), n === list.length - 1, 'plain-arrow'),
      act('Duplicate', () => { const c = freshCard(app.boss, copy(b)); list.splice(n + 1, 0, c); selected = c.id; }, hasSingle(b), 'files'), el('button.main', { onclick: () => askRemove(b.id) }, icon('trash-can'), 'Delete')),
    el('div.warnings', { dataset: { of: b.id } }, warningsOf(b.id)),
    rows);
}
