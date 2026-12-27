// Reads models from other programs (.fbx, .obj, .glb, .gltf, .vrm, .dae, .stl, .ply, .smd) into one plain shape:
// { position, normal, uv, skin: { index, weight } | null, bones: [{ name, parent, pos }], parts: [{ material, index }],
//   materials: [{ name, picture, seeThrough, bothSides }], missing: [names of textures that were not there] }
// Y is up and Z is forward, as in most programs and in the class models of TF2.
import * as THREE from 'three';
import { PICTURES } from './kinds.js';

const TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', bmp: 'image/bmp', gif: 'image/gif' };
const base = p => decodeURIComponent(p).replace(/\\/g, '/').replace(/^.*\//, '').toLowerCase();
const text = u8 => new TextDecoder().decode(u8);
const MAX = 1024; // pixels per side

// others: [[path, Uint8Array]], everything that was dropped in along with it
export async function readSource(name, bytes, others) {
  const kind = /\.(\w+)$/.exec(name)[1].toLowerCase(), byName = new Map(others.map(([p, d]) => [base(p), d])), missing = new Set(), urls = [];
  const url = (data, type) => { const u = URL.createObjectURL(new Blob([data], { type })); urls.push(u); return u; };
  // Files that a model points to are looked for by name among the files that came with it. Nothing is fetched from anywhere else
  let waiting = 0, done;
  const idle = new Promise(r => { done = r; }), manager = new THREE.LoadingManager(() => done());
  manager.onStart = () => { waiting++; };
  manager.setURLModifier(u => {
    if (/^(blob|data):/.test(u)) return u;
    const n = base(u), hit = byName.get(n) ?? [...byName].find(([k]) => PICTURES.test(k) && k.replace(/\.\w+$/, '') === n.replace(/\.\w+$/, ''))?.[1];
    if (!hit) { missing.add(n); return 'data:,'; }
    return url(hit, TYPES[/\w+$/.exec(n)[0]] ?? '');
  });
  const load = async file => (await import(`../../vendor/loaders/${file}Loader.js`))[`${file}Loader`];
  if ([name, ...byName.keys()].some(n => /\.tga$/i.test(n)) || kind === 'fbx' || kind === 'dae') manager.addHandler(/\.tga$/i, new (await load('TGA'))(manager));
  try {
    let root;
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    if (kind === 'fbx') root = new (await load('FBX'))(manager).parse(buffer, '');
    else if (kind === 'obj') {
      const loader = new (await load('OBJ'))(manager), code = text(bytes), lib = byName.get(base(/^mtllib\s+(.+)$/m.exec(code)?.[1]?.trim() ?? '')) ?? others.find(([p]) => /\.mtl$/i.test(p))?.[1];
      if (lib) { const m = new (await load('MTL'))(manager).parse(text(lib), ''); m.preload(); loader.setMaterials(m); } else if (/^mtllib/m.test(code)) missing.add(base(/^mtllib\s+(.+)$/m.exec(code)[1].trim()));
      root = loader.parse(code);
    } else if (/^(glb|gltf|vrm)$/.test(kind)) {
      const loader = new (await load('GLTF'))(manager);
      loader.register(parser => { parser.textureLoader = new THREE.TextureLoader(manager); return { name: 'pictures' }; }); // its own way needs fetch(), which some places don't allow for blobs
      root = (await loader.parseAsync(buffer, '')).scene;
    }
    else if (kind === 'dae') root = new (await load('Collada'))(manager).parse(text(bytes), '').scene;
    else if (kind === 'smd') root = readSmd(text(bytes), others, manager);
    else {
      const g = new (await load(kind.toUpperCase()))(manager).parse(buffer);
      if (!g.attributes.normal) g.computeVertexNormals();
      root = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ name: 'color', color: 0xb9b0a2, vertexColors: !!g.attributes.color }));
      if (kind === 'stl') root.rotation.x = -Math.PI / 2; // for printing, where Z is up
    }
    if (waiting) await Promise.race([idle, new Promise(r => setTimeout(r, 15000))]);
    const shape = collect(root, /^(glb|gltf|vrm)$/.test(kind));
    shape.missing = [...missing].filter(n => n && !/\.bin$/.test(n));
    return shape;
  } catch (e) {
    if (/DRACO/i.test(e.message)) throw new Error('This file is compressed with Draco. Export it again without compression');
    throw e;
  } finally { urls.forEach(u => URL.revokeObjectURL(u)); }
}

