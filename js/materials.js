// Turns Valve materials (.vmt) and textures (.vtf) into three.js materials.
import * as THREE from 'three';
import { findFile, readVmt } from './files.js';
import { inTf2 } from './tf2.js';
import { readVtf } from './vtf.js';

// Files of the person come before those of TF2
export const look = path => findFile(path) ?? inTf2(path);
// The game leaves out the ending of a texture, which is sometimes the one of the file it was made from
const bare = name => name.replace(/\.(vtf|psd|tga)$/i, '');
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
  const load = name => { const data = name && look(`materials/${bare(name)}.vtf`); return { value: data ? texture(data) : null }; };
  const refract = vmt.shader.startsWith('eyerefract'), number = (v, or) => (Number.isFinite(parseFloat(v)) ? parseFloat(v) : or);
  const dark = (vmt.$ambientocclcolor ?? '').match(/[\d.]+/g)?.map(Number) ?? [0.33];
  const e = {
    right: { value: new THREE.Vector4() }, up: { value: new THREE.Vector4() }, iris: load(vmt.$iris), ball: load(!refract && vmt.$basetexture), shade: load(refract && vmt.$ambientoccltexture),
    dark: { value: new THREE.Vector3(...(dark.length < 3 ? Array(3).fill(dark[0]) : dark)) }, wide: { value: Math.min(1, Math.max(0, number(vmt.$dilation, 0.5))) * 2.5 - 1.25 },
  };
  for (const k of ['iris', 'ball', 'shade']) if (e[k].value) e[k].value.wrapS = e[k].value.wrapT = THREE.ClampToEdgeWrapping;
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
  m.userData.eye = e;
  m.addEventListener('dispose', () => ['iris', 'ball', 'shade'].forEach(k => e[k].value?.dispose()));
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

