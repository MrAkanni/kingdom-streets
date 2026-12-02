// Kingdom Streets — rigged, animated humans (skinned mesh, 18-bone skeleton, procedural animation)
import * as THREE from 'three';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';
import { roundedBox } from './models.js';

export const SKIN_TONES = ['#ffe0c7', '#f6cfa6', '#eab68a', '#d9a066', '#c68642', '#a86b3c', '#8d5524', '#6f4320', '#5a3518', '#3e2410'];
export const HAIR_COLS = ['#141010', '#2b1a10', '#4a2c18', '#7a4a24', '#b08850', '#e2c48a', '#9a9a9a', '#e8e8e8', '#8a1f1f'];
export const CLOTH_COLS = ['#f5f5f5', '#1d1d1f', '#c1121f', '#e4572e', '#f3a712', '#ffd60a', '#2a9d8f', '#3a86ff', '#1d3557', '#6a4c93', '#ff8fab', '#7f5539', '#606c38', '#adb5bd'];
export const HAIR_STYLES = ['short', 'fade', 'afro', 'long', 'bun', 'braids', 'wrap', 'cap', 'bald'];
export const OUTFITS = ['tshirt', 'longsleeve', 'dress', 'robe'];

const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 });
const BONES = ['root', 'hips', 'spine', 'chest', 'neck', 'head', 'upperArmL', 'foreArmL', 'handL', 'upperArmR', 'foreArmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
const BI = Object.fromEntries(BONES.map((b, i) => [b, i]));
const rp = a => a[Math.floor(Math.random() * a.length)];
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };

