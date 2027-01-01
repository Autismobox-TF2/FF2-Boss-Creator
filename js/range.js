// The pop-up next to a setting that is a distance. It shows the boss on open ground with everything in range lit up, and follows
// what people type. koth_badlands itself is too narrow for it, so this is flat ground with things of that map.
import * as THREE from 'three';
import { el, fill } from './dom.js';
import { loadFigure } from './figure.js';
import { cardsIn, hasSection, num, partsIn } from './targets.js';
import { texture } from './materials.js';
import { makeProps, makeSky } from './stage.js';
import { classModel, hasTf2, inTf2, loadPack } from './tf2.js';

// ---------- What a distance is measured from ----------

// Where the middle of each range is: the boss, an enemy, a spot on the map where something hits, or "front", which is a single
// distance in front of the boss. Most follow from the name and the description, and these don't. null is not a range
const FROM = {
  'special_projectile_blast/distance': 'enemy', 'special_projectile_blast/radius': 'spot', 'special_black_hole/radius': 'spot', 'special_rockets/explosion radius': 'spot', 'special_rockets/explosion distance': null,
  'special_jar/radius': 'spot', 'rage_explosive_dance/radius': 'spot', 'rage_mark/blast radius': 'enemy', 'rage_tether_bomb/range': 'enemy', 'rage_hammer/push distance': 'enemy', 'rage_totem/enemy distance': 'place', 'rage_totem/ally distance': 'place',
  'rage_projectiles/blast radius': 'spot', 'rage_explosive_shots/radius': 'spot', 'rage_pumpkins/radius': 'spot', 'rage_trap/reach': 'spot', 'rage_lightning_orb/radius': 'spot', 'rage_parasite/reach': 'enemy', 'rage_parasite/radius': 'enemy',
  'rage_sky_dive/decoy radius': 'boss', 'rage_swallow/radius': 'boss', 'rage_sentry_buster/radius': 'boss', 'special_rolling/reach': 'boss', 'rage_debris/reach': null, 'rage_touch/reach': null, 'rage_trap/height': null,
  'spawn_many_objects_on_death/distance': null, 'spawn_many_objects_on_kill/distance': null,
};
// Where 0 means no limit
const ENDLESS = ['rage_time_stop/distance', 'rage_gaze/distance', 'rage_check/distance'];

// Which range a setting has: { from, radius }, or null when it isn't one. An endless range has the radius Infinity
export function rangeOf(part, values, s) {
  const key = `${part?.name}/${s.name}`;
  let from = FROM[key];
  if (from === null || !(s.unit === 'units' || s.name === 'where distance') || (!from && !/distance|radius|range|reach|^scare$|^start$|^end$/.test(s.name) && part.name !== 'special_sense')) return null;
  if (!from) from = /in front of the boss/i.test(s.label) ? 'front' : /the boss/i.test(s.label) || !/radius|^reach$/.test(s.name) ? 'boss' : 'place';
  if (from === 'place') {
    const where = part.places.find(p => p.kind === 'where'), who = part.places.find(p => p.key === 'who'), card = cardsIn(where ?? who ?? { kind: 'who', settings: [] }, values);
    const list = [where, who].find(p => p?.list && hasSection(p, values)), first = list && partsIn(list, values)[0].part;
    if (list) from = first.who === 'boss' && partsIn(list, values).length === 1 ? 'boss' : ['spot', 'random spot'].includes(first.who) && (first.around ?? 'boss') === 'boss' ? 'boss' : ['spot', 'random spot'].includes(first.who) && first.around === 'look' ? 'spot' : 'enemy';
    else from = card.length === 1 && card[0] === 'boss' ? 'boss' : where && card[0] === 'look' ? 'spot' : where || who ? 'enemy' : 'boss';
  }
  const text = values[s.name] || (s.blank ? '' : s.example), number = parseFloat(text);
  if (!text || (number === 0 && ENDLESS.includes(key))) return { from, radius: Infinity };
  return Number.isFinite(number) && number >= 0 ? { from, radius: number } : null;
}