// Metal, leather and skin shine where a mask says so. Follows Valve's public skin_ps20b.fxc: every light shines around the direction
// that mirrors it, and at the edges of a shape ("rim"). In TF2 the masks are in the transparency of textures. The files of this site
// have them as small pictures named <texture>_shine
function shine(m, vmt) {
  if (!isOn(vmt, '$phong')) return;
  const load = name => {
    const path = tidy(`materials/${bare(name)}`), theirs = findFile(`${path}.vtf`), small = !theirs || path.endsWith('_shine'), data = theirs ?? inTf2(path.endsWith('_shine') ? `${path}.vtf` : `${path}_shine.vtf`);
    try { return data ? { map: texture(data, THREE.NoColorSpace), small } : null; } catch { return null; }
  };
  const number = (key, or) => { const v = parseFloat(vmt[key]); return Number.isFinite(v) ? v : or; }, three = (key, or) => { const v = (vmt[key] ?? '').match(/-?[\d.]+/g)?.map(Number) ?? []; return new THREE.Vector3(...(v.length === 3 ? v : or)); };
  const whole = key => Math.trunc(number(key, 0)) !== 0, from = vmt.$phongmask ?? (isOn(vmt, '$basemapalphaphongmask') ? vmt.$basetexture : vmt.$bumpmap);
  const mask = from ? load(from) : null;
  if (from && !mask) return; // without its mask, all of it would shine
  const power = vmt.$phongexponenttexture && (vmt.$phongexponent == null || whole('$rimmask')) ? load(vmt.$phongexponenttexture) : null, varies = power && vmt.$phongexponent == null, rim = whole('$rimlight');
  const set = {
    shineMask: { value: mask?.map }, shinePower: { value: power?.map }, shineRange: { value: three('$phongfresnelranges', [0, 0.5, 1]) }, shineTint: { value: three('$phongtint', [1, 1, 1]) },
    shineHow: { value: new THREE.Vector4(varies ? number('$phongexponentfactor', 149) : Math.max(1, number('$phongexponent', 5)), number('$phongboost', 1), Math.max(1, number('$rimlightexponent', 4)), number('$rimlightboost', 1)) },
  };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, set);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
      uniform sampler2D shineMask; uniform sampler2D shinePower; uniform vec3 shineRange; uniform vec3 shineTint; uniform vec4 shineHow;
      float shineExponent = 5.0; vec3 shineSum = vec3(0.0); vec3 rimSum = vec3(0.0);
      #undef RE_Direct
      #define RE_Direct RE_Direct_Shine
      void RE_Direct_Shine(const in IncidentLight light, const in vec3 at, const in vec3 normal, const in vec3 view, const in vec3 coat, const in PhysicalMaterial material, inout ReflectedLight result) {
        RE_Direct_Physical(light, at, normal, view, coat, material, result);
        float mirrored = saturate(dot(reflect(-view, normal), light.direction));
        vec3 bright = light.color * saturate(dot(normal, light.direction));
        shineSum += bright * pow(mirrored, shineExponent);
        rimSum += bright * pow(mirrored, shineHow.z);
      }`).replace('#include <map_fragment>', `#include <map_fragment>
      float shineOn = ${mask ? `texture2D(shineMask, vMapUv).${mask.small ? 'r' : 'a'}` : '1.0'};
      ${isOn(vmt, '$invertphongmask') ? 'shineOn = 1.0 - shineOn;' : ''}
      ${power ? 'vec4 shineMore = texture2D(shinePower, vMapUv);' : ''}
      shineExponent = ${varies ? '1.0 + shineHow.x * shineMore.r' : 'shineHow.x'};`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      float edge = 1.0 - saturate(dot(geometryNormal, geometryViewDir));
      edge *= edge;
      shineSum *= shineOn * shineHow.y * (edge > 0.5 ? mix(shineRange.y, shineRange.z, 2.0 * edge - 1.0) : mix(shineRange.x, shineRange.y, 2.0 * edge));
      ${rim ? `float rimOn = edge * edge${power && whole('$rimmask') ? ` * shineMore.${power.small ? 'b' : 'a'}` : ''};
      shineSum = max(shineSum, rimSum * rimOn);
      #if NUM_HEMI_LIGHTS > 0 // half of it, because this light is stronger here than the ambient light in most maps
        shineSum += 0.5 * getHemisphereLightIrradiance(hemisphereLights[0], geometryViewDir) * shineHow.w * saturate(rimOn * dot(geometryNormal, hemisphereLights[0].direction));
      #endif` : ''}
      reflectedLight.directSpecular += RECIPROCAL_PI * shineSum * ${power && whole('$phongalbedotint') && !vmt.$phongtint ? 'mix(vec3(1.0), diffuseColor.rgb, shineMore.g)' : 'shineTint'};`);
  };
  m.customProgramCacheKey = () => `shine${[mask?.small, power?.small, !!varies, rim, isOn(vmt, '$invertphongmask'), whole('$rimmask'), whole('$phongalbedotint') && !vmt.$phongtint]}`;
  m.addEventListener('dispose', () => { mask?.map.dispose(); power?.map.dispose(); });
}

export function makeMaterial(name, paths, missing) {
  if (!paths.length) paths = [''];
  const vmt = findVmt(name, paths);
  if (vmt?.$iris && /eye/.test(vmt.shader ?? '')) return eye(vmt);
  const m = new THREE.MeshStandardMaterial({ color: 0xb9b0a2, roughness: 0.82 });
  const wanted = vmt?.$basetexture ? [`materials/${bare(vmt.$basetexture)}.vtf`] : paths.map(d => `materials/${d}/${name}.vtf`);
  let broken = false;
  for (const w of wanted) {
    const data = look(w);
    if (!data) continue;
    try { const map = m.map = texture(data); m.color.set(0xffffff); m.addEventListener('dispose', () => map.dispose()); } catch (e) { broken = true; missing.push(`${tidy(w)} (${e.message})`); }
    break;
  }
  if (!m.map && !broken) missing.push(tidy(vmt ? wanted[0] : `materials/${paths[0]}/${name}.vmt`));
  if (isOn(vmt, '$alphatest')) m.alphaTest = parseFloat(vmt.$alphatestreference) || 0.5;
  else if (isOn(vmt, '$translucent')) { m.transparent = true; m.depthWrite = false; }
  else if (isOn(vmt, '$additive')) { m.transparent = true; m.blending = THREE.AdditiveBlending; m.depthWrite = false; }
  if (isOn(vmt, '$nocull')) m.side = THREE.DoubleSide;
  if (vmt?.$no_draw === '1') m.visible = false;
  if (m.map) shine(m, vmt);
  return m;
}