// Valve's own text format, from Crowbar or Blender Source Tools
function readSmd(code, others, manager) {
  const lines = code.split(/\r?\n/), nodes = [], frame = new Map(), byMaterial = new Map();
  let part = '', time = -1;
  for (let n = 0; n < lines.length; n++) {
    const l = lines[n].trim();
    if (!part) { if (/^(nodes|skeleton|triangles)$/.test(l)) part = l; continue; }
    if (l === 'end') { part = ''; continue; }
    if (!l) continue;
    if (part === 'nodes') { const m = /^(\d+)\s+"([^"]*)"\s+(-?\d+)/.exec(l); if (m) nodes[+m[1]] = { name: m[2], parent: +m[3] }; }
    else if (part === 'skeleton') { if (l.startsWith('time')) time++; else if (time === 0) { const v = l.split(/\s+/).map(Number); frame.set(v[0], v.slice(1)); } }
    else {
      const list = byMaterial.get(l) ?? byMaterial.set(l, []).get(l);
      for (let k = 0; k < 3; k++) list.push(lines[++n].trim().split(/\s+/).map(Number));
    }
  }
  if (!byMaterial.size) throw new Error('This .smd only has an animation, no model');
  const root = new THREE.Group(), bones = nodes.map(n => Object.assign(new THREE.Bone(), { name: n.name }));
  nodes.forEach((n, k) => {
    const v = frame.get(k) ?? [0, 0, 0, 0, 0, 0];
    bones[k].position.set(v[0], v[1], v[2]);
    bones[k].quaternion.setFromEuler(new THREE.Euler(v[3], v[4], v[5], 'ZYX'));
    (bones[n.parent] ?? root).add(bones[k]);
  });
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones.filter(Boolean));
  for (const [name, list] of byMaterial) {
    const g = new THREE.BufferGeometry(), index = [], weight = [];
    for (const v of list) {
      const links = v[9] ? Array.from({ length: v[9] }, (_, k) => [v[10 + k * 2], v[11 + k * 2]]).sort((a, b) => b[1] - a[1]).slice(0, 4) : [[v[0], 1]];
      while (links.length < 4) links.push([0, 0]);
      index.push(...links.map(x => x[0])); weight.push(...links.map(x => x[1]));
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(v => v.slice(1, 4)), 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(list.flatMap(v => v.slice(4, 7)), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(list.flatMap(v => v.slice(7, 9)), 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(index, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weight, 4));
    const stem = base(name).replace(/\.\w+$/, ''), picture = others.find(([p]) => PICTURES.test(p) && base(p).replace(/\.\w+$/, '') === stem);
    const m = new THREE.MeshStandardMaterial({ name: stem, map: picture ? (manager.getHandler(picture[0]) ?? new THREE.TextureLoader(manager)).load(picture[0]) : null });
    const mesh = new THREE.SkinnedMesh(g, m);
    root.add(mesh);
    mesh.bind(skeleton, new THREE.Matrix4());
  }
  return root;
}

// ---------- From three.js to plain lists ----------

function collect(root, gltf) {
  root.updateMatrixWorld(true);
  const meshes = [], nodes = [];
  root.traverse(o => { if (o.isMesh && o.geometry?.attributes.position && o.visible) meshes.push(o); });
  if (!meshes.length) throw new Error('There is no model in this file, or only an animation');
  for (const m of meshes) if (m.isSkinnedMesh) for (const b of m.skeleton.bones) if (b && !nodes.includes(b)) nodes.push(b);
  // The FBX reader puts a copy of a bone inside that bone for every other mesh that uses it. All copies are one bone
  const real = b => { while (b.parent?.isBone && b.parent.name === b.name) b = b.parent; return b; }, copies = nodes.splice(0);
  for (const b of copies) if (!nodes.includes(real(b))) nodes.push(real(b));
  const number = new Map(nodes.map((b, n) => [b, n])), above = b => { for (let p = b.parent; p; p = p.parent) if (number.has(p)) return number.get(p); return -1; };
  for (const b of copies) number.set(b, number.get(real(b)));
  const bones = nodes.map(b => ({ name: b.name, parent: above(b), pos: new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).toArray() }));

  const position = [], normal = [], uv = [], skinIndex = [], skinWeight = [], parts = new Map(), materials = [];
  const v = new THREE.Vector3(), n = new THREE.Vector3(), t = new THREE.Vector2(), all = new THREE.Matrix4(), one = new THREE.Matrix4();
  for (const mesh of meshes) {
    const g = mesh.geometry, p = g.attributes.position, count = p.count, start = position.length / 3, skinned = mesh.isSkinnedMesh && g.attributes.skinIndex;
    if (!g.attributes.normal) g.computeVertexNormals();
    const list = [mesh.material].flat(), mats = skinned && mesh.skeleton.bones.map((b, k) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, mesh.skeleton.boneInverses[k]));
    // A thing without weights of its own that hangs on a bone, such as a sword in a hand, moves with that bone
    let on = -1;
    for (let o = mesh.parent; o && !skinned; o = o.parent) if (number.has(o)) { on = number.get(o); break; }
    const map = m => m?.map ?? m?.emissiveMap ?? null, groups = g.groups.length && list.length > 1 ? g.groups : [{ start: 0, count: Infinity, materialIndex: 0 }];
    const using = map(list[groups[0].materialIndex ?? 0]), colors = g.attributes.color && !using && list.some(m => m?.vertexColors) ? g.attributes.color : null;
    if (using) using.updateMatrix();
    for (let k = 0; k < count; k++) {
      v.fromBufferAttribute(p, k); n.fromBufferAttribute(g.attributes.normal, k);
      let m = mesh.matrixWorld;
      const w = [0, 0, 0, 0], at = [Math.max(on, 0), 0, 0, 0];
      if (skinned) {
        let sum = 0;
        for (let c = 0; c < 4; c++) { w[c] = g.attributes.skinWeight.getComponent(k, c); sum += w[c]; }
        all.elements.fill(0);
        for (let c = 0; c < 4; c++) {
          const b = g.attributes.skinIndex.getComponent(k, c);
          w[c] = sum ? w[c] / sum : +!c;
          at[c] = number.get(mesh.skeleton.bones[b]) ?? 0;
          if (w[c] && mats[b]) for (let e = 0; e < 16; e++) all.elements[e] += mats[b].elements[e] * w[c];
        }
        m = one.multiplyMatrices(all, mesh.bindMatrix);
      } else if (on >= 0) w[0] = 1;
      v.applyMatrix4(m); n.transformDirection(m);
      position.push(v.x, v.y, v.z); normal.push(n.x, n.y, n.z);
      skinIndex.push(...at); skinWeight.push(...w);
      if (colors) {
        // Vertex colors become places in a small picture of 4096 colors
        const c = [0, 1, 2].map(x => Math.round(Math.min(1, new THREE.Color().setRGB(colors.getX(k), colors.getY(k), colors.getZ(k)).convertLinearToSRGB().toArray()[x]) * 15));
        uv.push(((c[0] + (c[2] & 3) * 16) + 0.5) / 64, ((c[1] + (c[2] >> 2) * 16) + 0.5) / 64);
      } else if (g.attributes.uv) {
        t.fromBufferAttribute(g.attributes.uv, k);
        if (using) t.applyMatrix3(using.matrix);
        uv.push(t.x, (using ? using.flipY : !gltf) ? 1 - t.y : t.y);
      } else uv.push(0, 0);
    }
    const total = g.index ? g.index.count : count, flipped = mesh.matrixWorld.determinant() < 0 && !skinned;
    for (const group of groups) {
      const material = list[group.materialIndex ?? 0] ?? list[0], key = colors ? 'colors' : material;
      if (material.visible === false || material.opacity === 0) continue;
      if (!parts.has(key)) { parts.set(key, { material: materials.length, index: [] }); materials.push(colors ? { name: 'colors', picture: palette(), seeThrough: '', bothSides: false } : describe(material, gltf, map(material))); }
      const out = parts.get(key).index, end = Math.min(total, group.start + group.count);
      for (let k = group.start; k + 2 < end; k += 3) {
        const tri = [0, 1, 2].map(c => start + (g.index ? g.index.getX(k + c) : k + c));
        out.push(tri[0], tri[flipped ? 2 : 1], tri[flipped ? 1 : 2]);
      }
    }
  }
  return { position, normal, uv, skin: nodes.length ? { index: skinIndex, weight: skinWeight } : null, bones, parts: [...parts.values()].filter(p => p.index.length), materials };
}

