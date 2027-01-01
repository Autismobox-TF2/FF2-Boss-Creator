// Models that stand somewhere: reading one into meshes, and putting it upright.
import * as THREE from 'three';
import { buildModel, findPosture } from './mdl.js';
import { readAnimations, restMatrices, player, firstChoice } from './anim.js';
import { findFile } from './files.js';
import { look, makeMaterial, aimEye } from './materials.js';
import { classOfAnimations, hasTf2, loadPack, packsOf } from './tf2.js';

// Reads a model and makes its meshes
export function build(path) {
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

// A model that stands still, with everything of TF2 that it needs. skin is 0 for RED and 1 for BLU.
// copy() gives another one of it, which uses the same meshes
export async function loadFigure(path, skin) {
  if (!findFile(path)) await Promise.all(packsOf(path).map(loadPack));
  if (!look(path)) return null;
  const made = build(path), { mdl } = made.data, skins = mdl.skins[skin] ?? mdl.skins[0] ?? [];
  const moves = hasTf2() ? [...new Set(mdl.includes.filter(i => !findFile(i)).map(classOfAnimations).filter(Boolean))] : [];
  await Promise.all(moves.map(c => loadPack(`animations/${c}`)));
  const anims = [path, ...mdl.includes].flatMap(p => {
    const data = look(p);
    try { return data ? readAnimations(data, look(p.replace(/\.mdl$/i, '.ani'))) : []; } catch { return []; } // a damaged file has no animations
  });
  const stand = anims.find(a => /ACT_MP_STAND_MELEE$/i.test(a.activity)) ?? firstChoice(anims), posture = !stand && findPosture(mdl.bones), turn = new THREE.Matrix4();
  if (stand) player(stand, mdl.bones)(0, made.joints.map(j => j.matrixWorld)); else made.joints.forEach((j, n) => j.matrixWorld.copy(made.rest[n]));
  if (posture) turn.set(...posture.forward, 0, ...posture.left, 0, ...posture.up, 0, 0, 0, 0, 1);
  made.skeleton.update();
  for (const m of made.meshes) {
    const index = skins[m.userData.material] ?? m.userData.material;
    m.material = makeMaterial(mdl.materials[index], mdl.materialPaths, []);
    if (m.material.userData.eye && m.userData.eye) aimEye(m.material, m.userData.eye, made.rest);
    m.visible = m.userData.model === 0;
  }
  const copy = () => {
    const body = new THREE.Group();
    body.matrixAutoUpdate = false;
    body.matrix.copy(turn);
    for (const m of made.meshes) {
      if (!m.visible) continue;
      const mesh = new THREE.SkinnedMesh(m.geometry, m.material);
      mesh.bindMode = THREE.DetachedBindMode;
      mesh.bind(made.skeleton, new THREE.Matrix4());
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      body.add(mesh);
    }
    return new THREE.Group().add(body);
  };
  return { copy, dispose() { for (const m of made.meshes) { m.geometry.dispose(); m.material.dispose(); } made.skeleton.dispose(); } };
}
