// What a boss sees of itself in the game: the hands of its class with a weapon in them, and every move they make.
// Follows Valve's public Source SDK 2013: tf_weaponbase.cpp picks the moves and their timing, tf_viewmodel.cpp and
// baseviewmodel_shared.cpp put the hands in view, and sequence_Transitioner.cpp blends one move into the next.
// tools/pack_tf2.py makes tf2/hands/ and tf2/first-person.json.
import * as THREE from 'three';
import { readSequences, lengthOf, poser } from './anim.js';
import { jiggler } from './jiggle.js';
import { look, makeMaterial } from './materials.js';
import { CLASS_NAMES } from './tf2.js';

const RAD = Math.PI / 180, STEP = 18, WIDTH = 24, GRAVITY = 800;
const EYES = { scout: 65, sniper: 75, soldier: 68, demo: 68, medic: 75, heavy: 75, pyro: 68, spy: 75, engineer: 68 };
const SAME = ' (critical)'; // on the name of a move that is in the list a second time
const DRAW_SECONDS = 0.5, SPIN_SECONDS = 0.75, HOOK_SECONDS = 0.5, CRIT_CHANCE = 0.15;
// Weapons that load one shot at a time
const ONE_BY_ONE = /scattergun|shotgun|rocketlauncher|grenadelauncher|pipebomblauncher|cannon$|raygun|pomson|sentry_revenge|soda_popper|pep_brawler/;
const MELEE = /bat|bottle|fireaxe|club|knife|fists|shovel|wrench|bonesaw|katana|sword|robot_arm|slap|stickbomb|breakable|saxxy/;
const HOLD = /minigun|flamethrower|medigun/, CHARGE = /compound_bow|pipebomblauncher/, MORTAR = /grenadelauncher|weapon_cannon$/;
const ROLES = ['primary', 'secondary', 'melee', 'pda', 'item1', 'item2', 'item3', 'item4', 'melee_allclass', 'secondary2', 'primary2'];
// The moves people can look at one by one: [name, activity, which weapons have it]. Without weapons, all of them do.
// The hands also have a few moves that no weapon of the game uses, such as those for a revolver of the Engineer
const KNIFE = /knife/, BALL = /bat_(wood|giftwrap)$/, SWING = /^(?!.*(fists|robot_arm))/, HORN = /buff_item/, POINTER = /laser_pointer/, HOOK = /grapplinghook/;
const MOVES = [
  ['Stand', 'ACT_VM_IDLE'], ['Stretch the fingers', 'ACT_ITEM1_VM_IDLE_2', POINTER], ['Stretch the fingers', 'ACT_ITEM2_VM_IDLE_2', /robot_arm/],
  ['Draw', 'ACT_VM_DRAW_DEPLOYED', /builder|sapper/], ['Draw', 'ACT_VM_DRAW'], ['Put away', 'ACT_VM_HOLSTER'],
  ['Attack', 'ACT_VM_HITCENTER', SWING], ['Left punch', 'ACT_VM_HITLEFT', /fists/], ['Right punch', 'ACT_VM_HITRIGHT', /fists/], ['Attack', 'ACT_ITEM2_VM_HITCENTER', /robot_arm/], ['Third hit', 'ACT_ITEM2_VM_SWINGHARD', /robot_arm/],
  ['Critical hit or backstab', 'ACT_VM_SWINGHARD', KNIFE], ['Critical hit', 'ACT_VM_SWINGHARD', /^(?!.*(knife|robot_arm))/],
  ['Hit the ball', 'ACT_VM_PRIMARYATTACK', BALL], ['Grab a ball', 'ACT_VM_PULLBACK_SPECIAL', BALL],
  ['Blow the horn', 'ACT_VM_SECONDARYATTACK', HORN], ['Attack', 'ACT_VM_PRIMARYATTACK', /^(?!.*(buff_item|laser_pointer|grapplinghook|bat_))/],
  ['Airblast', 'ACT_VM_SECONDARYATTACK', /flamethrower|fireball/], ['Keep spinning', 'ACT_VM_SECONDARYATTACK', /minigun/], ['Charged shot', 'ACT_PRIMARY_VM_PRIMARYATTACK_3', /particle_cannon/], ['Shove', 'ACT_SECONDARY_VM_ALTATTACK', /handgun_scout_primary/],
  ['Pull back', 'ACT_VM_PULLBACK', /^(?!.*(compound_bow|bat_|flamethrower|fireball))/], ['Start firing', 'ACT_MP_ATTACK_STAND_PREFIRE'], ['Stop firing', 'ACT_MP_ATTACK_STAND_POSTFIRE'],
  ['Fire the sentry', 'ACT_ITEM1_VM_RELOAD', POINTER], ['Stop firing the sentry', 'ACT_ITEM1_RELOAD_FINISH', POINTER],
  ['Pull the string', 'ACT_ITEM2_VM_CHARGE', /bow/], ['Aim', 'ACT_ITEM2_VM_IDLE_2', /bow/], ['Aim for too long', 'ACT_ITEM2_VM_CHARGE_IDLE_3', /bow/], ['Keep aiming for too long', 'ACT_ITEM2_VM_IDLE_3', /bow/], ['Lower the bow', 'ACT_ITEM2_VM_DRYFIRE', /bow/],
  ['Start reloading', 'ACT_RELOAD_START', /^(?!.*laser_pointer)/], ['Reload', 'ACT_VM_RELOAD', /^(?!.*laser_pointer)/], ['Stop reloading', 'ACT_RELOAD_FINISH', /^(?!.*laser_pointer)/],
  ['Raise for a backstab', 'ACT_BACKSTAB_VM_UP', KNIFE], ['Ready for a backstab', 'ACT_BACKSTAB_VM_IDLE', KNIFE], ['Lower after a backstab', 'ACT_BACKSTAB_VM_DOWN', KNIFE], ['Blocked backstab', 'ACT_MELEE_VM_STUN', KNIFE],
  ['Draw', 'ACT_GRAPPLE_DRAW', HOOK], ['Stand', 'ACT_GRAPPLE_IDLE', HOOK], ['Shoot the hook', 'ACT_GRAPPLE_FIRE_START', HOOK], ['The hook flies', 'ACT_GRAPPLE_FIRE_IDLE', HOOK], ['Start pulling', 'ACT_GRAPPLE_PULL_START', HOOK], ['Pull', 'ACT_GRAPPLE_PULL_IDLE', HOOK], ['Stop pulling', 'ACT_GRAPPLE_PULL_END', HOOK],
];