function palette() {
  const data = new Uint8ClampedArray(64 * 64 * 4);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) data.set([(x & 15) * 17, (y & 15) * 17, ((x >> 4) | ((y >> 4) << 2)) * 17, 255], (y * 64 + x) * 4);
  return { w: 64, h: 64, data, sharp: true };
}

const twoPower = n => Math.min(MAX, 2 ** Math.max(2, Math.round(Math.log2(n))));
function describe(m, gltf, map) {
  const alpha = gltf ? (m.alphaTest > 0 ? 'cut' : m.transparent ? 'soft' : '') : m.opacity < 0.98 ? 'soft' : '';
  const out = { name: m.name || 'material', seeThrough: alpha, bothSides: m.side === THREE.DoubleSide && gltf, picture: null }, image = map?.image;
  const color = (map && !m.map ? m.emissive : m.color) ?? new THREE.Color(1, 1, 1);
  if (!image?.width) {
    const c = color.clone().convertLinearToSRGB().toArray().map(x => Math.round(Math.min(1, x) * 255)), data = new Uint8ClampedArray(8 * 8 * 4);
    for (let p = 0; p < data.length; p += 4) data.set([...c, alpha === 'soft' ? Math.round(m.opacity * 255) : 255], p);
    return Object.assign(out, { picture: { w: 8, h: 8, data } });
  }
  const c = Object.assign(document.createElement('canvas'), { width: twoPower(image.width), height: twoPower(image.height) }), g = c.getContext('2d', { willReadFrequently: true });
  let from = image;
  if (image.data) {
    from = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
    const pixels = new Uint8ClampedArray(image.width * image.height * 4), step = image.data.length / (image.width * image.height);
    for (let p = 0; p < image.width * image.height; p++) for (let k = 0; k < 4; k++) pixels[p * 4 + k] = k < step ? image.data[p * step + k] : 255;
    from.getContext('2d').putImageData(new ImageData(pixels, image.width, image.height), 0, 0);
  }
  g.drawImage(from, 0, 0, c.width, c.height);
  const data = g.getImageData(0, 0, c.width, c.height).data;
  // In .glb files the color tints the picture. In the others it is only for when there is no picture
  if (gltf && Math.min(color.r, color.g, color.b) < 0.99) {
    const table = color.toArray().map(k => Uint8ClampedArray.from({ length: 256 }, (_, x) => new THREE.Color().setRGB(x / 255, 0, 0, THREE.SRGBColorSpace).multiplyScalar(k).convertLinearToSRGB().r * 255));
    for (let p = 0; p < data.length; p++) if ((p & 3) < 3) data[p] = table[p & 3][data[p]];
  }
  let clear = 0;
  for (let p = 3; p < data.length; p += 4) if (data[p] < 128) clear++;
  if (!out.seeThrough && !gltf && clear > data.length / 4 * 0.002) out.seeThrough = 'cut';
  if (!clear && out.seeThrough === 'cut') out.seeThrough = '';
  if (!out.seeThrough) for (let p = 3; p < data.length; p += 4) data[p] = 255;
  return Object.assign(out, { picture: { w: c.width, h: c.height, data } });
}
