// The picture of a target card: players on the open ground of js/range.js, with the ones who are picked lit up. js/chooser.js says who they are.
import * as THREE from 'three';
import { BOSS, PLAYERS, WALL, facing } from './chooser.js';
import { loadFigure } from './figure.js';
import { makeField } from './range.js';
import { classModel, loadPack } from './tf2.js';

const COLOR = new THREE.Color(0xffa02e), SPOTS = 12, MARKS = 30, MIDDLE = { x: 170, y: -20 };
const vectors = n => Array.from({ length: n }, () => new THREE.Vector2());
// Places are in the space of chooser.js. lane is the width of a line, and cone half of its angle
const uniforms = {
  spots: { value: vectors(SPOTS) }, spotCount: { value: 0 }, marks: { value: vectors(MARKS) }, markCount: { value: 0 }, from: { value: new THREE.Vector2(BOSS.x, BOSS.y) }, look: { value: new THREE.Vector2() },
  most: { value: 0 }, least: { value: 0 }, cone: { value: 0 }, lane: { value: 0 }, area: { value: 0 }, glow: { value: COLOR },
};

// Another material that looks the same, with some code added to it
function extended(material, name, add) {
  const made = material.clone(), before = material.onBeforeCompile, key = material.customProgramCacheKey();
  made.onBeforeCompile = (s, renderer) => { before.call(material, s, renderer); add(s); };
  made.customProgramCacheKey = () => `${key}target ${name}`;
  return made;
}
const swap = (s, k, name, text) => { s[k] = s[k].replace(`#include <${name}>`, text); };

// The ground shows the area, where the boss looks and the spots that are picked
const ground = s => {
  Object.assign(s.uniforms, uniforms);
  swap(s, 'vertexShader', 'common', '#include <common>\nvarying vec2 vMap;');
  swap(s, 'vertexShader', 'project_vertex', `#include <project_vertex>
    vec4 mapSpot = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      mapSpot = instanceMatrix * mapSpot;
    #endif
    vMap = (modelMatrix * mapSpot).zx * vec2(1.0, -1.0);`);
  swap(s, 'fragmentShader', 'common', `#include <common>
    varying vec2 vMap; uniform vec2 spots[${SPOTS}]; uniform int spotCount; uniform vec2 marks[${MARKS}]; uniform int markCount; uniform vec2 from; uniform vec2 look; uniform vec3 glow;
    uniform float most; uniform float least; uniform float cone; uniform float lane; uniform float area;
    float ring(float far, float pixel, float wide) { return 1.0 - smoothstep(wide, wide + pixel, abs(far)); }`);
  swap(s, 'fragmentShader', 'opaque_fragment', `
    float pixel = max(length(fwidth(vMap)), 0.01);
    if (area > 0.5) {
      float edge = 100000.0; // how far outside of the area. Below 0 is inside
      for (int n = 0; n < ${SPOTS}; n++) { if (n >= spotCount) break; float far = distance(vMap, spots[n]); edge = min(edge, max(far - most, least - far)); }
      vec2 off = vMap - from, ahead = normalize(look - from);
      float along = dot(off, ahead), side = abs(off.x * ahead.y - off.y * ahead.x);
      if (cone > 0.0) { float turn = atan(side, along) - cone; edge = max(edge, turn < 1.57 ? length(off) * sin(turn) : length(off)); }
      if (lane > 0.0) edge = max(edge, max(side - lane * 0.5, -along));
      outgoingLight = edge < 0.0 ? mix(outgoingLight, glow * (0.35 + dot(outgoingLight, vec3(0.5))), 0.4) : outgoingLight * 0.72;
      outgoingLight = mix(outgoingLight, glow * 1.3, ring(edge, pixel, pixel * 1.2));
    }
    vec2 way = look - from;
    float beam = distance(vMap - from, way * clamp(dot(vMap - from, way) / max(dot(way, way), 1.0), 0.0, 1.0)), aim = distance(vMap, look);
    outgoingLight = mix(outgoingLight, vec3(1.0), 0.75 * ring(beam, pixel, pixel * 0.2) * step(30.0, aim));
    outgoingLight = mix(outgoingLight, vec3(1.0), max(ring(aim - 30.0, pixel, max(3.0, pixel)), 1.0 - smoothstep(7.0, 7.0 + pixel, aim)));
    for (int n = 0; n < ${MARKS}; n++) { if (n >= markCount) break; float far = distance(vMap, marks[n]); outgoingLight = mix(outgoingLight, glow * 1.5, max(ring(far - 34.0, pixel, 5.0), 0.7 * (1.0 - smoothstep(24.0, 24.0 + pixel, far)))); }
    #include <opaque_fragment>`);
};
const lit = s => { s.uniforms.glow = uniforms.glow; swap(s, 'fragmentShader', 'common', '#include <common>\nuniform vec3 glow;'); swap(s, 'fragmentShader', 'opaque_fragment', 'outgoingLight = outgoingLight * 1.35 + glow * 0.1;\n#include <opaque_fragment>'); };
const dark = s => swap(s, 'fragmentShader', 'opaque_fragment', 'outgoingLight = mix(vec3(dot(outgoingLight, vec3(0.3, 0.6, 0.1))), outgoingLight, 0.6) * 0.6;\n#include <opaque_fragment>');