// The same for a setting of a target card. A cone or line in front of the boss is angle in degrees or width in units
export function rangeOfPart(part, s) {
  if (!['distance', 'min distance', 'around distance'].includes(s.name)) return null;
  const around = part.around?.toLowerCase() || 'boss', blank = part[s.name] == null || part[s.name] === '', from = s.name === 'around distance' || around === 'boss' ? 'boss' : around === 'look' ? 'spot' : 'enemy', moved = ['forward', 'right', 'up'].some(k => num(part[k]));
  const shape = s.name !== 'around distance' && from === 'boss' && !moved ? { angle: num(part.angle), width: num(part.width) } : {};
  if (moved && s.name !== 'around distance') return null; // the spot isn't where the picture has it
  return blank ? { from, radius: s.name === 'min distance' ? 0 : Infinity, ...shape } : num(part[s.name]) >= 0 ? { from, radius: num(part[s.name]), ...shape } : null;
}

// ---------- The picture ----------

const WIDE = 400, TALL = 250, AHEAD = 420, MARK = 20; // AHEAD is how far from the boss a spot or an enemy is
const COLOR = new THREE.Color(0xffa02e);
// Where enemies stand around the middle: how far, and at which angle
const PLACES = [[75, 110], [150, 75], [240, 320], [340, 160], [450, 35], [560, 250], [700, 335], [850, 80], [1000, 190], [1200, 20], [1450, 275], [1700, 100]];
const uniforms = { rangeAt: { value: new THREE.Vector3() }, rangeFrom: { value: new THREE.Vector3() }, rangeWide: { value: 0 }, rangeLine: { value: 0 }, rangeAngle: { value: 0 }, rangeLane: { value: 0 }, rangeColor: { value: COLOR } };

// Lights up what is in range. A player counts from the feet, as in the game, and is dark when out of range
function lightUp(material, player) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = (s, renderer) => {
    before.call(material, s, renderer);
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRange;').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 rangeSpot = vec4(${player ? '0.0, 0.0, 0.0' : 'transformed'}, 1.0);
      #ifdef USE_INSTANCING
        rangeSpot = instanceMatrix * rangeSpot;
      #endif
      vRange = (modelMatrix * rangeSpot).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRange; uniform vec3 rangeAt; uniform vec3 rangeFrom; uniform vec3 rangeColor; uniform float rangeWide; uniform float rangeLine; uniform float rangeAngle; uniform float rangeLane;\n  // How far outside of a cone or line in front of the boss, who looks along Z here. Below 0 is inside\n  float rangeBeside(vec2 off) { float far = -100000.0; if (rangeAngle > 0.0) { float turn = atan(abs(off.x), off.y) - rangeAngle; far = turn < 1.57 ? length(off) * sin(turn) : length(off); } if (rangeLane > 0.0) far = max(far, max(abs(off.x) - rangeLane * 0.5, -off.y)); return far; }').replace('#include <opaque_fragment>', `
      float rangeFar = distance(vRange, rangeAt), rangeOut = rangeBeside(vRange.xz - rangeFrom.xz);
      ${player ? 'if (rangeFar > rangeWide || rangeOut > 0.0) outgoingLight = vec3(dot(outgoingLight, vec3(0.3, 0.6, 0.1)) * 0.3);' : `
      float rangeEdge = max(rangeFar - rangeWide, rangeOut);
      if (rangeLine > 0.0) { // from the boss to the spot
        vec2 way = rangeAt.xz - rangeFrom.xz, off = vRange.xz - rangeFrom.xz;
        rangeEdge = min(rangeEdge, distance(off, way * clamp(dot(off, way) / max(dot(way, way), 1.0), 0.0, 1.0)) - 3.0);
      }
      float rangePixel = max(fwidth(rangeEdge), 0.01);
      outgoingLight = rangeEdge < 0.0 ? mix(outgoingLight, rangeColor * (0.35 + dot(outgoingLight, vec3(0.5))), 0.4) : outgoingLight * 0.72;
      outgoingLight = mix(rangeColor * 1.3, outgoingLight, smoothstep(1.5, 2.5, abs(rangeEdge) / rangePixel));`}
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => `${key}range${!!player}`;
}

