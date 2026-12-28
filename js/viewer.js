// The 3D model viewer. The boss stands on the control point of koth_badlands.
import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { el } from './dom.js';
import { buildModel, findPosture } from './mdl.js';
import { readAnimations, restMatrices, player, firstChoice } from './anim.js';
import { findFile } from './files.js';
import { loadPack } from './tf2.js';
import { look, makeMaterial, aimEye } from './materials.js';
import { loadStage } from './stage.js';
import { createFirstPerson } from './firstperson.js';
import { jiggler } from './jiggle.js';

const CUTOUT = { wide: 60, tall: 90, below: 2 }; // the picture tf2/soldier.webp, in units
const SWING = 8; // seconds until the loose parts of a weapon hang still
const EMPTY = new THREE.Box3(new THREE.Vector3(-40, 0, -20), new THREE.Vector3(40, 84, 20));

export function createViewer(host, onInfo, onTime, onFirst = () => {}) {
  const options = { wire: false, bones: false, height: false, skin: 0, hidden: new Set(), anim: '', paused: false };
  let renderer, reason = '';
  // Some graphics drivers only manage without smooth edges
  for (const antialias of [true, false]) if (!renderer) {
    const canvas = document.createElement('canvas');
    canvas.addEventListener('webglcontextcreationerror', e => { reason = e.statusMessage; });
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias, alpha: true }); } catch (e) { reason ||= e.message; }
  }
  if (!renderer) {
    host.append(el('div.nogl', {}, el('p', {}, "Your browser can't show 3D right now. Everything else still works."), el('p', {}, 'Turn on hardware acceleration in the settings of your browser and restart it.'), el('p', {}, `The browser says: ${reason}`)));
    return { show() { onInfo(null); }, addMoves() {}, set(key, value) { options[key] = value; }, hold() {}, seek() {}, first: null, options };
  }
  let sharpness = Math.min(2, devicePixelRatio);
  renderer.setPixelRatio(sharpness);
  renderer.shadowMap.enabled = true;
  host.append(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, 2, 16000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  // The camera follows the mouse once for every picture, by the time that passed. By itself, OrbitControls also moves it at every
  // signal of the mouse. There are sometimes none and sometimes three of those for a picture, so then the camera stutters
  const follow = controls.update.bind(controls);
  controls.update = () => {};
  const turnCamera = passed => { controls.dampingFactor = 1 - Math.exp(-passed * 16); follow(); };
  controls.maxPolarAngle = 1.75;
  controls.enablePan = false;

  scene.add(new THREE.HemisphereLight(0xfff3dd, 0x7a6250, 2.7));
  const sun = new THREE.DirectionalLight(0xffe2b8, 3);
  sun.position.set(-90, 190, 150);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.002;
  sun.shadow.normalBias = 1;
  Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 150, bottom: -60, far: 500 });
  const rim = new THREE.DirectionalLight(0x9fc4e0, 1.4);
  rim.position.set(120, 90, -140);
  scene.add(sun, rim);

  // The middle of koth_badlands, when the files of TF2 are here. The boss stands on the control point and only its shadow falls on it
  const ground = new THREE.Mesh(new THREE.CircleGeometry(160, 40).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.45, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  ground.position.y = 0.4;
  ground.receiveShadow = true;
  scene.add(ground);
  // Until the map is there, a picture of it is behind the boss (.loading in site.css)
  let place = null, wait = el('p.wait', {}, 'Map loading...');
  host.append(wait);
  const ready = () => { if (place && wait) { wait.remove(); wait = null; host.classList.remove('loading'); } };
  Promise.all([loadPack('eyes'), loadStage()]).then(([, map]) => {
    place = new THREE.Group();
    place.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    place.add(map);
    scene.add(place);
    dress(); // some models borrow the eyes of TF2
    dirty = true;
  }, () => { wait.remove(); host.classList.remove('loading'); }); // works without a background

  let current = null, model = null, boneLines = null, held = null, heldPath = '', kind = 'melee', dirty = true;
  // A flat Soldier of the right size, to compare with
  const cutout = new THREE.Mesh(new THREE.PlaneGeometry(CUTOUT.wide, CUTOUT.tall).translate(0, CUTOUT.tall / 2 - CUTOUT.below, 0), new THREE.MeshStandardMaterial({ alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 }));
  cutout.visible = false;
  cutout.castShadow = true;
  scene.add(cutout);
  function putCutout() {
    if (options.height && !cutout.material.map) new THREE.TextureLoader().load('tf2/soldier.webp', map => {
      map.colorSpace = THREE.SRGBColorSpace;
      Object.assign(cutout.material, { map, needsUpdate: true });
      putCutout();
      dirty = true;
    });
    cutout.visible = options.height && !!cutout.material.map && !inside.on;
    cutout.position.set(-(model?.wide ?? 20) - CUTOUT.wide / 2 + 6, 0, -8);
  }

  function clear() {
    current?.traverse(o => { o.geometry?.dispose(); [].concat(o.material ?? []).forEach(m => { m.dispose(); }); });
    if (current) scene.remove(current);
    model?.skeleton.dispose();
    held?.skeleton.dispose();
    current = model = boneLines = held = null;
  }

  function frame(box) {
    const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
    const away = Math.max(size.y * 1.22, size.x / Math.min(1.4, camera.aspect), 40) / (2 * Math.tan((camera.fov * Math.PI) / 360)) + size.z / 2;
    controls.target.copy(mid);
    camera.position.set(mid.x + away * 0.3, mid.y + away * 0.14, mid.z + away * 1.02);
    controls.minDistance = Math.min(30, away * 0.3);
    controls.maxDistance = Math.max(380, away * 1.5); // farther away, the map ends
    dirty = true;
  }

  function dress() {
    if (!model) return;
    const { mdl } = model.data, missing = [], made = new Map(), old = new Set(model.meshes.map(x => x.material)), skin = mdl.skins[options.skin] ?? mdl.skins[0] ?? [];
    for (const mesh of model.meshes) {
      const index = skin[mesh.userData.material] ?? mesh.userData.material;
      let m = made.get(index);
      if (!m || m.userData.eye) made.set(index, m = makeMaterial(mdl.materials[index], mdl.materialPaths, missing));
      if (m.userData.eye && mesh.userData.eye) aimEye(m, mesh.userData.eye, model.rest);
      mesh.material = m;
      mesh.material.wireframe = options.wire;
      const { part, model: alt } = mesh.userData;
      mesh.visible = alt === 0 && !options.hidden.has(part);
    }
    old.forEach(m => m?.dispose());
    boneLines.visible = options.bones;
    model.missing = [...new Set(missing)];
    dirty = true;
  }

  // Reads a model and makes its meshes
  function build(path) {
    const bytes = look(path), stem = path.slice(0, -4), vvd = look(`${stem}.vvd`), vtx = look(`${stem}.dx90.vtx`) ?? look(`${stem}.vtx`);
    if (!vvd || !vtx) throw new Error(`Also drop in ${[!vvd && '.vvd', !vtx && '.dx90.vtx'].filter(Boolean).join(' and ')} with the same name`);
    const data = buildModel(bytes, vvd, vtx), { position, normal, uv, bones, weights } = data.vvd;
    const shared = { position: new THREE.BufferAttribute(position, 3), normal: new THREE.BufferAttribute(normal, 3), uv: new THREE.BufferAttribute(uv, 2), skinIndex: new THREE.BufferAttribute(bones, 4), skinWeight: new THREE.BufferAttribute(weights, 4) };
    const rest = restMatrices(data.mdl.bones), joints = rest.map(() => new THREE.Bone()), skeleton = new THREE.Skeleton(joints, rest.map(m => m.clone().invert()));
    const meshes = data.meshes.map(m => {
      const g = new THREE.BufferGeometry();
      for (const k in shared) g.setAttribute(k, shared[k]);
      // Source draws triangles clockwise
      const index = m.index.slice();
      for (let n = 0; n < index.length; n += 3) [index[n + 1], index[n + 2]] = [index[n + 2], index[n + 1]];
      g.setIndex(new THREE.BufferAttribute(index, 1));
      const mesh = new THREE.SkinnedMesh(g);
      mesh.bindMode = THREE.DetachedBindMode; // the bones are in the space of the model, not of the scene
      mesh.bind(skeleton, new THREE.Matrix4());
      mesh.userData = m;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      return mesh;
    });
    return { data, meshes, path, rest, joints, skeleton, bytes };
  }

  function show(path) {
    clear();
    options.skin = 1; // bosses are on BLU, and a model without skin 1 shows skin 0
    options.hidden.clear();
    if (!path || !look(path)) { frame(EMPTY); onInfo(null); return; }
    try {
      const made = build(path), { mdl } = made.data, group = new THREE.Group();
      const body = new THREE.Group(); // turned upright for the resting pose
      body.matrixAutoUpdate = false;
      body.add(...made.meshes);
      group.add(body);
      const links = mdl.bones.flatMap((b, n) => (b.parent < 0 ? [] : [n, b.parent]));
      boneLines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(links.length * 3, 3)), new THREE.LineBasicMaterial({ color: 0xffd76b, depthTest: false }));
      boneLines.renderOrder = 9;
      boneLines.frustumCulled = false;
      body.add(boneLines);
      group.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); // Source has Z up and faces +X
      const posture = findPosture(mdl.bones), turn = new THREE.Matrix4();
      if (posture) turn.set(...posture.forward, 0, ...posture.left, 0, ...posture.up, 0, 0, 0, 0, 1);
      current = group;
      group.visible = !inside.on;
      model = { ...made, body, turn, links, time: 0, run: null, ...animations(path, made.bytes, mdl) };
      scene.add(group);
      dress();
      animate('');
      const first = model.anims.find(a => a.name === `Stand, ${kind}`) ?? firstChoice(model.anims);
      if (first) animate(first.name);
      const size = measure(); // while standing, when the model can
      model.height = Math.round(size.max.y - size.min.y);
      model.wide = Math.min(60, Math.max(-size.min.x, 12));
      if (!size.isEmpty()) frame(size);
      putCutout();
      hold(heldPath, kind);
      report();
    } catch (e) {
      clear();
      frame(EMPTY);
      onInfo({ error: e.message, path });
    }
  }

  // Puts a weapon in the hands. As in the game, its bones follow the bones of the body with the same name.
  // The kind of weapon says which animations of TF2 belong to it, such as "melee" or "item1"
  function hold(path, newKind) {
    heldPath = path;
    kind = newKind || 'melee';
    if (held) {
      held.meshes.forEach(m => { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); });
      held.skeleton.dispose();
      held = null;
      dirty = true;
    }
    if (!model) return;
    match();
    if (!path || !look(path)) { report(); return; }
    try {
      const made = build(path), { mdl } = made.data, names = model.data.mdl.bones.map(b => b.name.toLowerCase());
      const follow = mdl.bones.map(b => names.indexOf(b.name.toLowerCase()));
      if (follow.every(n => n < 0)) return; // this model has no place for a weapon
      const local = mdl.bones.map((b, n) => (b.parent < 0 ? made.rest[n].clone() : made.rest[b.parent].clone().invert().multiply(made.rest[n])));
      for (const mesh of made.meshes) {
        mesh.material = makeMaterial(mdl.materials[(mdl.skins[options.skin] ?? mdl.skins[0])?.[mesh.userData.material] ?? mesh.userData.material], mdl.materialPaths, []);
        mesh.visible = mesh.userData.model === 0;
      }
      held = { ...made, follow, local, loose: jiggler(mdl.bones, follow), swung: 0 };
      model.body.add(...made.meshes);
      carry();
    } catch { /* a weapon that can't be read is not shown */ }
    report();
  }
  const inKind = (move, k) => model.anims.find(a => a.tf2 && a.name === `${move}, ${k}`);
  // The same movement, but the one that belongs to this kind of weapon
  function match() {
    const [move, old] = options.anim.split(', ');
    if (!old || old === kind || !model.anims.find(a => a.name === options.anim)?.tf2) return;
    const to = [kind, kind.replace(/2$/, '')].flatMap(k => [inKind(move, k), inKind('Stand', k)]).find(Boolean) ?? inKind('Stand', 'melee');
    if (to) animate(to.name);
  }
  // TF2 has the same movements for many kinds of weapons. Only those of the weapon in the boss's hands are listed
  function choices() {
    const base = kind.replace(/2$/, ''), slot = /^(primary|secondary)/.exec(kind)?.[0] ?? 'melee', fits = inKind('Stand', kind) ? kind : inKind('Stand', base) ? base : 'melee';
    const list = model.anims.filter(a => !a.extra).filter(a => {
      const own = a.name.split(', ')[1];
      return !a.tf2 || !own || own === fits || own === kind || (a.name.startsWith('Taunt') && own === slot);
    }).map(a => ({ name: a.name, tf2: a.tf2, label: a.tf2 ? a.name.split(', ')[0] : a.name }));
    const labels = new Set(), rank = a => (a.tf2 ? ['Stand', 'Run', 'Attack'].indexOf(a.label) + 1 || 9 : 0);
    return { list: list.reverse().filter(a => !a.tf2 || (!labels.has(a.label) && labels.add(a.label))).reverse().sort((a, b) => rank(a) - rank(b)), unknown: !!heldPath && fits === 'melee' && !/^melee/.test(kind) && model.anims.some(a => a.tf2) };
  }
  // Without seconds, the loose parts of the weapon go to where they belong
  const spot = new THREE.Matrix4();
  function carry(seconds = 0) {
    if (held.loose) {
      held.swung = seconds ? held.swung + seconds : 0;
      held.loose.begin(seconds, spot.makeRotationFromEuler(current.rotation).multiply(model.body.matrix));
    }
    held.data.mdl.bones.forEach((b, n) => {
      const to = held.joints[n].matrixWorld;
      if (held.follow[n] >= 0) to.copy(model.joints[held.follow[n]].matrixWorld);
      else if (b.parent >= 0) to.multiplyMatrices(held.joints[b.parent].matrixWorld, held.local[n]);
      else to.copy(held.local[n]);
      held.loose?.bend(n, to);
    });
    held.skeleton.update();
    dirty = true;
  }

  const standing = list => list.find(a => /ACT_MP_STAND_MELEE$/i.test(a.activity));
  // The model's own animations, and those of the models it borrows from when they are among the files
  function animations(path, bytes, mdl) {
    const anims = [], borrowed = [], names = new Set();
    const read = (file, data, tf2) => {
      try {
        for (const a of readAnimations(data, look(file.replace(/\.mdl$/i, '.ani')), standing(anims))) if (!names.has(a.name.toLowerCase())) { names.add(a.name.toLowerCase()); anims.push({ ...a, tf2 }); }
      } catch { /* a damaged file has no animations to show */ }
    };
    read(path, bytes, false);
    for (const i of mdl.includes) { const data = look(i); if (data) read(i, data, !findFile(i)); else borrowed.push(i); }
    return { anims, borrowed, names };
  }
  // Adds the animations of one more file
  function addMoves(file) {
    const data = model && look(file);
    if (data) for (const a of readAnimations(data, undefined, standing(model.anims), true)) if (!model.names.has(a.name.toLowerCase())) { model.names.add(a.name.toLowerCase()); model.anims.push({ ...a, tf2: true, extra: true }); }
  }

  // passed is how long ago the last picture was, or 0 when the model jumps to this moment
  function pose(seconds, passed = 0) {
    if (model.run) model.run(seconds, model.joints.map(j => j.matrixWorld));
    else model.joints.forEach((j, n) => j.matrixWorld.copy(model.rest[n]));
    model.skeleton.update();
    if (held) carry(passed);
    const line = boneLines.geometry.attributes.position;
    model.links.forEach((bone, n) => { const e = model.joints[bone].matrixWorld.elements; line.setXYZ(n, e[12], e[13], e[14]); });
    line.needsUpdate = true;
    dirty = true;
  }
  // The space the visible parts take up right now
  function measure() {
    current.updateMatrixWorld(true);
    const box = new THREE.Box3(), v = new THREE.Vector3();
    for (const m of model.meshes) if (m.visible) for (const i of new Set(m.userData.index)) box.expandByPoint(m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld));
    return box;
  }
  // Starts an animation by name. Without a name, the model goes to its resting pose
  function animate(name) {
    const anim = model.anims.find(a => a.name === name);
    options.anim = anim ? name : '';
    model.run = anim ? player(anim, model.data.mdl.bones) : null;
    model.time = 0;
    // Only the resting pose can be lying down
    model.body.matrix.copy(anim ? new THREE.Matrix4() : model.turn);
    current.position.y = 0;
    pose(0);
    if (!anim) current.position.y = Math.max(0, -measure().min.y); // some models are stored with their middle at zero
  }

  function report() {
    const { list, unknown } = choices(), { mdl, meshes, mismatch } = model.data, tf2 = !findFile(model.path);
    onInfo({
      path: model.path, height: model.height, mismatch, missing: tf2 ? [] : model.missing, version: mdl.version, bones: mdl.bones.length,
      triangles: meshes.filter(m => m.model === 0).reduce((n, m) => n + m.index.length / 3, 0),
      materials: mdl.materials.length, skins: tf2 ? Math.min(2, mdl.skins.length) : mdl.skins.length, // of TF2 only RED and BLU are here
      includes: mdl.includes, borrowed: model.borrowed, anims: list, has: name => model.anims.some(a => a.name === name), unknown, anim: options.anim,
      parts: mdl.bodyParts.map((p, n) => ({ n, name: p.name, hidden: options.hidden.has(n) })), skin: mdl.skins[options.skin] ? options.skin : 0,
    });
  }

  function set(key, value) {
    if (key === 'paused') inside.pause(value);
    if (key === 'part') options.hidden.has(value) ? options.hidden.delete(value) : options.hidden.add(value);
    else options[key] = value;
    putCutout();
    dirty = true;
    if (key === 'anim' && model) { animate(value); report(); }
    if (['skin', 'wire', 'bones', 'part'].includes(key) && model) { dress(); report(); }
  }
  // Goes to a moment of the animation, from 0 to 1
  function seek(part) { if (model?.run) pose(model.time = part * model.run.seconds); }

  // The view of the boss itself. It has the same light, but its own scene, because the game draws the hands over everything
  let floor = null;
  const inside = createFirstPerson({
    canvas: renderer.domElement, build, onInfo: onFirst, onTime, lights: scene.children.filter(o => o.isLight).map(l => { const c = l.clone(); c.castShadow = false; return c; }),
    floor() {
      if (!floor && place) { floor = []; place.updateMatrixWorld(true); place.traverse(o => { if (o.isMesh && o.renderOrder !== -10) floor.push(o); }); }
      return floor;
    },
  });
  function lookFrom(on) {
    inside.show(on);
    controls.enabled = !on;
    host.classList.toggle('inside', on);
    if (current) current.visible = !on;
    putCutout();
    dirty = true;
  }

  // Asking for the size at every picture makes the browser lay out the page again
  let visible = false;
  const resize = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = host;
    visible = w > 0 && h > 0;
    if (!visible) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    inside.resize(w / h);
    dirty = true;
  });
  resize.observe(host);
  controls.addEventListener('change', () => { dirty = true; });
  // Some browsers round the clock to 1/60 of a second, against tracking. Movement in steps of that clock stutters, so everything
  // moves by the average time of the last pictures
  let last = 0, gap = 0, gaps = [];
  const mean = list => list.reduce((sum, x) => sum + x, 0) / list.length;
  function sinceLast() {
    const now = performance.now();
    gap = now - last;
    last = now;
    if (gap > 500) gaps = []; else if (gaps.push(gap) > 20) gaps.shift();
    return gaps.length ? Math.min(0.1, mean(gaps) / 1000) : 1 / 60;
  }
  // When drawing takes long, a sharp screen gets fewer pixels. Those browsers also call every screen a sharp one, which makes four
  // times as many pixels out of a normal one
  let seen = [], tried = null, settled = false;
  // Before the drawing, because the canvas is empty after a change
  function keepUp() {
    if (wait || settled || (sharpness <= 1 && !tried)) return;
    if (seen.push(gap) < 30) return;
    const usual = mean(seen.sort((a, b) => a - b).slice(0, 25)); // without the slowest, such as while something loads
    seen = [];
    if (tried && usual > tried.usual * 0.9) { sharpen(tried.sharpness); settled = true; return; } // the pixels weren't the reason
    tried = null;
    if (usual < 22 || sharpness <= 1) return;
    tried = { usual, sharpness };
    sharpen(Math.max(1, sharpness * Math.sqrt(16 / usual)));
  }
  function sharpen(value) {
    sharpness = value;
    renderer.setPixelRatio(value);
    dirty = true;
  }
  renderer.setAnimationLoop(() => {
    if (!visible) return; // another tab of the editor is open
    const passed = sinceLast();
    if (inside.on) { keepUp(); inside.step(passed); inside.render(renderer, scene); ready(); return; }
    turnCamera(passed);
    if (model?.run && !options.paused) { pose(model.time = (model.time + passed) % model.run.seconds, passed); onTime(model.time / model.run.seconds); } else if (held?.loose && held.swung < SWING && !options.paused) carry(passed);
    if (place && camera.position.y < 8) { camera.position.y = 8; camera.lookAt(controls.target); dirty = true; }
    if (dirty) { keepUp(); dirty = false; renderer.render(scene, camera); ready(); } else seen = [];
  });
  return { show, addMoves, set, hold, seek, options, angle: () => (inside.on ? inside.eye.yaw : controls.getAzimuthalAngle()), first: { ...inside, show: lookFrom, zoom() { inside.resize(camera.aspect); }, get on() { return inside.on; } } };
}
