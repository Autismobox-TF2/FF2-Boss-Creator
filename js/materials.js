// Turns Valve materials (.vmt) and textures (.vtf) into three.js materials.
import * as THREE from 'three';
import { findFile, readVmt } from './files.js';
import { inTf2 } from './tf2.js';
import { readVtf } from './vtf.js';

// Files of the person come before those of TF2
export const look = path => findFile(path) ?? inTf2(path);
const tidy = path => path.replace(/\\/g, '/').replace(/\/+/g, '/');

export function texture(data, colorSpace = THREE.SRGBColorSpace) {
  const t = data.w ? data : readVtf(data), map = new THREE.DataTexture(new Uint8Array(t.data.buffer), t.w, t.h, THREE.RGBAFormat);
  return Object.assign(map, { colorSpace, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
}
export function findVmt(name, paths) {
  for (const dir of paths) {
    const data = look(`materials/${dir}/${name}.vmt`);
    if (data) { try { return readVmt(data); } catch { return {}; } }
  }
  return null;
}
export const isOn = (vmt, key) => !!vmt?.[key] && vmt[key] !== '0';

// Eyes draw an iris on the ball, pointing where the eye looks. The shader "Eyes" lays it over a texture of the ball. "EyeRefract"
// has the white of the eye in the same texture, so it only uses the middle half of it. Follows Valve's eye_refract_ps2x.fxc
function eye(vmt) {
  const load = name => { const data = name && look(`materials/${name.replace(/\.vtf$/i, '')}.vtf`); return { value: data ? texture(data) : null }; };
  const refract = vmt.shader.startsWith('eyerefract'), number = (v, or) => (Number.isFinite(parseFloat(v)) ? parseFloat(v) : or);
  const dark = (vmt.$ambientocclcolor ?? '').match(/[\d.]+/g)?.map(Number) ?? [0.33];
  const e = {
    right: { value: new THREE.Vector4() }, up: { value: new THREE.Vector4() }, iris: load(vmt.$iris), ball: load(!refract && vmt.$basetexture), shade: load(refract && vmt.$ambientoccltexture),
    dark: { value: new THREE.Vector3(...(dark.length < 3 ? Array(3).fill(dark[0]) : dark)) }, wide: { value: Math.min(1, Math.max(0, number(vmt.$dilation, 0.5))) * 2.5 - 1.25 },
  };
  for (const k of ['iris', 'ball', 'shade']) if (e[k].value) e[k].value.wrapS = e[k].value.wrapT = THREE.ClampToEdgeWrapping;
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
  m.userData.eye = e;
  const iris = refract ? `
    vec2 at = vEye * 0.5 - 0.25;
    at *= mix(1.0, clamp(length(at) / 0.2, 0.0, 1.0), eyeWide); // the size of the pupil
    diffuseColor.rgb = texture2D(eyeIris, at + 0.5).rgb;` : `
    vec4 iris = texture2D(eyeIris, vEye);
    diffuseColor.rgb = mix(diffuseColor.rgb, iris.rgb, iris.a);`;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { eyeRight: e.right, eyeUp: e.up, eyeIris: e.iris, eyeBall: e.ball, eyeShade: e.shade, eyeDark: e.dark, eyeWide: e.wide });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vEye; varying vec2 vBall; uniform vec4 eyeRight; uniform vec4 eyeUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEye = vec2(dot(eyeRight, vec4(position, 1.0)), dot(eyeUp, vec4(position, 1.0))); vBall = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vEye; varying vec2 vBall; uniform sampler2D eyeIris; uniform sampler2D eyeBall; uniform sampler2D eyeShade; uniform vec3 eyeDark; uniform float eyeWide;')
      .replace('#include <map_fragment>', `${e.ball.value ? 'diffuseColor.rgb = texture2D(eyeBall, vBall).rgb;' : ''}${e.iris.value ? iris : ''}${e.shade.value ? '\n    diffuseColor.rgb *= mix(eyeDark, vec3(1.0), texture2D(eyeShade, vBall).rgb);' : ''}`);
  };
  m.customProgramCacheKey = () => `eye${refract}${!!e.iris.value}${!!e.ball.value}${!!e.shade.value}`;
  return m;
}

// Where the iris goes: straight ahead from the middle of the eye. rest holds where the bones are when the vertices are as they are stored
export function aimEye(material, eye, rest) {
  const { right, up } = material.userData.eye, bone = rest[eye.bone], turn = v => new THREE.Vector3(...v).transformDirection(bone);
  const center = new THREE.Vector3(...eye.center).applyMatrix4(bone), forward = turn(eye.forward), side = new THREE.Vector3().crossVectors(forward, turn(eye.up)).normalize();
  forward.addScaledVector(side, eye.offset).normalize();
  side.crossVectors(forward, turn(eye.up)).normalize();
  const top = new THREE.Vector3().crossVectors(side, forward).normalize();
  for (const [to, axis] of [[right, side], [up, top]]) { axis.multiplyScalar(-eye.scale); to.value.set(...axis, 0.5 - axis.dot(center)); }
}

export function makeMaterial(name, paths, missing) {
  if (!paths.length) paths = [''];
  const vmt = findVmt(name, paths);
  if (vmt?.$iris && /eye/.test(vmt.shader ?? '')) return eye(vmt);
  const m = new THREE.MeshStandardMaterial({ color: 0xb9b0a2, roughness: 0.82 });
  const wanted = vmt?.$basetexture ? [`materials/${vmt.$basetexture.replace(/\.vtf$/i, '')}.vtf`] : paths.map(d => `materials/${d}/${name}.vtf`);
  let broken = false;
  for (const w of wanted) {
    const data = look(w);
    if (!data) continue;
    try { m.map = texture(data); m.color.set(0xffffff); } catch (e) { broken = true; missing.push(`${tidy(w)} (${e.message})`); }
    break;
  }
  if (!m.map && !broken) missing.push(tidy(vmt ? wanted[0] : `materials/${paths[0]}/${name}.vmt`));
  if (isOn(vmt, '$alphatest')) m.alphaTest = parseFloat(vmt.$alphatestreference) || 0.5;
  else if (isOn(vmt, '$translucent')) { m.transparent = true; m.depthWrite = false; }
  else if (isOn(vmt, '$additive')) { m.transparent = true; m.blending = THREE.AdditiveBlending; m.depthWrite = false; }
  if (isOn(vmt, '$nocull')) m.side = THREE.DoubleSide;
  if (vmt?.$no_draw === '1') m.visible = false;
  return m;
}