function piece(list, geo, color, bone, x, y, z, sx = 1, sy = 1, sz = 1) {
  if (sx !== 1 || sy !== 1 || sz !== 1) geo.scale(sx, sy, sz);
  geo.translate(x, y, z);
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count, col = new THREE.Color(color);
  const ca = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { ca[i * 3] = col.r; ca[i * 3 + 1] = col.g; ca[i * 3 + 2] = col.b; si[i * 4] = BI[bone]; sw[i * 4] = 1; }
  g.setAttribute('color', new THREE.BufferAttribute(ca, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
  list.push(g);
}
const S = (r, ws = 14, hs = 10, ts = 0, tl = Math.PI) => new THREE.SphereGeometry(r, ws, hs, 0, Math.PI * 2, ts, tl);
const C = (r, l, cs = 4, rs = 10) => new THREE.CapsuleGeometry(r, l, cs, rs);
const Cy = (rt, rb, h, rs = 12) => new THREE.CylinderGeometry(rt, rb, h, rs);

/** Random look for a pedestrian */
export function randomLook(o = {}) {
  const body = o.body || (Math.random() < 0.5 ? 'f' : 'm');
  return Object.assign({
    body, skin: rp(SKIN_TONES), hair: rp(HAIR_COLS.slice(0, 7)),
    hairStyle: body === 'f' ? rp(['long', 'bun', 'braids', 'wrap', 'afro', 'long']) : rp(['short', 'fade', 'afro', 'bald', 'cap', 'short']),
    outfit: body === 'f' ? rp(['tshirt', 'longsleeve', 'dress', 'dress']) : rp(['tshirt', 'longsleeve', 'tshirt']),
    top: rp(CLOTH_COLS), bottom: rp(['#1d3557', '#2b2d42', '#3d405b', '#5c4b3a', '#6b705c', '#222', '#7f5539', '#adb5bd']),
    shoes: rp(['#1a1a1a', '#f2f2f2', '#6b3a1e', '#2b2d42', '#c1121f']), beard: body === 'm' && Math.random() < 0.25,
  }, o);
}

/** Build a skinned, rigged human facing +x. */
export function makeHuman(look = {}) {
  const L = Object.assign(randomLook(look.body ? { body: look.body } : {}), look);
  const f = L.body === 'f', sh = f ? 0.19 : 0.22, hipW = f ? 0.1 : 0.095;
  const skin = L.skin, top = L.top, bot = L.bottom, hair = L.hair;
  const long = L.outfit === 'longsleeve' || L.outfit === 'robe';
  const dress = L.outfit === 'dress', robe = L.outfit === 'robe';
  const P = [];
  // torso
  piece(P, S(0.165, 16, 12), dress ? L.dressCol || top : robe ? L.robeCol || top : bot, 'hips', 0, 0.96, 0, 0.9, 0.72, f ? 1.22 : 1.12);
  piece(P, C(0.145, 0.12, 4, 14), robe ? L.robeCol || top : top, 'spine', 0, 1.12, 0, 0.82, 1, f ? 1.12 : 1.2);
  piece(P, C(0.165, 0.14, 4, 14), robe ? L.robeCol || top : top, 'chest', 0, 1.32, 0, f ? 0.78 : 0.82, 1, f ? 1.18 : 1.32);
  for (const z of [-1, 1]) piece(P, S(0.072, 12, 8), robe ? L.robeCol || top : top, 'chest', 0, 1.43, z * (sh - 0.01));
  if (robe) { piece(P, Cy(0.2, 0.36, 1.0, 16), L.robeCol || top, 'hips', 0, 0.5, 0); piece(P, Cy(0.172, 0.172, 0.06, 16), '#c9a227', 'spine', 0, 1.06, 0, 0.85, 1, 1.15); }
  if (dress) piece(P, Cy(0.17, 0.34, 0.52, 16), L.dressCol || top, 'hips', 0, 0.68, 0);
  // neck & head
  piece(P, Cy(0.05, 0.056, 0.12, 10), skin, 'neck', 0, 1.52, 0);
  piece(P, S(0.112, 20, 16), skin, 'head', 0, 1.665, 0, 1.02, 1.13, 0.94);
  for (const z of [-1, 1]) {
    piece(P, S(0.028, 8, 6), shade(skin, 0.92), 'head', -0.005, 1.66, z * 0.104, 0.5, 1, 0.6);
    piece(P, S(0.019, 10, 8), '#ffffff', 'head', 0.093, 1.69, z * 0.04, 0.6, 1, 1);
    piece(P, S(0.011, 8, 6), '#2a1a10', 'head', 0.106, 1.69, z * 0.04, 0.6, 1, 1);
    piece(P, roundedBox(0.014, 0.012, 0.048, 0.005, 1), shade(hair, 0.9), 'head', 0.103, 1.723, z * 0.043);
  }
  piece(P, S(0.022, 8, 6), shade(skin, 0.95), 'head', 0.112, 1.655, 0, 1, 1.25, 0.8);
  piece(P, roundedBox(0.01, 0.013, 0.05, 0.004, 1), '#8a3b3b', 'head', 0.104, 1.612, 0);
  // hair
  const cap = () => piece(P, S(0.119, 18, 12, 0, Math.PI * 0.56), hair, 'head', -0.012, 1.672, 0, 1.05, 1.15, 0.99);
  switch (L.hairStyle) {
    case 'short': cap(); break;
    case 'fade': piece(P, S(0.116, 18, 12, 0, Math.PI * 0.45), hair, 'head', -0.01, 1.675, 0, 1.03, 1.12, 0.98); break;
    case 'afro': piece(P, S(0.16, 16, 12), hair, 'head', -0.025, 1.73, 0, 1, 0.92, 1.05); break;
    case 'long': cap(); piece(P, C(0.1, 0.2, 4, 12), hair, 'head', -0.07, 1.53, 0, 0.55, 1, 1.18); break;
    case 'bun': cap(); piece(P, S(0.058, 10, 8), hair, 'head', -0.1, 1.77, 0); break;
    case 'braids': cap(); for (const z of [-1, 1]) piece(P, C(0.028, 0.3, 3, 8), hair, 'head', -0.05, 1.47, z * 0.085); break;
    case 'wrap': { const w = L.wrapCol || top; piece(P, S(0.14, 14, 10), w, 'head', -0.015, 1.76, 0, 1.08, 0.82, 1.18); piece(P, S(0.08, 10, 8), w, 'head', -0.07, 1.86, 0, 1.2, 0.8, 1.6); break; }
    case 'cap': { const c = L.capCol || top; piece(P, S(0.122, 18, 12, 0, Math.PI * 0.5), c, 'head', -0.01, 1.685, 0, 1.04, 1.1, 1); piece(P, roundedBox(0.12, 0.015, 0.17, 0.006, 1), c, 'head', 0.1, 1.715, 0); break; }
    case 'headcloth': { const c = L.clothCol || '#e9e1cf'; piece(P, S(0.13, 16, 12, 0, Math.PI * 0.6), c, 'head', -0.01, 1.68, 0, 1.05, 1.15, 1.05); piece(P, C(0.11, 0.18, 4, 12), c, 'head', -0.06, 1.52, 0, 0.5, 1, 1.25); piece(P, Cy(0.125, 0.125, 0.025, 16), '#6b4a2a', 'head', -0.01, 1.745, 0, 1.05, 1, 1.0); break; }
  }
  if (L.beard) piece(P, S(0.08, 12, 8), L.beardCol || hair, 'head', 0.055, 1.6, 0, 0.75, 0.8, 1.15);
  // arms
  for (const [s, z] of [['L', -1], ['R', 1]]) {
    const sleeve = robe ? L.robeCol || top : top;
    piece(P, C(0.053, 0.2, 4, 10), sleeve, 'upperArm' + s, 0, 1.32, z * (sh + 0.012));
    piece(P, S(0.047, 10, 8), long ? sleeve : skin, 'foreArm' + s, 0, 1.15, z * (sh + 0.012));
    piece(P, C(0.044, 0.2, 4, 10), long ? sleeve : skin, 'foreArm' + s, 0, 1.03, z * (sh + 0.016));
    piece(P, S(0.047, 10, 8), skin, 'hand' + s, 0.005, 0.865, z * (sh + 0.02), 0.72, 1.35, 0.62);
  }
  // legs
  for (const [s, z] of [['L', -1], ['R', 1]]) {
    const legCol = dress ? skin : bot;
    piece(P, C(0.077, 0.3, 4, 12), dress ? skin : bot, 'thigh' + s, 0, 0.72, z * hipW);
    piece(P, S(0.066, 10, 8), legCol, 'shin' + s, 0, 0.5, z * hipW);
    piece(P, C(0.061, 0.3, 4, 10), legCol, 'shin' + s, 0, 0.3, z * hipW);
    piece(P, roundedBox(0.26, 0.09, 0.108, 0.035, 2), L.shoes, 'foot' + s, 0.05, 0.045, z * hipW);
  }
  if (L.staff) piece(P, Cy(0.03, 0.03, 2.0, 6), '#7a5230', 'handR', 0.02, 1.2, sh + 0.07);
  if (L.basket) piece(P, Cy(0.16, 0.12, 0.16, 12), '#b5823c', 'handL', 0.12, 0.8, -(sh + 0.12));
  const geo = mergeGeometries(P, false);
  geo.computeBoundingSphere(); geo.boundingSphere.radius = 1.4;
  // skeleton
  const W = {
    root: [0, 0, 0], hips: [0, 0.95, 0], spine: [0, 1.07, 0], chest: [0, 1.3, 0], neck: [0, 1.5, 0], head: [0, 1.58, 0],
    upperArmL: [0, 1.43, -sh], foreArmL: [0, 1.15, -sh], handL: [0, 0.9, -sh], upperArmR: [0, 1.43, sh], foreArmR: [0, 1.15, sh], handR: [0, 0.9, sh],
    thighL: [0, 0.93, -hipW], shinL: [0, 0.5, -hipW], footL: [0, 0.08, -hipW], thighR: [0, 0.93, hipW], shinR: [0, 0.5, hipW], footR: [0, 0.08, hipW],
  };
  const PARENT = { hips: 'root', spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', upperArmL: 'chest', foreArmL: 'upperArmL', handL: 'foreArmL', upperArmR: 'chest', foreArmR: 'upperArmR', handR: 'foreArmR', thighL: 'hips', shinL: 'thighL', footL: 'shinL', thighR: 'hips', shinR: 'thighR', footR: 'shinR' };
  const bones = {}, list = [];
  for (const n of BONES) { const b = new THREE.Bone(); b.name = n; bones[n] = b; list.push(b); }
  for (const n of BONES) { const p = PARENT[n], w = W[n]; if (p) { const pw = W[p]; bones[n].position.set(w[0] - pw[0], w[1] - pw[1], w[2] - pw[2]); bones[p].add(bones[n]); } }
  const mesh = new THREE.SkinnedMesh(geo, MAT);
  mesh.add(bones.root); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(list));
  mesh.castShadow = true; mesh.receiveShadow = false;
  const g = new THREE.Group(), body = new THREE.Group(); body.add(mesh); g.add(body);
  if (L.kid) g.scale.setScalar(0.66);
  g.userData = { mesh, bones, body, look: L, ph: Math.random() * 6, t: Math.random() * 10, w: 0, hipY: 0.95, seed: Math.random() * 6, wave: false, talk: false, sit: false };
  return g;
}

/** Procedural animation: idle / walk / run, plus wave, talk and sit overlays. */
export function animateHuman(g, speed, dt) {
  const u = g.userData, B = u.bones; if (!B) return;
  u.t += dt;
  const moving = speed > 0.25, run = speed > 5.6;
  u.w += ((moving ? 1 : 0) - u.w) * Math.min(1, dt * 8);
  u.r = (u.r || 0) + ((run ? 1 : 0) - (u.r || 0)) * Math.min(1, dt * 6);
  if (moving) u.ph += dt * (3.6 + speed * 1.15);
  const w = u.w, r = u.r, s = Math.sin(u.ph), c = Math.cos(u.ph), t = u.t;
  const A = w * (0.55 + r * 0.4);
  const knee = ph => -Math.max(0, Math.sin(ph + 1.35)) * (0.75 + r * 0.7) * w;
  if (u.sit) {
    B.hips.position.y = u.hipY - 0.44; B.thighL.rotation.set(0, 0, 1.5); B.thighR.rotation.set(0, 0, 1.5); B.shinL.rotation.set(0, 0, -1.5); B.shinR.rotation.set(0, 0, -1.5);
    B.footL.rotation.z = 0; B.footR.rotation.z = 0;
  } else {
    B.thighL.rotation.set(0, 0, s * A); B.thighR.rotation.set(0, 0, -s * A);
    B.shinL.rotation.set(0, 0, knee(u.ph) - (1 - w) * 0.02); B.shinR.rotation.set(0, 0, knee(u.ph + Math.PI) - (1 - w) * 0.02);
    B.footL.rotation.z = (Math.max(0, -s) * 0.35 - Math.max(0, s) * 0.15) * w; B.footR.rotation.z = (Math.max(0, s) * 0.35 - Math.max(0, -s) * 0.15) * w;
    B.hips.position.y = u.hipY - r * 0.05 + Math.abs(c) * (0.03 + r * 0.03) * w + (1 - w) * Math.sin(t * 1.7 + u.seed) * 0.004;
  }
  B.hips.rotation.y = s * 0.1 * w;
  B.spine.rotation.set(0, -s * 0.12 * w, -0.04 * w - r * 0.16);
  B.chest.rotation.set(0, -s * 0.12 * w, (1 - w) * Math.sin(t * 1.6 + u.seed) * 0.015);
  B.neck.rotation.set(0, 0, 0.04 * w + r * 0.1);
  B.head.rotation.set(0, (1 - w) * Math.sin(t * 0.37 + u.seed) * 0.4, u.talk ? Math.sin(t * 6) * 0.06 : 0);
  // arms
  const armA = w * (0.5 + r * 0.45), idleSway = (1 - w) * Math.sin(t * 1.2 + u.seed) * 0.03;
  B.upperArmL.rotation.set(0.09 + r * 0.05, 0, -s * armA + idleSway);
  B.upperArmR.rotation.set(-0.09 - r * 0.05, 0, s * armA - idleSway);
  B.foreArmL.rotation.set(0, 0, 0.18 + w * 0.25 + r * 1.05 + Math.max(0, -s) * 0.25 * w);
  B.foreArmR.rotation.set(0, 0, 0.18 + w * 0.25 + r * 1.05 + Math.max(0, s) * 0.25 * w);
  B.handL.rotation.set(0, 0, 0); B.handR.rotation.set(0, 0, 0);
  if (u.talk) {
    B.foreArmL.rotation.z = 0.9 + Math.sin(t * 4.2) * 0.35; B.upperArmL.rotation.z = 0.25 + Math.sin(t * 2.1) * 0.12;
    B.foreArmR.rotation.z = 0.8 + Math.sin(t * 3.7 + 1) * 0.3; B.upperArmR.rotation.z = 0.2 + Math.sin(t * 2.6 + 2) * 0.1;
  }
  if (u.wave) { B.upperArmR.rotation.set(-2.6, 0, 0.15); B.foreArmR.rotation.set(Math.sin(t * 9) * 0.45, 0, 0.25); }
  if (u.carry) { B.upperArmL.rotation.set(0.9, 0, -0.35); B.upperArmR.rotation.set(-0.9, 0, -0.35); B.foreArmL.rotation.z = 1.9; B.foreArmR.rotation.z = 1.9; }
}
export function lieDown(g, on) {
  const b = g.userData.body; b.rotation.z = on ? -Math.PI / 2 : 0; b.position.x = on ? -0.95 : 0; b.position.y = on ? 0.18 : 0;
}
export function disposeHuman(g) { g.userData.mesh.geometry.dispose(); }