// The game has fields of view for a 4:3 screen. A wider one shows more at the sides and the same height
const upright = fov => 2 * Math.atan(Math.tan((fov * RAD) / 2) * 0.75) / RAD;
// Which move belongs to a weapon, as in s_viewmodelacttable
function moveOf(role, act) {
  if (!ROLES.includes(role)) return act; // Such as "building": a Sapper uses the moves without a role
  if (/HITCENTER$|SWINGHARD$/.test(act) && !/^melee/.test(role)) return act;
  if (/_ATTACK_STAND_/.test(act)) return /^(primary|secondary|melee|item[1-4])$/.test(role) ? act.replace('ACT_MP', `ACT_${role.toUpperCase()}`) : act;
  if (/^ACT_RELOAD_/.test(act)) return role === 'primary2' ? `ACT_PRIMARY_${act.slice(4)}_3` : /^(primary|secondary2?|item1)$/.test(role) ? `ACT_${role.toUpperCase()}_${act.slice(4)}` : act;
  if (role === 'primary2') return act === 'ACT_VM_RELOAD' ? 'ACT_PRIMARY_VM_RELOAD_3' : act.replace('ACT_VM', 'ACT_PRIMARY_VM');
  return /HITLEFT$|HITRIGHT$|^ACT_VM_.*SPECIAL$/.test(act) ? act : act.replace(/^ACT_VM/, `ACT_${role.toUpperCase()}_VM`);
}