// What stands on the ground: path, x, y, z, pitch, yaw, roll, skin
const PROPS = [
  ['props_mining/rock006c', -330, 520, -10, 0, 40, 0], ['props_mining/rock006b', 620, -560, -6, 0, 200, 0], ['props_mining/rock006b', -760, -330, -6, 0, 80, 0], ['props_mining/rock006c', 1150, 620, -12, 0, 120, 0], ['props_mining/rock006c', -1250, 900, -12, 0, 300, 0], ['props_mining/rock006b', 300, 1350, -6, 0, 10, 0], ['props_mining/rock006c', 250, -1500, -12, 0, 75, 0],
  ['props_badlands/barrel03', -260, -300, 0, 0, 20, 0, 1], ['props_badlands/barrel03', -290, -262, 0, 0, 80, 0, 1], ['props_badlands/barrel03', 760, 330, 0, 0, 20, 0], ['props_badlands/barrel03', 800, 350, 0, 0, 60, 0], ['props_2fort/tire001', -215, -255, 4, 0, 0, 0],
  ['props_vehicles/train_flatcar_leveltop', -900, 520, 0, 0, 60, 0], ['props_trainyard/train_billboard001', -1000, -900, -10, 0, 45, 0], ['props_trainyard/train_signal001', 180, 800, 0, 0, 30, 0],
  ...[[170, 260], [-420, 150], [520, 250], [330, -330], [-160, 760], [900, -200], [-620, -700], [1000, 200], [-1100, 100], [650, 950], [-350, -1150], [1350, -500]].map(([x, y], n) => [`props_foliage/${['grass_02', 'shrub_03b', 'grass_01', 'shrub_03_cluster'][n % 4]}`, x, y, 0, 0, n * 77, 0]),
].map(([path, ...rest]) => [`models/${path}.mdl`, ...rest, ...(rest.length < 7 ? [0] : [])]);
const GROUND = 9000; // how wide it is

// Dirt with patches of stone, as in koth_badlands
function makeGround() {
  const side = 90, g = new THREE.PlaneGeometry(GROUND, GROUND, side, side), at = g.attributes.position, uv = g.attributes.uv, colors = new Uint8Array(at.count * 4).fill(255);
  for (let n = 0; n < at.count; n++) {
    const x = at.getX(n), y = at.getY(n), high = Math.sin(x / 310 + Math.sin(y / 190)) + Math.sin(y / 270 + Math.sin(x / 230) * 1.3);
    uv.setXY(n, x / 256, y / 256);
    colors[n * 4 + 3] = Math.max(0, Math.min(255, high * 150));
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 4, true));
  const layer = (name, extra) => Object.assign(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: texture(inTf2(`materials/nature/${name}.vtf`)), ...extra })), { receiveShadow: true });
  const over = layer('rockground008', { vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  over.renderOrder = -1;
  return [layer('ground_06'), over];
}

// The open ground with the sky and the sun, for a picture of its own. Everything in world is in the space of the game: X is where
// the boss looks, and Z is up. more are other things that stand there. null when the browser can't show 3D
export function makeField(more = [], shadows = 2048) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { return null; }
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  const sun = new THREE.DirectionalLight(0xffe2b8, 3), scene = new THREE.Scene(), world = new THREE.Group(), camera = new THREE.PerspectiveCamera(40, 1.6, 4, 16000);
  scene.add(new THREE.HemisphereLight(0xfff3dd, 0x7a6250, 2.7), sun, sun.target, world);
  world.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
  const ground = makeGround(), props = makeProps([...PROPS, ...more]);
  world.add(...ground, ...props, makeSky());
  for (const m of props) m.castShadow = m.receiveShadow = true;
  sun.castShadow = renderer.shadowMap.enabled = true;
  sun.shadow.mapSize.set(shadows, shadows);
  sun.shadow.normalBias = 2;
  return { renderer, scene, world, camera, sun, ground, props };
}

