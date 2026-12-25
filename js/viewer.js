// The 3D model viewer. Shows the boss's model, or a stand-in when there is none.
import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { buildModel, findPosture } from './mdl.js';
import { readAnimations, restMatrices, player, firstChoice } from './anim.js';
import { readVtf } from './vtf.js';
import { findFile, readVmt } from './files.js';
import { inTf2 } from './tf2.js';

// Files of the person come before those of TF2
const look = path => findFile(path) ?? inTf2(path);
const SOLDIER_HEIGHT = 83; // Units. The height of every TF2 player for collisions

export function createViewer(host, onInfo) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch {
    host.append(Object.assign(document.createElement('p'), { className: 'nogl', textContent: 'This browser cannot show 3D here.' }));
    return { show() { onInfo(null); }, set() {}, hold() {} };
  }
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  host.append(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, 1, 4000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.maxPolarAngle = 1.75;

  scene.add(new THREE.HemisphereLight(0xfff3dd, 0x6a5140, 1.9));
  const sun = new THREE.DirectionalLight(0xffe2b8, 2.6);
  sun.position.set(-90, 190, 150);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.002;
  sun.shadow.normalBias = 1;
  Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 150, bottom: -60, far: 500 });
  const rim = new THREE.DirectionalLight(0x9fc4e0, 1.4);
  rim.position.set(120, 90, -140);
  scene.add(sun, rim);

  // A round wooden stage with a steel edge
  const stage = new THREE.Group(), wood = color => new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
  for (let n = 0; n < 9; n++) {
    const x = (n - 4) * 11, len = 2 * Math.sqrt(52 ** 2 - Math.max(Math.abs(x) - 5, 0) ** 2) - 3;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(10.5, 3, len), wood([0x9a6b43, 0x8b5e3a, 0xa3754c][n % 3]));
    plank.position.set(x, -1.6, 0);
    plank.receiveShadow = true;
    stage.add(plank);
  }
  const edge = new THREE.Mesh(new THREE.CylinderGeometry(58, 62, 7, 48), new THREE.MeshStandardMaterial({ color: 0x4d443b, roughness: 0.7, metalness: 0.3 }));
  edge.position.y = -6.8;
  edge.receiveShadow = true;
  stage.add(edge);
  scene.add(stage);

  const options = { spin: false, wire: false, bones: false, height: false, skin: 0, hidden: new Set(), anim: '', paused: false };
  let current = null, model = null, boneLines = null, held = null, heldPath = '', dirty = true;
  const ruler = new THREE.Group();
  ruler.add(new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints([[-34, 0], [-34, SOLDIER_HEIGHT], [-38, 0], [-30, 0], [-38, SOLDIER_HEIGHT], [34, SOLDIER_HEIGHT]].map(([x, y]) => new THREE.Vector3(x, y, 0))),
    new THREE.LineBasicMaterial({ color: 0xffd76b })));
  scene.add(ruler);

  function clear() {
    current?.traverse(o => { o.geometry?.dispose(); [].concat(o.material ?? []).forEach(m => { m.map?.dispose(); m.dispose(); }); });
    if (current) scene.remove(current);
    model?.skeleton.dispose();
    held?.skeleton.dispose();
    current = model = boneLines = held = null;
  }

  function frame(box) {
    const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
    const away = Math.max(size.y * 1.05, size.x / Math.min(1.4, camera.aspect), 40) / (2 * Math.tan((camera.fov * Math.PI) / 360)) + size.z / 2;
    controls.target.copy(mid);
    camera.position.set(mid.x + away * 0.3, mid.y + away * 0.14, mid.z + away * 1.02);
    controls.minDistance = away * 0.15;
    controls.maxDistance = away * 4;
    dirty = true;
  }

  // A plain dummy, so the page is never empty
  function standIn() {
    const g = new THREE.Group(), burlap = wood(0xc9a26a), dark = wood(0x7d5a36), red = wood(0xb8383b);
    const add = (geo, mat, x, y, z, rz = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.z = rz;
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    };
    add(new THREE.CylinderGeometry(2.2, 2.2, 40, 12), dark, 0, 18, 0);
    add(new THREE.CylinderGeometry(15, 17, 4, 28), dark, 0, 2, 0);
    add(new THREE.CapsuleGeometry(11.5, 20, 8, 28), burlap, 0, 48, 0);
    add(new THREE.CylinderGeometry(11.9, 11.9, 5, 28), red, 0, 44, 0);
    add(new THREE.CylinderGeometry(2, 2, 60, 12), dark, 0, 58, 0, Math.PI / 2);
    for (const s of [-1, 1]) {
      add(new THREE.CapsuleGeometry(4.6, 15, 6, 16), burlap, s * 19, 58, 0, Math.PI / 2);
      add(new THREE.SphereGeometry(5.6, 18, 14), burlap, s * 31, 58, 0);
    }
    add(new THREE.SphereGeometry(8.6, 26, 20), burlap, 0, 76, 0);
    add(new THREE.TorusGeometry(7.4, 1, 8, 28).rotateX(Math.PI / 2), dark, 0, 68.6, 0);
    for (const s of [-1, 1]) for (const r of [-1, 1]) {
      const stitch = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.9, 0.9), wood(0x2e2622));
      stitch.position.set(s * 3.3, 77.5, 7.9);
      stitch.rotation.set(0, s * 0.36, (r * Math.PI) / 4);
      g.add(stitch);
    }
    g.rotation.y = 0.2;
    current = g;
    scene.add(g);
    frame(new THREE.Box3(new THREE.Vector3(-46, -10, -20), new THREE.Vector3(46, 88, 20)));
  }

  function material(mdl, index, missing) {
    const name = mdl.materials[index], paths = mdl.materialPaths.length ? mdl.materialPaths : [''];
    let vmt = null;
    const found = `materials/${paths[0]}/${name}.vmt`;
    for (const dir of paths) {
      const data = look(`materials/${dir}/${name}.vmt`);
      if (data) { try { vmt = readVmt(data); } catch { vmt = {}; } break; }
    }
    const on = key => vmt?.[key] && vmt[key] !== '0';
    const m = new THREE.MeshStandardMaterial({ color: 0xb9b0a2, roughness: 0.82 });
    let map = null, broken = false;
    const wanted = vmt?.$basetexture ? [`materials/${vmt.$basetexture.replace(/\.vtf$/i, '')}.vtf`] : paths.map(d => `materials/${d}/${name}.vtf`);
    for (const w of wanted) {
      const data = look(w);
      if (!data) continue;
      try {
        const t = data.w ? data : readVtf(data);
        map = new THREE.DataTexture(new Uint8Array(t.data.buffer), t.w, t.h, THREE.RGBAFormat);
        Object.assign(map, { colorSpace: THREE.SRGBColorSpace, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
      } catch (e) { broken = true; missing.push(`${w.replace(/\/+/g, '/')} (${e.message})`); }
      break;
    }
    if (map) { m.map = map; m.color.set(0xffffff); } else if (!broken) missing.push((vmt ? wanted[0] : found).replace(/\/+/g, '/'));
    if (on('$alphatest')) m.alphaTest = parseFloat(vmt.$alphatestreference) || 0.5;
    else if (on('$translucent')) { m.transparent = true; m.depthWrite = false; }
    else if (on('$additive')) { m.transparent = true; m.blending = THREE.AdditiveBlending; m.depthWrite = false; }
    if (on('$nocull')) m.side = THREE.DoubleSide;
    if (vmt?.$no_draw === '1') m.visible = false;
    return m;
  }

  function dress() {
    if (!model) return;
    const { mdl } = model.data, missing = [], made = new Map(), skin = mdl.skins[options.skin] ?? mdl.skins[0] ?? [];
    for (const mesh of model.meshes) {
      const index = skin[mesh.userData.material] ?? mesh.userData.material;
      if (!made.has(index)) made.set(index, material(mdl, index, missing));
      mesh.material = made.get(index);
      mesh.material.wireframe = options.wire;
      const { part, model: alt } = mesh.userData;
      mesh.visible = alt === 0 && !options.hidden.has(part);
    }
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
    options.skin = 0;
    stage.position.y = 0;
    options.hidden.clear();
    if (!path || !look(path)) { standIn(); onInfo(null); return; }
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
      model = { ...made, body, turn, links, time: 0, run: null, ...animations(path, made.bytes, mdl) };
      scene.add(group);
      dress();
      animate('');
      const first = firstChoice(model.anims);
      if (first && !matchMedia('(prefers-reduced-motion: reduce)').matches) animate(first.name);
      const size = measure(); // while standing, when the model can
      model.height = Math.round(size.max.y - size.min.y);
      hold(heldPath);
      report();
    } catch (e) {
      clear();
      standIn();
      onInfo({ error: e.message, path });
    }
  }

  // Puts a weapon in the hands. As in the game, its bones follow the bones of the body with the same name
  function hold(path, slot) {
    heldPath = path;
    if (held) {
      held.meshes.forEach(m => { m.removeFromParent(); m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); });
      held.skeleton.dispose();
      held = null;
      dirty = true;
    }
    if (!path || !model || !look(path)) return;
    try {
      const made = build(path), { mdl } = made.data, names = model.data.mdl.bones.map(b => b.name.toLowerCase());
      const follow = mdl.bones.map(b => names.indexOf(b.name.toLowerCase()));
      if (follow.every(n => n < 0)) return; // this model has no place for a weapon
      const local = mdl.bones.map((b, n) => (b.parent < 0 ? made.rest[n].clone() : made.rest[b.parent].clone().invert().multiply(made.rest[n])));
      for (const mesh of made.meshes) {
        mesh.material = material(mdl, mdl.skins[0]?.[mesh.userData.material] ?? mesh.userData.material, []);
        mesh.visible = mesh.userData.model === 0;
      }
      held = { ...made, follow, local };
      model.body.add(...made.meshes);
      carry();
      // Standing or running with another kind of weapon looks wrong
      const wanted = slot && options.anim.replace(/^(Stand|Run), \w+$/, `$1, ${slot}`);
      if (wanted && wanted !== options.anim && model.anims.some(a => a.name === wanted)) { animate(wanted); report(); }
    } catch { /* a weapon that can't be read is not shown */ }
  }
  function carry() {
    held.data.mdl.bones.forEach((b, n) => {
      const to = held.joints[n].matrixWorld;
      if (held.follow[n] >= 0) to.copy(model.joints[held.follow[n]].matrixWorld);
      else if (b.parent >= 0) to.multiplyMatrices(held.joints[b.parent].matrixWorld, held.local[n]);
      else to.copy(held.local[n]);
    });
    held.skeleton.update();
    dirty = true;
  }

  // The model's own animations, and those of the models it borrows from when they are among the files
  function animations(path, bytes, mdl) {
    const anims = [], borrowed = [], names = new Set();
    const read = (file, data, tf2) => {
      try {
        for (const a of readAnimations(data, look(file.replace(/\.mdl$/i, '.ani')))) if (!names.has(a.name.toLowerCase())) { names.add(a.name.toLowerCase()); anims.push({ ...a, tf2 }); }
      } catch { /* a damaged file has no animations to show */ }
    };
    read(path, bytes, false);
    for (const i of mdl.includes) { const data = look(i); if (data) read(i, data, !findFile(i)); else borrowed.push(i); }
    return { anims, borrowed };
  }

  function pose(seconds) {
    if (model.run) model.run(seconds, model.joints.map(j => j.matrixWorld));
    else model.joints.forEach((j, n) => j.matrixWorld.copy(model.rest[n]));
    model.skeleton.update();
    if (held) carry();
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
    pose(0);
    const box = measure();
    if (box.isEmpty()) return;
    stage.position.y = Math.min(0, box.min.y);
    frame(box);
  }

  function report() {
    const { mdl, meshes, mismatch } = model.data, tf2 = !findFile(model.path);
    onInfo({
      path: model.path, height: model.height, mismatch, missing: tf2 ? [] : model.missing, version: mdl.version, bones: mdl.bones.length,
      triangles: meshes.filter(m => m.model === 0).reduce((n, m) => n + m.index.length / 3, 0),
      materials: mdl.materials.length, skins: tf2 ? Math.min(2, mdl.skins.length) : mdl.skins.length, // of TF2 only RED and BLU are here
      includes: mdl.includes, borrowed: model.borrowed, anims: model.anims.map(a => ({ name: a.name, tf2: a.tf2 })), anim: options.anim,
      parts: mdl.bodyParts.map((p, n) => ({ n, name: p.name, hidden: options.hidden.has(n) })), skin: options.skin,
    });
  }

  function set(key, value) {
    if (key === 'part') options.hidden.has(value) ? options.hidden.delete(value) : options.hidden.add(value);
    else options[key] = value;
    ruler.visible = options.height;
    controls.autoRotate = options.spin;
    dirty = true;
    if (key === 'anim' && model) { animate(value); report(); }
    if (['skin', 'wire', 'bones', 'part'].includes(key) && model) { dress(); report(); }
  }
  ruler.visible = false;

  const resize = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    dirty = true;
  });
  resize.observe(host);
  controls.addEventListener('change', () => { dirty = true; });
  let last = 0;
  renderer.setAnimationLoop(() => {
    if (!host.clientWidth) return; // another tab of the editor is open
    controls.update();
    const now = performance.now(), passed = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (model?.run && !options.paused) pose(model.time += passed);
    if (dirty) { dirty = false; renderer.render(scene, camera); }
  });
  return { show, set, hold, options };
}