export function createFirstPerson({ canvas, build, lights, floor, onInfo, onTime }) {
  const world = new THREE.PerspectiveCamera(50, 1, 3, 16000), near = new THREE.PerspectiveCamera(40, 1, 1, 2000), scene = new THREE.Scene();
  world.rotation.order = 'YXZ';
  scene.add(...lights);
  const body = new THREE.Group();
  body.matrixAutoUpdate = false;
  scene.add(body);

  let on = false, setup = null, armed = '', hands = null, weapon = null, moves = new Map(), put = null, note = '';
  let now = 0, playing = null, fading = [], idleAt = 0, attackAt = 0, chosen = '', paused = false, clip = 0, reloading = '', held = false, second = false, looking = false, looked = false, stage = '', mode = '', since = 0, combo = 0, spin = 0, spinning = 0, ballAt = 0, shoveAt = 0, tired = false, lowered = false;
  const feet = new THREE.Vector3(), eye = { yaw: Math.PI, pitch: 0 }, walk = new THREE.Vector3(), keys = new Set(), bob = { time: 0, speed: 0, up: 0, side: 0 };
  let fall = 0, height = 68;
  const fov = { world: 75, near: 54 };

  // ---------- The hands and the weapon ----------

  function drop(m) {
    if (!m) return;
    m.meshes.forEach(x => { x.removeFromParent(); x.geometry.dispose(); x.material.dispose(); });
    m.skeleton.dispose();
  }
  function dress(m, skin, missing) {
    const { mdl } = m.data, row = mdl.skins[skin] ?? mdl.skins[0] ?? [], made = new Map(), old = new Set(m.meshes.map(x => x.material));
    for (const mesh of m.meshes) {
      const n = row[mesh.userData.material] ?? mesh.userData.material;
      if (!made.has(n)) made.set(n, makeMaterial(mdl.materials[n], mdl.materialPaths, missing));
      mesh.material = made.get(n);
      mesh.visible = mesh.userData.model === 0;
      mesh.castShadow = mesh.receiveShadow = false;
    }
    old.forEach(x => x?.dispose());
  }
  // The hands' own moves, and those of the model they borrow from
  function readMoves(m) {
    const byName = new Map();
    const read = data => { for (const s of readSequences(data)) if (s.anim && !(s.flags & 0x800)) { const k = s.name.toLowerCase(); if (!byName.has(k)) byName.set(k, s); } };
    for (const data of [m.bytes, ...m.data.mdl.includes.map(look)]) if (data) try { read(data); } catch { /* a damaged file has no moves */ }
    const out = new Map();
    for (const s of byName.values()) if (s.activity) out.set(s.activity.toUpperCase(), [...(out.get(s.activity.toUpperCase()) ?? []), s]);
    return out;
  }

  // setup: { hands, weapon, cls, name, item, rules, speeds, skin, crits, show }. hands and weapon are paths of models
  function arm(next) {
    const now = JSON.stringify({ ...next, skin: 0 });
    if (now === armed) { if (setup.skin !== next.skin) { setup.skin = next.skin; if (hands) skins(); } report(); return; }
    armed = now;
    setup = next;
    drop(hands);
    drop(weapon);
    hands = weapon = put = null;
    moves = new Map();
    playing = null;
    fading = [];
    chosen = '';
    note = setup.problem ?? '';
    height = EYES[setup.cls] ?? 68;
    if (!note) try {
      hands = build(setup.hands);
      moves = readMoves(hands);
      const any = [...moves.values()][0]?.[0];
      if (any) put = poser(any, hands.data.mdl.bones);
      if (setup.weapon && look(setup.weapon)) {
        const made = build(setup.weapon), names = hands.data.mdl.bones.map(b => b.name.toLowerCase()), { bones } = made.data.mdl;
        const follow = bones.map(b => names.indexOf(b.name.toLowerCase()));
        weapon = { ...made, follow, loose: jiggler(bones, follow), local: bones.map((b, n) => (b.parent < 0 ? made.rest[n].clone() : made.rest[b.parent].clone().invert().multiply(made.rest[n]))), barrel: bones.findIndex(b => b.name.toLowerCase() === 'barrel') };
      }
      if (setup.name) body.add(...hands.meshes, ...(weapon?.meshes ?? []));
      skins();
    } catch (e) { note = e.message; }
    clip = shots();
    // The game first gives the normal weapon of the class. Its pose stays when the weapon of the boss has none
    const before = moves.get(setup.cls === 'spy' ? 'ACT_SECONDARY_VM_IDLE' : 'ACT_PRIMARY_VM_IDLE');
    if (before) start(before[0]);
    draw();
    if (hands) pose();
    report();
  }
  function skins() {
    const missing = [], { item = {}, rules, skin } = setup;
    dress(hands, item.skin?.[skin] ?? (rules.teams ? skin : 0), missing);
    if (hands.data.mdl.skins.length <= (item.skin?.[skin] ?? 0)) dress(hands, 0, missing);
    if (weapon) dress(weapon, item.skin?.[skin] ?? (rules.teams ? skin : 0), missing);
  }

  // ---------- Moves, as in CTFWeaponBase ----------

  const speed = kind => setup.speeds[kind] ?? 1;
  const shots = () => (setup.rules.clip > 0 ? Math.max(1, Math.round(setup.rules.clip * speed('clip'))) : 0);
  const { random } = Math;
  function translate(act, ball = now >= ballAt) {
    const { item = {}, rules, name } = setup;
    // A Demoman holds swords with one hand. The Sandman and the Wrap Assassin have their ball in the other hand
    const special = /weapon_(sword|katana)$/.test(name) ? setup.cls === 'demo' && item.role !== 'melee_allclass' : BALL.test(name) && ball;
    if (special && /^ACT_VM_/.test(act) && !/_SPECIAL$/.test(act)) act = `${act}_SPECIAL`;
    if (HOOK.test(name)) act = { ACT_VM_DRAW: 'ACT_GRAPPLE_DRAW', ACT_VM_IDLE: 'ACT_GRAPPLE_IDLE' }[act] ?? act;
    if (HORN.test(name) && !/HIT|SWING|RELOAD/.test(act)) act = act.replace(/^ACT_VM/, 'ACT_ITEM1_VM');
    return item.acts?.[act] ?? moveOf(item.role ?? rules.role, act);
  }
  function start(seq, rate = 1) {
    if (playing && !seq.snaps) fading.push({ ...playing, since: now, last: Math.min(playing.seq.fade[1], seq.fade[0]) }); else fading = [];
    playing = { seq, cycle: 0, rate };
  }
  // Starts a move. False when TF2 has none, and then the hands go on with what they did
  function send(act, rate = 1) {
    const list = moves.get(translate(act));
    if (!list) return false;
    let n = random() * list.reduce((sum, s) => sum + s.chance, 0);
    const seq = list.find(s => (n -= s.chance) < 0) ?? list[0];
    start(seq, rate);
    playing.act = act;
    idleAt = now + lengthOf(seq);
    if (!/_INSPECT_/.test(act)) stage = '';
    return true;
  }
  function draw() {
    const slow = speed('draw') * (speed('sword') > 1 ? 1.75 : 1);
    const rate = Math.min(12, (0.67 / DRAW_SECONDS) / slow);
    ballAt = 0;
    tired = false;
    if (!/builder|sapper/.test(setup.name) || !send('ACT_VM_DRAW_DEPLOYED', rate)) send('ACT_VM_DRAW', rate);
    attackAt = now + DRAW_SECONDS * slow;
    mode = reloading = '';
  }
  const doing = act => playing?.act === act;
  function idle() {
    if (idleAt > now || mode || stage) return;
    // The Gunslinger after its third hit, and the Wrangler after five seconds of firing
    if (tired) { tired = false; if (send(POINTER.test(setup.name) ? 'ACT_ITEM1_VM_IDLE_2' : 'ACT_ITEM2_VM_IDLE_2')) return; }
    send('ACT_VM_IDLE');
  }
  const wait = () => (setup.rules.delay ?? 0.8) * speed('fire');
  const isMelee = () => MELEE.test(setup.name);
  function hit() {
    const { name, rules } = setup;
    if (isMelee()) {
      const crit = setup.crits && random() < CRIT_CHANCE;
      if (/fists/.test(name)) send(crit ? 'ACT_VM_SWINGHARD' : second ? 'ACT_VM_HITRIGHT' : 'ACT_VM_HITLEFT');
      else if (/robot_arm/.test(name)) { combo = now - attackAt < 0.5 ? (combo + 1) % 3 : 0; send(combo === 2 ? 'ACT_VM_SWINGHARD' : 'ACT_VM_HITCENTER') || send(combo === 2 ? 'ACT_ITEM2_VM_SWINGHARD' : 'ACT_ITEM2_VM_HITCENTER'); tired = combo === 2; } else if (!(crit && send('ACT_VM_SWINGHARD'))) send('ACT_VM_HITCENTER');
      attackAt = now + wait();
      idleAt = attackAt + (rules.empty ?? 0);
      return;
    }
    if (shots()) { if (!clip) { reload(); return; } clip--; }
    reloading = '';
    // A horn plays to the end, and then waits for the next click. CTFBuffItem::PrimaryAttack sends this move for both teams
    if (HORN.test(name)) { held = false; send('ACT_VM_SECONDARYATTACK'); attackAt = idleAt; return; }
    send('ACT_VM_PRIMARYATTACK');
    attackAt = now + wait();
  }
  // What the right mouse button does. The minigun and fists are in holdOn and think, and the bow is in chargeOn
  function other() {
    const { name } = setup;
    if (BALL.test(name) && now >= ballAt) { send('ACT_VM_PRIMARYATTACK'); attackAt = now + 0.25; ballAt = now + 10; } else if (/handgun_scout_primary/.test(name)) { send('ACT_SECONDARY_VM_ALTATTACK'); attackAt = now + 0.6; shoveAt = now + 1.5; reloading = ''; } else if (/flamethrower|fireball/.test(name)) { mode = ''; send('ACT_VM_SECONDARYATTACK'); attackAt = now + 1; } else if (/particle_cannon/.test(name)) {
      if (clip < shots()) { reload(); return; }
      send('ACT_PRIMARY_VM_PRIMARYATTACK_3');
      clip = 0;
      attackAt = now + 2 + wait(); // it charges for two seconds
    }
  }
  function reload() {
    if (!shots() || clip >= shots() || reloading || isMelee()) return;
    reloading = ONE_BY_ONE.test(setup.name) ? 'start' : 'whole';
    const rate = 1 / speed('reload'), { rules } = setup;
    const known = send(reloading === 'start' ? 'ACT_RELOAD_START' : 'ACT_VM_RELOAD', rate);
    idleAt = now + (known ? lengthOf(playing.seq) - (reloading === 'whole' ? 0.2 : 0) : reloading === 'start' ? 0.1 : rules.reload ?? 0.5) / rate;
  }
  function reloadOn() {
    if (!reloading || idleAt > now) return;
    const rate = 1 / speed('reload');
    if (reloading === 'whole') { clip = shots(); reloading = ''; if (playing) idleAt = now + 0.2 / rate; return; }
    if (reloading === 'shell') clip++;
    if (clip >= shots()) { reloading = ''; send('ACT_RELOAD_FINISH'); return; }
    reloading = 'shell';
    const known = send('ACT_VM_RELOAD', rate);
    idleAt = now + (known && !/grenadelauncher|cannon/.test(setup.name) ? lengthOf(playing.seq) : setup.rules.reload ?? 0.5) / rate;
  }
  // Weapons that fire for as long as the button is down
  function holdOn() {
    const pull = held || (second && /minigun/.test(setup.name)), minigun = /minigun/.test(setup.name);
    if (pull && !mode && now >= attackAt) { mode = 'before'; since = now; if (/flame/.test(setup.name) || !send('ACT_MP_ATTACK_STAND_PREFIRE')) idleAt = now; }
    if (mode === 'before' && (minigun ? now - since >= SPIN_SECONDS : now >= idleAt)) mode = 'firing';
    if (mode === 'firing' && pull) { const act = held ? 'ACT_VM_PRIMARYATTACK' : 'ACT_VM_SECONDARYATTACK'; if (!doing(act) || (!playing.seq.loops && playing.cycle >= 1)) send(act); }
    if (mode === 'firing' && !pull) { mode = ''; send('ACT_MP_ATTACK_STAND_POSTFIRE'); attackAt = now + 0.1; }
    spinning += ((mode ? 20 : 0) - spinning > 0 ? 0.1 : -0.1) * 66 * passed; // radians in a second
    spinning = Math.max(0, Math.min(20, spinning));
    spin += spinning * passed;
  }
  // After how many seconds a weapon fires by itself. A bow never does, and the Loose Cannon has a number of its own
  const full = () => (/pipebomb/.test(setup.name) ? 4 * speed('charge') : setup.speeds.mortar || Infinity);
  function chargeOn() {
    // The right mouse button lowers the bow, until both are up again
    if (second && mode && /bow/.test(setup.name)) { mode = ''; lowered = true; attackAt = now + 1; send('ACT_ITEM2_VM_DRYFIRE'); }
    if (lowered) { if (held || second) return; lowered = false; }
    if (held && !mode && now >= attackAt) { if (shots() && !clip) { reload(); return; } mode = 'pulled'; since = now; reloading = ''; send(/bow/.test(setup.name) ? 'ACT_ITEM2_VM_CHARGE' : 'ACT_VM_PULLBACK'); } else if (mode && (!held || now - since >= full())) { mode = ''; hit(); }
    // After five seconds the arm gets tired
    if (mode && /bow/.test(setup.name) && idleAt <= now) send(now - since < 5 ? 'ACT_ITEM2_VM_IDLE_2' : doing('ACT_ITEM2_VM_CHARGE_IDLE_3') || doing('ACT_ITEM2_VM_IDLE_3') ? 'ACT_ITEM2_VM_IDLE_3' : 'ACT_ITEM2_VM_CHARGE_IDLE_3');
  }
  // The Wrangler, for as long as the sentry fires
  function pointOn() {
    if (held && !mode && now >= attackAt) { mode = 'firing'; since = now; send('ACT_ITEM1_VM_RELOAD'); } else if (!held && mode) { mode = ''; tired = now - since > 5; send('ACT_ITEM1_RELOAD_FINISH'); }
  }
  // The hook flies for a moment, and then it pulls
  function hookOn() {
    if (held && !mode && now >= attackAt) { mode = 'flies'; since = now; send('ACT_GRAPPLE_FIRE_START'); } else if (!held && mode) { mode = ''; send('ACT_GRAPPLE_PULL_END'); } else if (mode === 'flies' && now - since > HOOK_SECONDS) { mode = 'pulls'; send('ACT_GRAPPLE_PULL_START'); } else if (mode && idleAt <= now) send(mode === 'flies' ? 'ACT_GRAPPLE_FIRE_IDLE' : 'ACT_GRAPPLE_PULL_IDLE');
  }
  // Looks at the weapon for as long as the key is down, as in HandleInspect
  function inspectOn() {
    const next = part => { if (send(`ACT_${(setup.item?.slots?.[setup.cls] ?? setup.slot ?? 'primary').toUpperCase()}_VM_INSPECT_${part}`)) stage = part; };
    if (looking && !looked) { stage = ''; next('START'); } else if (!looking && stage === 'IDLE') next('END');
    else if (stage && idleAt < now) { if (stage === 'START') next(looking ? 'IDLE' : 'END'); else if (stage === 'END') stage = ''; }
    looked = looking;
  }
  let passed = 0;
  function think() {
    if (second && now >= attackAt && now >= shoveAt && !/fists|minigun|bow/.test(setup.name)) other();
    if (HOLD.test(setup.name)) holdOn();
    else if (POINTER.test(setup.name)) pointOn();
    else if (HOOK.test(setup.name)) hookOn();
    else if (CHARGE.test(setup.name) || (setup.speeds.mortar && MORTAR.test(setup.name))) chargeOn();
    else if ((held || (second && /fists/.test(setup.name))) && now >= attackAt && !(reloading === 'whole')) hit();
    reloadOn();
    inspectOn();
    if (shots() && !clip && !reloading && now >= attackAt && idleAt <= now) reload();
    idle();
  }

  // ---------- Info for the page ----------

  // Every move this weapon has. A name comes twice when TF2 picks one of them each time
  function list() {
    const out = [], seen = new Set(), slot = setup.item?.slots?.[setup.cls] ?? setup.slot ?? 'primary';
    const inspect = [['Start inspecting', 'START'], ['Inspect', 'IDLE'], ['Stop inspecting', 'END']].map(([label, part]) => [label, `ACT_${slot.toUpperCase()}_VM_INSPECT_${part}`]);
    const add = (label, act, end = '') => {
      const found = (moves.get(act) ?? []).filter(s => !seen.has(s));
      found.forEach((s, n) => { seen.add(s); out.push({ name: s.name, label: `${label}${n ? ` ${n + 1}` : ''}${end}` }); });
      return found.length;
    };
    const fits = MOVES.filter(([, act, of]) => (of ? of.test(setup.name) : true) && !(isMelee() ? /PRIMARYATTACK|RELOAD|PULLBACK$|FIRE$/.test(act) && !BALL.test(setup.name) : /HIT|SWING/.test(act)));
    for (const [label, act] of [...fits, ...inspect]) {
      if (act === 'ACT_VM_DRAW' && out.some(m => m.label === label)) continue; // a Sapper has a draw of its own
      const hit = moves.get(translate('ACT_VM_HITCENTER', true))?.[0];
      // Many hands have no critical hit of their own for weapons that all classes share. TF2 then plays the normal one
      if (!add(label, translate(act, true)) && label.startsWith('Critical') && hit) out.push({ name: hit.name + SAME, label: 'Critical hit, same as Attack' });
    }
    if (BALL.test(setup.name)) for (const [label, act] of fits) if (/^ACT_VM_(IDLE|DRAW|HITCENTER|SWINGHARD)$/.test(act)) add(label, translate(act, false), ', without the ball');
    return out;
  }
  function warning() {
    const has = act => moves.has(translate(act)), who = `${/^e/.test(setup.cls) ? 'An' : 'A'} ${CLASS_NAMES[setup.cls]}`, { name, item } = setup;
    if (note) return note;
    if (!setup.name) return 'Without a weapon, TF2 shows no hands in first person.';
    if (!item) return 'This weapon is not on the list of the site, so only the hands are here.';
    if (item.none) return 'TF2 shows nothing in the hands for this item.';
    const hits = isMelee() ? (/fists/.test(name) ? has('ACT_VM_HITLEFT') : /robot_arm/.test(name) ? moves.has('ACT_ITEM2_VM_HITCENTER') : has('ACT_VM_HITCENTER')) : has('ACT_VM_PRIMARYATTACK');
    const text = [];
    if (!has('ACT_VM_IDLE') && !has('ACT_VM_DRAW')) text.push(`${who} has no animation in TF2 for holding this weapon. The hands stay in the pose of the class’s normal weapon.`);
    if (!hits && !/pda|builder|sapper|laser_pointer|mechanical_arm|lunchbox|buff_item|grapplinghook|parachute/.test(name)) text.push(isMelee() && has('ACT_VM_SWINGHARD') ? `${who} only swings this on a critical hit, because TF2 has no animation for normal hits. They still work.` : `${who} has no animation in TF2 for attacking with this weapon. Attacks still work.`);
    if (setup.custom) text.push('In first person, players see the normal model of this weapon. Only others see the custom one.');
    if (setup.arms) text.push('Drop in the files of the arms to see them.');
    return text.join(' ');
  }
  const report = () => { if (on && setup) onInfo({ moves: list(), chosen, note: warning() }); };
  // Repeats one move. Without a name, the hands do what they do in the game
  function choose(name) {
    chosen = '';
    const seq = [...moves.values()].flat().find(s => s.name === name.replace(SAME, ''));
    if (seq) { fading = []; playing = null; start(seq); chosen = name; mode = reloading = ''; } else draw();
    report();
  }

  // ---------- Every picture ----------

  const eased = part => (part <= 0 ? 0 : part * part * (3 - 2 * part));
  function animate() {
    if (!hands) return;
    for (const p of [playing, ...fading]) if (p) {
      p.cycle += (passed * p.rate) / lengthOf(p.seq);
      if (p.seq.loops || (p === playing && chosen)) p.cycle %= 1; else p.cycle = Math.min(1, p.cycle);
    }
    fading = fading.filter(f => now - f.since < f.last);
    pose(passed);
  }
  // Without seconds, the loose parts of the weapon go to where they belong
  function pose(seconds = 0) {
    const at = hands.joints.map(j => j.matrixWorld);
    if (playing && put) put([[playing.seq, playing.cycle, 1], ...fading.slice().reverse().map(f => [f.seq, f.cycle, eased(1 - (now - f.since) / f.last)])], at);
    else at.forEach((m, n) => m.copy(hands.rest[n]));
    hands.skeleton.update();
    if (!weapon) return;
    weapon.loose?.begin(seconds, spot.makeTranslation(world.position).multiply(body.matrix));
    weapon.data.mdl.bones.forEach((b, n) => {
      const to = weapon.joints[n].matrixWorld;
      if (weapon.follow[n] >= 0) to.copy(at[weapon.follow[n]]);
      else if (n === weapon.barrel) to.multiplyMatrices(weapon.joints[b.parent].matrixWorld, turn.makeRotationZ(spin).copyPosition(weapon.local[n]));
      else if (b.parent >= 0) to.multiplyMatrices(weapon.joints[b.parent].matrixWorld, weapon.local[n]);
      else to.copy(weapon.local[n]);
      weapon.loose?.bend(n, to);
    });
    weapon.skeleton.update();
  }
  const turn = new THREE.Matrix4(), spot = new THREE.Matrix4();

  const ray = new THREE.Raycaster(), DOWN = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3(), ahead = new THREE.Vector3();
  function hitWorld(origin, way, far) {
    ray.set(origin, way);
    ray.near = 0;
    ray.far = far;
    const all = floor();
    return all ? ray.intersectObjects(all, false)[0] : null;
  }
  function ground(x, z) { return floor() ? hitWorld(from.set(x, feet.y + STEP, z), DOWN, 2000)?.point.y : 0; }
  // Speeds up and slows down as players do
  function move() {
    const wish = new THREE.Vector3((keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0), 0, (keys.has('s') ? 1 : 0) - (keys.has('w') ? 1 : 0)), top = Math.min(520, setup?.speed || 340);
    if (wish.lengthSq()) wish.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), eye.yaw);
    const fast = walk.length();
    if (fast) walk.multiplyScalar(Math.max(0, fast - Math.max(fast, 100) * 4 * passed) / fast);
    if (wish.lengthSq()) { const more = top - walk.dot(wish); if (more > 0) walk.addScaledVector(wish, Math.min(10 * top * passed, more)); }
    if (walk.lengthSq() < 1) walk.set(0, 0, 0);
    for (const axis of ['x', 'z']) {
      const d = walk[axis] * passed;
      if (!d) continue;
      ahead.set(0, 0, 0)[axis] = Math.sign(d);
      const to = { x: feet.x, z: feet.z };
      to[axis] += d;
      const y = ground(to.x, to.z);
      if (y === undefined || hitWorld(from.set(feet.x, feet.y + 40, feet.z), ahead, WIDTH + Math.abs(d))) walk[axis] = 0; else feet[axis] = to[axis];
    }
    if (walk.lengthSq() || fall || feet.y > 0.1) {
      const y = ground(feet.x, feet.z) ?? feet.y;
      if (feet.y > y + STEP || fall) { fall += GRAVITY * passed; feet.y -= fall * passed; if (feet.y <= y) { feet.y = y; fall = 0; } } else feet.y = y;
    }
  }
  // CalcViewModelBobHelper
  function sway() {
    const speedNow = walk.length(), change = 320 * passed;
    bob.speed = Math.min(320, Math.max(bob.speed - change, Math.min(bob.speed + change, speedNow)));
    bob.time += passed * Math.max(0, Math.min(1, bob.speed / 320));
    const wave = length => { const c = (bob.time % length) / length; return Math.sin(c < 0.5 ? (Math.PI * c) / 0.5 : Math.PI + (Math.PI * (c - 0.5)) / 0.5); };
    const size = bob.speed * 0.005, of = w => Math.max(-7, Math.min(4, size * 0.3 + size * 0.7 * w));
    bob.up = of(wave(0.8));
    bob.side = of(wave(1.6));
  }
  const view = new THREE.Matrix4(), tilt = new THREE.Matrix4(), shift = new THREE.Vector3(), SOURCE = new THREE.Matrix4().set(0, -1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, 0, 0, 0, 1);
  const angles = new THREE.Euler();
  function place() {
    world.position.set(feet.x, feet.y + height, feet.z);
    world.rotation.set(eye.pitch, eye.yaw, 0, 'YXZ');
    near.quaternion.copy(world.quaternion);
    // Forward, up in the world and to the right
    shift.set(bob.side * 0.2, 0, -bob.up * 0.4).applyQuaternion(world.quaternion);
    shift.y += bob.up * 0.1;
    view.makeRotationFromEuler(angles.set(eye.pitch + bob.up * 0.4 * RAD, eye.yaw - bob.side * 0.3 * RAD, -bob.up * 0.5 * RAD, 'YXZ')).setPosition(shift);
    body.matrix.copy(view);
    if (setup?.item?.flip) body.matrix.multiply(tilt.makeScale(-1, 1, 1));
    body.matrix.multiply(SOURCE);
  }
  function step(seconds) {
    if (!setup) return;
    passed = seconds;
    move();
    sway();
    place();
    if (!paused) { now += passed; if (!chosen) think(); animate(); if (playing) onTime(playing.cycle); }
    if (tapped) held = false;
    fresh = tapped = false;
  }
  function render(renderer, stage) {
    renderer.render(stage, world);
    if (!hands) return;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(scene, near);
    renderer.autoClear = true;
  }
  function resize(aspect) {
    for (const [camera, of] of [[world, fov.world], [near, fov.near]]) { camera.aspect = aspect; camera.fov = upright(of); camera.updateProjectionMatrix(); }
  }

  // ---------- Mouse, keys and fingers ----------

  const locked = () => document.pointerLockElement === canvas, SENSITIVITY = 0.0022;
  const turnBy = (x, y) => { eye.yaw -= x * SENSITIVITY; eye.pitch = Math.max(-89 * RAD, Math.min(89 * RAD, eye.pitch - y * SENSITIVITY)); };
  let drag = null, fresh = false, tapped = false; // a quick tap still lasts one picture
  const live = () => { if (chosen) choose(''); if (paused) onInfo({ moves: list(), chosen, note: warning(), play: true }); };
  const press = (button, down) => { if (down) live(); if (button === 0) { if (down) held = fresh = true; else if (fresh) tapped = true; else held = false; } else if (button === 2) second = down; };
  canvas.addEventListener('contextmenu', e => { if (on) e.preventDefault(); });
  canvas.addEventListener('pointerdown', e => {
    if (!on) return;
    canvas.focus?.();
    if (locked()) { press(e.button, true); return; }
    drag = { x: e.clientX, y: e.clientY, far: 0, id: e.pointerId };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!on) return;
    if (locked()) { turnBy(e.movementX, e.movementY); return; }
    if (drag?.id !== e.pointerId) return;
    const x = e.clientX - drag.x, y = e.clientY - drag.y;
    drag.far += Math.abs(x) + Math.abs(y);
    Object.assign(drag, { x: e.clientX, y: e.clientY });
    turnBy(-x * 1.5, -y * 1.5); // the place moves along with the finger
  });
  addEventListener('pointerup', e => {
    if (locked()) { press(e.button, false); return; }
    if (!on || drag?.id !== e.pointerId) return;
    const tap = drag.far < 6;
    drag = null;
    if (!tap) return;
    const once = () => { press(0, true); press(0, false); };
    if (e.pointerType !== 'mouse') { once(); return; }
    // Some places, such as a preview inside another page, don't let a page have the mouse
    try { const asked = canvas.requestPointerLock?.(); if (asked?.catch) asked.catch(once); else if (!asked && !canvas.requestPointerLock) once(); } catch { once(); }
  });
  document.addEventListener('pointerlockchange', () => { if (!locked()) { held = second = looking = false; keys.clear(); } });
  addEventListener('keydown', e => {
    if (!on || e.ctrlKey || e.metaKey || e.altKey || !(locked() || document.activeElement === canvas)) return;
    const k = e.code.replace(/^Key/, '').toLowerCase();
    if ('wasd'.includes(k) && k.length === 1) keys.add(k);
    else if (k === 'r' && !e.repeat) { live(); reload(); } else if (k === 'f' && !e.repeat) inspect(true); else if (k === 'escape' && locked()) document.exitPointerLock(); else return;
    e.preventDefault();
  });
  addEventListener('keyup', e => { const k = e.code.replace(/^Key/, '').toLowerCase(); keys.delete(k); if (k === 'f') looking = false; });
  addEventListener('blur', () => { keys.clear(); held = second = looking = false; });
  function inspect(down) {
    if (down) live();
    looking = down;
  }

  function show(value) {
    on = value;
    if (!on && locked()) document.exitPointerLock();
    keys.clear();
    held = second = looking = false;
    weapon?.loose?.rest();
    if (on) { feet.set(0, 0, 0); walk.set(0, 0, 0); fall = 0; canvas.tabIndex = 0; } else canvas.removeAttribute('tabindex');
    report();
  }
  return {
    arm, show, step, render, resize, choose, fov, world, near, eye, feet,
    get on() { return on; },
    pause(value) { paused = value; weapon?.loose?.rest(); },
    skin(n) { if (!setup) return; setup.skin = n; if (hands) skins(); },
    seek(part) { if (!playing) return; fading = []; playing.cycle = part; pose(); },
    reload() { live(); reload(); }, inspect, press,
  };
}