// Makes a picture of its own: put its canvas somewhere, wear() gives the boss a model and show() changes the range
export async function createRangeView() {
  await Promise.all([loadPack('map/badlands'), loadPack('eyes')]);
  const classes = await Promise.all([...['soldier', 'scout', 'pyro'].map(c => loadFigure(classModel(c), 0))]), field = makeField();
  if (!field) return null;
  const { renderer, scene, world, camera, sun, ground, props } = field, seen = new Set();
  renderer.setSize(WIDE, TALL, false);
  for (const m of [...ground, ...props]) if (!seen.has(m.material)) { seen.add(m.material); lightUp(m.material); }

  const enemies = PLACES.map((_, n) => {
    const figure = classes[n % classes.length]?.copy();
    figure?.traverse(m => { if (m.isMesh && !seen.has(m.material)) { seen.add(m.material); lightUp(m.material, true); } });
    if (figure) world.add(figure);
    return figure;
  }).filter(Boolean);
  const middle = classes[0]?.copy(); // the enemy that a range is around
  if (middle) world.add(middle);

  let boss = null, bossPath = '', now = null, view = null, frame = 0;
  const put = (figure, x, y, turn) => {
    figure.visible = true;
    figure.position.set(x, y, 0);
    figure.rotation.z = turn;
  };
  function draw() {
    frame = 0;
    for (const k of ['at', 'from', 'wide', 'away', 'high']) {
      const to = now[k], on = view[k];
      if (to.isVector3) on.lerp(to, 0.25); else view[k] += (to - on) * 0.25;
    }
    const near = Math.abs(now.away - view.away) < 1 && Math.abs(now.wide - view.wide) < 0.5 && now.at.distanceTo(view.at) < 0.5;
    if (near) view = { ...now, at: now.at.clone(), from: now.from.clone() };
    uniforms.rangeAt.value.copy(view.at);
    uniforms.rangeFrom.value.copy(view.from);
    uniforms.rangeWide.value = view.wide;
    const { at, away, high } = view, turn = 0.55;
    camera.position.set(at.x + Math.sin(turn) * Math.cos(high) * away, at.y + Math.sin(high) * away, at.z + Math.cos(turn) * Math.cos(high) * away);
    camera.lookAt(at.x + Math.sin(turn) * away * 0.05, at.y + 20, at.z + Math.cos(turn) * away * 0.05); // the near half looks larger
    const half = Math.min(2200, away * 0.9);
    sun.target.position.copy(at);
    sun.position.set(at.x - 900, 1900, at.z + 1500);
    Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 100, far: 6000 });
    sun.shadow.camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    if (!near) frame = requestAnimationFrame(draw);
  }
  async function wear(path) {
    if (path === bossPath) return;
    bossPath = path;
    const made = await loadFigure(path, 1).catch(() => null);
    if (bossPath !== path) { made?.dispose(); return; }
    if (boss) { world.remove(boss.figure); boss.made.dispose(); boss = null; }
    if (!made) return;
    boss = { made, figure: made.copy() };
    world.add(boss.figure);
    if (now && !frame) frame = requestAnimationFrame(draw);
  }
  return {
    canvas: renderer.domElement, wear,
    // spot is how far in front of the boss the middle is, for a range around an enemy or a spot
    show({ from, radius, spot = AHEAD, angle = 0, width = 0 }) {
      const front = from === 'front', x = front ? radius : from === 'boss' ? 0 : spot, wide = front ? MARK : Math.min(radius, 5000);
      const size = front ? Math.max(120, radius) : Math.max(110, Math.min(radius, 1500));
      PLACES.forEach(([far, angle], n) => {
        const a = (angle * Math.PI) / 180, ex = x + Math.cos(a) * far, ey = Math.sin(a) * far;
        if (!enemies[n]) return;
        put(enemies[n], ex, ey, Math.atan2(-ey, -ex));
        if (front || (from !== 'boss' && Math.hypot(ex, ey) < 90)) enemies[n].visible = false;
      });
      if (middle) { put(middle, x, 0, Math.PI); middle.visible = from === 'enemy'; }
      uniforms.rangeLine.value = front ? 1 : 0;
      uniforms.rangeAngle.value = (Math.min(angle, 180) * Math.PI) / 180;
      uniforms.rangeLane.value = width;
      const onMap = a => world.localToWorld(new THREE.Vector3(a, 0, 0));
      now = { at: onMap(x), from: onMap(0), wide, away: 150 + size * 2.3, high: 0.5 + 0.35 * Math.min(1, size / 900) };
      view ??= { ...now, at: now.at.clone(), from: now.from.clone() };
      if (!frame) frame = requestAnimationFrame(draw);
    },
  };
}

