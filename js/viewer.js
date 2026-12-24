// The 3D model viewer. Shows the boss's model, or a stand-in when there is none.
import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { buildModel, findPosture } from './mdl.js';
import { readVtf } from './vtf.js';
import { findFile, readVmt } from './files.js';

const SOLDIER_HEIGHT = 83; // Units. The height of every TF2 player for collisions

export function createViewer(host, onInfo) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch {
    host.append(Object.assign(document.createElement('p'), { className: 'nogl', textContent: 'This browser cannot show 3D here.' }));
    return { show() { onInfo(null); }, set() {} };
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

  const options = { spin: false, wire: false, bones: false, height: false, skin: 0, hidden: new Set() };
  let current = null, model = null, boneLines = null, dirty = true;
  const ruler = new THREE.Group();
  ruler.add(new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints([[-34, 0], [-34, SOLDIER_HEIGHT], [-38, 0], [-30, 0], [-38, SOLDIER_HEIGHT], [34, SOLDIER_HEIGHT]].map(([x, y]) => new THREE.Vector3(x, y, 0))),
    new THREE.LineBasicMaterial({ color: 0xffd76b })));
  scene.add(ruler);

  function clear() {
    current?.traverse(o => { o.geometry?.dispose(); [].concat(o.material ?? []).forEach(m => { m.map?.dispose(); m.dispose(); }); });
    if (current) scene.remove(current);
    current = model = boneLines = null;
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
      const data = findFile(`materials/${dir}/${name}.vmt`);
      if (data) { try { vmt = readVmt(data); } catch { vmt = {}; } break; }
    }
    const on = key => vmt?.[key] && vmt[key] !== '0';
    const m = new THREE.MeshStandardMaterial({ color: 0xb9b0a2, roughness: 0.82 });
    let map = null, broken = false;
    const wanted = vmt?.$basetexture ? [`materials/${vmt.$basetexture.replace(/\.vtf$/i, '')}.vtf`] : paths.map(d => `materials/${d}/${name}.vtf`);
    for (const w of wanted) {
      const data = findFile(w);
      if (!data) continue;
      try {
        const t = readVtf(data);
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

  function show(path) {
    clear();
    options.skin = 0;
    stage.position.y = 0;
    options.hidden.clear();
    const mdlBytes = path && findFile(path);
    if (!mdlBytes) { standIn(); onInfo(null); return; }
    const stem = path.slice(0, -4), vvd = findFile(`${stem}.vvd`), vtx = findFile(`${stem}.dx90.vtx`) ?? findFile(`${stem}.vtx`);
    try {
      if (!vvd || !vtx) throw new Error(`Also drop in ${[!vvd && '.vvd', !vtx && '.dx90.vtx'].filter(Boolean).join(' and ')} with the same name`);
      const data = buildModel(mdlBytes, vvd, vtx), group = new THREE.Group();
      const { position, normal, uv } = data.vvd;
      const shared = { position: new THREE.BufferAttribute(position, 3), normal: new THREE.BufferAttribute(normal, 3), uv: new THREE.BufferAttribute(uv, 2) };
      const meshes = data.meshes.map(m => {
        const g = new THREE.BufferGeometry();
        for (const k in shared) g.setAttribute(k, shared[k]);
        // Source draws triangles clockwise
        const index = m.index.slice();
        for (let n = 0; n < index.length; n += 3) [index[n + 1], index[n + 2]] = [index[n + 2], index[n + 1]];
        g.setIndex(new THREE.BufferAttribute(index, 1));
        const mesh = new THREE.Mesh(g);
        mesh.userData = m;
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        return mesh;
      });
      group.add(...meshes);
      const points = data.mdl.bones.flatMap(b => (b.parent < 0 ? [] : [...b.pos, ...data.mdl.bones[b.parent].pos]));
      boneLines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3)), new THREE.LineBasicMaterial({ color: 0xffd76b, depthTest: false }));
      boneLines.renderOrder = 9;
      group.add(boneLines);
      group.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); // Source has Z up and faces +X
      const pose = findPosture(data.mdl.bones);
      if (pose) {
        const turn = new THREE.Matrix4().set(...pose.forward, 0, ...pose.left, 0, ...pose.up, 0, 0, 0, 0, 1);
        group.children.forEach(c => c.applyMatrix4(turn));
      }
      current = group;
      model = { data, meshes, path };
      scene.add(group);
      dress();
      group.updateMatrixWorld(true);
      const box = new THREE.Box3(), v = new THREE.Vector3();
      for (const m of meshes) if (m.visible) for (const i of m.userData.index) box.expandByPoint(v.fromArray(position, i * 3).applyMatrix4(m.matrixWorld));
      model.height = Math.round(box.max.y - box.min.y);
      stage.position.y = Math.min(0, box.min.y);
      if (!box.isEmpty()) frame(box);
      report();
    } catch (e) {
      clear();
      standIn();
      onInfo({ error: e.message, path });
    }
  }

  function report() {
    const { mdl, meshes, mismatch } = model.data;
    onInfo({
      path: model.path, height: model.height, mismatch, missing: model.missing, version: mdl.version, bones: mdl.bones.length,
      triangles: meshes.filter(m => m.model === 0).reduce((n, m) => n + m.index.length / 3, 0),
      materials: mdl.materials.length, skins: mdl.skins.length, includes: mdl.includes, sequences: mdl.sequences.length,
      parts: mdl.bodyParts.map((p, n) => ({ n, name: p.name, hidden: options.hidden.has(n) })), skin: options.skin,
    });
  }

  function set(key, value) {
    if (key === 'part') options.hidden.has(value) ? options.hidden.delete(value) : options.hidden.add(value);
    else options[key] = value;
    ruler.visible = options.height;
    controls.autoRotate = options.spin;
    dirty = true;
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
  renderer.setAnimationLoop(() => {
    if (!host.clientWidth) return; // another tab of the editor is open
    controls.update();
    if (dirty) { dirty = false; renderer.render(scene, camera); }
  });
  return { show, set, options };
}
