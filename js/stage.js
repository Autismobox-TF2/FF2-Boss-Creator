// The place around the boss: the middle of koth_badlands, with the light that Valve baked into it.
// tools/pack_map.py makes the files. Everything is in the space of the game: Z is up, and 0 is the top of the control point.
import * as THREE from 'three';
import { inTf2, loadPack } from './tf2.js';
import { buildModel } from './mdl.js';
import { makeMaterial, findVmt, isOn, texture } from './materials.js';

// Source draws triangles clockwise
const flip = index => { for (let n = 0; n < index.length; n += 3) [index[n + 1], index[n + 2]] = [index[n + 2], index[n + 1]]; return index; };
const SKY = 'materials/skybox/sky_badlands_01', FAR = 6000, BRIGHT = 1.5;

export async function loadStage() {
  await loadPack('map/badlands');
  const info = JSON.parse(new TextDecoder().decode(inTf2('map/badlands.json'))), data = inTf2('map/badlands.data').buffer;
  const group = new THREE.Group(), light = texture(inTf2('map/light.vtf'));
  Object.assign(light, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping, generateMipmaps: false, minFilter: THREE.LinearFilter, channel: 1 });

  for (const part of info.parts) {
    const g = new THREE.BufferGeometry(), n = part.vertices;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(new Int16Array(data, part.position, n * 3)).map(v => v / 8), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(data, part.uv, n * 2), 2));
    g.setAttribute('uv1', new THREE.BufferAttribute(new Uint16Array(data, part.light, n * 2), 2, true));
    g.setIndex(new THREE.BufferAttribute(flip(new (n < 65536 ? Uint16Array : Uint32Array)(data, part.index, part.indices)), 1));
    const vmt = findVmt(part.material, ['']), map = name => texture(inTf2(`materials/${name.replace(/\.vtf$/, '')}.vtf`));
    const lit = extra => new THREE.MeshBasicMaterial({ lightMap: light, lightMapIntensity: 2 * Math.PI * BRIGHT, side: isOn(vmt, '$nocull') ? THREE.DoubleSide : THREE.FrontSide, ...extra });
    const mesh = new THREE.Mesh(g, lit({ map: map(vmt.$basetexture), alphaTest: isOn(vmt, '$alphatest') ? 0.5 : 0, transparent: isOn(vmt, '$translucent') }));
    mesh.userData = part;
    group.add(mesh);
    if (part.alpha === undefined) continue;
    // Ground with a second texture that fades in
    const colors = new Uint8Array(n * 4).fill(255), alpha = new Uint8Array(data, part.alpha, n);
    alpha.forEach((a, k) => { colors[k * 4 + 3] = a; });
    g.setAttribute('color', new THREE.BufferAttribute(colors, 4, true));
    const over = new THREE.Mesh(g, lit({ map: map(vmt.$basetexture2), vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
    over.renderOrder = -1;
    group.add(over);
  }

  group.add(...makeProps(info.props), makeSky());
  group.traverse(o => { o.matrixAutoUpdate = false; });
  return group;
}

// Models that stand in the map: [path, x, y, z, pitch, yaw, roll, skin]. The same one is only drawn from one copy
export function makeProps(props) {
  const out = [];
  const places = Map.groupBy ? Map.groupBy(props, p => `${p[0]}|${p[7]}`) : props.reduce((m, p) => m.set(`${p[0]}|${p[7]}`, [...(m.get(`${p[0]}|${p[7]}`) ?? []), p]), new Map());
  for (const list of places.values()) {
    const [path, , , , , , , skin] = list[0], stem = path.slice(0, -4), rad = Math.PI / 180;
    const { mdl, vvd, meshes } = buildModel(...['.mdl', '.vvd', '.dx90.vtx'].map(e => inTf2(stem + e)));
    const at = list.map(p => new THREE.Matrix4().compose(new THREE.Vector3(p[1], p[2], p[3]), new THREE.Quaternion().setFromEuler(new THREE.Euler(p[6] * rad, p[4] * rad, p[5] * rad, 'ZYX')), new THREE.Vector3(1, 1, 1)));
    for (const m of meshes.filter(x => x.model === 0)) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(vvd.position, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(vvd.normal, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(vvd.uv, 2));
      g.setIndex(new THREE.BufferAttribute(flip(m.index.slice()), 1));
      const material = makeMaterial(mdl.materials[(mdl.skins[skin] ?? mdl.skins[0])?.[m.material] ?? m.material], mdl.materialPaths, []);
      const all = new THREE.InstancedMesh(g, material, at.length);
      at.forEach((matrix, n) => all.setMatrixAt(n, matrix));
      all.frustumCulled = false;
      all.userData = { props: list.map(p => props.indexOf(p)) };
      out.push(all);
    }
  }
  return out;
}

// The sky. Its pictures lie on a box around everything
export function makeSky() {
  const sky = new THREE.Group();
  const face = (name, forward, right, up) => {
    const picture = inTf2(`${SKY}${name}.vtf`), map = texture(picture), f = new THREE.Vector3(...forward), r = new THREE.Vector3(...right), u = new THREE.Vector3(...up);
    map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
    const half = picture.h < picture.w; // half a picture ends at the horizon. Below it, the last row goes on
    const corner = (x, y) => f.clone().add(r.clone().multiplyScalar(x)).add(u.clone().multiplyScalar(y)).multiplyScalar(FAR);
    const g = new THREE.BufferGeometry().setFromPoints([corner(-1, 1), corner(1, 1), corner(1, -1), corner(-1, -1)]);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(half ? [0, 0, 1, 0, 1, 2, 0, 2] : [0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    sky.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, depthWrite: false, fog: false })));
  };
  face('rt', [1, 0, 0], [0, -1, 0], [0, 0, 1]);
  face('lf', [-1, 0, 0], [0, 1, 0], [0, 0, 1]);
  face('bk', [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  face('ft', [0, -1, 0], [-1, 0, 0], [0, 0, 1]);
  face('up', [0, 0, 1], [0, -1, 0], [-1, 0, 0]);
  sky.renderOrder = -10;
  sky.children.forEach(m => { m.renderOrder = -10; });
  return sky;
}