// ---------- The pop-up ----------

const AROUND = { boss: 'around the boss', enemy: 'around the player', spot: 'around where it hits', front: 'in front of the boss' };
let picture, pop, owner;
// The settings are drawn again after some changes
const gone = typeof MutationObserver === 'function' && new MutationObserver(() => { if (owner && !owner.isConnected) hide(); });

// What the picture shows, for screen readers
const label = ({ from, radius }) => (radius === Infinity ? 'No max range' : `${Math.round(radius * 10) / 10} units ${AROUND[from]}`);
function hide(node) {
  if (node && node !== owner) return;
  gone.disconnect();
  pop?.remove();
  owner = pop = null;
}
function place() {
  const side = owner.closest('aside')?.getBoundingClientRect(), n = owner.getBoundingClientRect(), p = pop.getBoundingClientRect(), left = (side?.left ?? n.left) - p.width - 10;
  // On a narrow screen there is no room next to the settings, so it goes above them
  pop.style.left = `${Math.max(8, left)}px`;
  pop.style.top = `${left < 0 && side ? Math.max(8, side.top - p.height - 8) : Math.max(side ? side.top + 8 : 8, Math.min(n.top + n.height / 2 - p.height / 2, innerHeight - p.height - 8))}px`;
}
async function show(node, ask, model) {
  const range = ask();
  if (!range || !node.isConnected) { hide(); return; }
  if (owner !== node) {
    hide();
    owner = node;
    pop = el('div.range', { role: 'img' }, el('div.view', {}, el('p', {}, 'Map loading...')));
    document.body.append(pop);
    gone.observe(document.body, { childList: true, subtree: true });
  }
  pop.ariaLabel = label(range);
  place();
  picture ??= createRangeView().catch(e => { console.warn(e); picture = undefined; return null; });
  const made = await picture, latest = owner === node && ask();
  if (owner !== node) return;
  if (!made || !latest) { hide(); return; } // the setting works without it
  made.wear(model());
  made.show(latest);
  if (!pop.contains(made.canvas)) fill(pop.firstChild, made.canvas);
}

// Gives the row of a setting its pop-up, while the mouse is on it or someone types in it. ask() gives the range as it is now, and model() the model of the boss
export function rangeTip(node, ask, model) {
  if (!hasTf2() || !ask()) return node;
  const input = node.querySelector('input'), open = () => show(node, ask, model), typing = () => document.activeElement?.closest?.('[data-range]');
  node.dataset.range = '';
  input.addEventListener('focus', open);
  input.addEventListener('input', open);
  input.addEventListener('blur', () => hide(node));
  node.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch' && (!typing() || typing() === node)) open(); });
  node.addEventListener('pointerleave', () => { if (typing() !== node) hide(node); });
  return node;
}
if (typeof addEventListener === 'function') {
  addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
  addEventListener('scroll', e => { if (owner && e.target.contains?.(owner)) { if (owner.contains(document.activeElement)) place(); else hide(); } }, true);
}