// A player with a glowing edge for when they are picked, as TF2 has around teammates
const thick = { value: 2 }, edge = new THREE.MeshBasicMaterial({ color: COLOR.clone().multiplyScalar(1.4), side: THREE.BackSide });
edge.onBeforeCompile = s => { s.uniforms.thick = thick; s.vertexShader = `uniform float thick;\n${s.vertexShader}`.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * thick;'); };
function dress(figure, looks) {
  const meshes = [], edges = [];
  figure.traverse(m => { if (m.isMesh) meshes.push(m); });
  for (const m of meshes) {
    if (!looks.has(m.material)) looks.set(m.material, { lit: extended(m.material, 'lit', lit), dark: extended(m.material, 'dark', dark), plain: m.material });
    m.userData.looks = looks.get(m.material);
    if (m.material.transparent) continue;
    const e = new THREE.SkinnedMesh(m.geometry, edge);
    e.bindMode = THREE.DetachedBindMode;
    e.bind(m.skeleton, new THREE.Matrix4());
    e.frustumCulled = false;
    m.parent.add(e);
    edges.push(e);
  }
  return as => { for (const m of meshes) m.material = m.userData.looks[as]; for (const e of edges) e.visible = as === 'lit'; };
}

// Put its canvas somewhere. wear() gives the boss a model, show() takes what pickOnMap gives with the area, and spotAt() is the place under the mouse
export async function createTargetView() {
  if (!document.createElement('canvas').getContext('webgl2')) return null; // before anything is loaded
  await Promise.all([loadPack('map/badlands'), loadPack('eyes')]);
  const sheets = Math.round((WALL[3] - WALL[1]) / 108), wall = Array.from({ length: sheets }, (_, n) => ['models/props_2fort/corrugated_metal005.mdl', (WALL[0] + WALL[2]) / 2, -(WALL[1] + 54 + n * 108), 64, 0, 0, 0, 0]);
  const field = makeField(wall, 1024);
  if (!field) return null;
  const { renderer, scene, world, camera, sun } = field, looks = new Map();
  for (const m of field.ground) m.material = extended(m.material, 'ground', ground);
  const kinds = new Map(PLAYERS.map(p => [`${p.name} ${p.team === 'enemies' ? 0 : 1}`, null]));
  await Promise.all([...kinds.keys()].map(async k => { const [name, skin] = k.split(' '); kinds.set(k, await loadFigure(classModel(name), +skin)); }));
  const put = (figure, p, turn) => { figure.position.set(p.x, -p.y, 0); figure.rotation.z = -turn; };
  const people = new Map(PLAYERS.map(p => {
    const figure = kinds.get(`${p.name} ${p.team === 'enemies' ? 0 : 1}`)?.copy();
    if (!figure) return [p, null];
    put(figure, p, facing(p));
    world.add(figure);
    return [p, dress(figure, looks)];
  }));

  let boss = null, bossPath = null, now = null, away = 0, back = 0, frame = 0;
  const canvas = renderer.domElement, ask = () => { frame ||= requestAnimationFrame(draw); };
  function draw() {
    frame = 0;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || !now) return;
    const size = renderer.getSize(new THREE.Vector2());
    if (size.x !== w || size.y !== h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    away += (now.away - away) * 0.25;
    back += (now.back - back) * 0.25;
    const near = Math.abs(now.away - away) < 1 && Math.abs(now.back - back) < 1;
    if (near) ({ away, back } = now);
    const high = 0.66, turn = 0.3, at = new THREE.Vector3(-MIDDLE.y, 0, MIDDLE.x - back);
    camera.position.set(at.x - Math.sin(turn) * Math.cos(high) * away, Math.sin(high) * away, at.z - Math.cos(turn) * Math.cos(high) * away);
    camera.lookAt(at);
    camera.updateMatrixWorld();
    thick.value = away / 620;
    sun.target.position.copy(at);
    sun.position.set(at.x + 900, 1900, at.z - 700);
    Object.assign(sun.shadow.camera, { left: -1100, right: 1100, top: 1100, bottom: -1100, near: 100, far: 6000 });
    sun.shadow.camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    if (!near) ask();
  }
  canvas.addEventListener('webglcontextrestored', ask);
  new ResizeObserver(ask).observe(canvas);
  const pose = () => {
    if (!now || !boss) return;
    put(boss.figure, BOSS, now.aim);
    boss.as(now.hit.includes(BOSS) ? 'lit' : 'plain');
  };
  return {
    canvas,
    async wear(path) {
      if (path === bossPath) return;
      bossPath = path;
      const made = await (path && loadFigure(path, 1).catch(() => null)) || await loadFigure(classModel('soldier'), 1).catch(() => null);
      if (bossPath !== path) { made?.dispose(); return; }
      if (boss) { world.remove(boss.figure); boss.made.dispose(); for (const l of boss.looks.values()) { l.lit.dispose(); l.dark.dispose(); } boss = null; }
      if (!made) return;
      const own = new Map(), figure = made.copy();
      boss = { made, figure, looks: own, as: dress(figure, own) };
      world.add(figure);
      pose();
      ask();
    },
    show({ spots, places, hit, aim, look, most, least, angle, width }) {
      const set = (name, count, list) => { list.slice(0, uniforms[name].value.length).forEach((p, n) => uniforms[name].value[n].set(p.x, p.y)); uniforms[count].value = Math.min(list.length, uniforms[name].value.length); };
      set('spots', 'spotCount', spots);
      set('marks', 'markCount', places);
      uniforms.look.value.set(look.x, look.y);
      uniforms.most.value = Math.min(most, 9000);
      uniforms.least.value = least;
      uniforms.cone.value = (Math.min(angle, 180) * Math.PI) / 180;
      uniforms.lane.value = width;
      uniforms.area.value = Number.isFinite(most) || least > 0 || angle > 0 || width > 0 ? 1 : 0;
      for (const [p, as] of people) as?.(hit.includes(p) ? 'lit' : 'dark');
      // A large distance needs a wider view, and one behind the boss a view that is further back. That doesn't follow the spot that people drag
      const far = Number.isFinite(most) ? most : 0, behind = far && !angle && !width && !spots.includes(look) ? Math.max(0, ...spots.map(s => BOSS.x - 130 - s.x + Math.min(far, 600))) : 0;
      now = { hit, aim, back: behind * 0.5, away: 1130 * Math.min(3, Math.max(1, far / (angle || width ? 850 : 620))) + behind * 0.5 };
      if (!away) ({ away, back } = now);
      pose();
      ask();
    },
    spotAt(x, y) {
      const box = canvas.getBoundingClientRect(), ray = new THREE.Raycaster(), p = new THREE.Vector3();
      ray.setFromCamera(new THREE.Vector2(((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2), camera);
      return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p) && { x: p.z, y: -p.x };
    },
  };
}
