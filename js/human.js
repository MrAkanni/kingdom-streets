// Kingdom Streets — rigged, animated humans
// Skinned mesh on an 18-bone skeleton, smooth-weighted joints, painted faces that blink, layered hair and clothing details.
import * as THREE from 'three';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';
import { roundedBox } from './models.js';

export const SKIN_TONES = ['#ffe0c7', '#f6cfa6', '#eab68a', '#d9a066', '#c68642', '#a86b3c', '#8d5524', '#6f4320', '#5a3518', '#3e2410'];
export const HAIR_COLS = ['#141010', '#2b1a10', '#4a2c18', '#7a4a24', '#b08850', '#e2c48a', '#9a9a9a', '#e8e8e8', '#8a1f1f'];
export const CLOTH_COLS = ['#f5f5f5', '#1d1d1f', '#c1121f', '#e4572e', '#f3a712', '#ffd60a', '#2a9d8f', '#3a86ff', '#1d3557', '#6a4c93', '#ff8fab', '#7f5539', '#606c38', '#adb5bd'];
export const HAIR_STYLES = ['short', 'fade', 'afro', 'long', 'bun', 'braids', 'wrap', 'cap', 'bald'];
export const OUTFITS = ['tshirt', 'longsleeve', 'dress', 'robe'];

const BONES = ['root', 'hips', 'spine', 'chest', 'neck', 'head', 'upperArmL', 'foreArmL', 'handL', 'upperArmR', 'foreArmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
const BI = Object.fromEntries(BONES.map((b, i) => [b, i]));
const rp = a => a[Math.floor(Math.random() * a.length)];
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };
const WHITE_UV = [0.012, 0.988];

/* ---------- painted face texture (skin + eyes + brows + lips), with a blink variant ---------- */
function faceCanvas(L, blink) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = L.skin; x.fillRect(0, 0, 256, 128);
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 8, 8);
  const sk = new THREE.Color(L.skin), lum = 0.2126 * sk.r + 0.7152 * sk.g + 0.0722 * sk.b;
  const cx = 128, ey = 55;
  x.fillStyle = `rgba(0,0,0,${0.07 + (1 - lum) * 0.05})`; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * 16, ey + 1, 10, 7, 0, 0, 7); x.fill(); }
  x.beginPath(); x.ellipse(cx, 72, 6, 2.5, 0, 0, 7); x.fill();
  x.fillStyle = L.body === 'f' ? 'rgba(255,110,110,0.16)' : 'rgba(255,120,100,0.07)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * 22, 70, 7, 5, 0, 0, 7); x.fill(); }
  for (const s of [-1, 1]) {
    const ex = cx + s * 16;
    if (blink) { x.strokeStyle = '#2a1a12'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(ex - 7, ey + 1); x.quadraticCurveTo(ex, ey + 3.5, ex + 7, ey + 1); x.stroke(); continue; }
    x.fillStyle = '#fbfbf7'; x.beginPath(); x.ellipse(ex, ey, 7.2, 4.6, 0, 0, 7); x.fill();
    x.fillStyle = L.eyes || '#4a2e1a'; x.beginPath(); x.arc(ex + s * 0.3, ey + 0.3, 3.7, 0, 7); x.fill();
    x.fillStyle = '#0b0b0b'; x.beginPath(); x.arc(ex + s * 0.3, ey + 0.3, 1.8, 0, 7); x.fill();
    x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.arc(ex + 1.3, ey - 1.2, 1.1, 0, 7); x.fill();
    x.strokeStyle = '#1c120c'; x.lineWidth = L.body === 'f' ? 2.4 : 1.6; x.beginPath(); x.ellipse(ex, ey, 7.4, 4.8, 0, Math.PI * 1.05, Math.PI * 1.95); x.stroke();
    if (L.body === 'f') { x.beginPath(); x.moveTo(ex + s * 7, ey - 2); x.lineTo(ex + s * 9.5, ey - 4); x.stroke(); }
  }
  x.strokeStyle = shade(L.hair === '#e8e8e8' ? '#9a9a9a' : L.hair, 0.85); x.lineCap = 'round'; x.lineWidth = L.body === 'f' ? 2.2 : 3.2;
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * 9, ey - 8); x.quadraticCurveTo(cx + s * 16, ey - 12, cx + s * 23, ey - 8.5); x.stroke(); }
  const lip = new THREE.Color(L.skin).lerp(new THREE.Color('#b0414a'), L.body === 'f' ? 0.5 : 0.3).multiplyScalar(0.85);
  x.fillStyle = '#' + lip.getHexString(); x.beginPath(); x.moveTo(cx - 9, 82); x.quadraticCurveTo(cx - 4, 78.5, cx, 80); x.quadraticCurveTo(cx + 4, 78.5, cx + 9, 82); x.quadraticCurveTo(cx, 87.5, cx - 9, 82); x.fill();
  x.strokeStyle = 'rgba(40,10,10,.55)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(cx - 9, 82); x.quadraticCurveTo(cx, 84.5, cx + 9, 82); x.stroke();
  if (L.beard) { x.fillStyle = shade(L.beardCol || L.hair, 1); x.globalAlpha = 0.35; x.beginPath(); x.ellipse(cx, 92, 22, 14, 0, 0, 7); x.fill(); x.globalAlpha = 1; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* ---------- geometry pieces with smooth joint weights ---------- */
// joints: [otherBone, jointY, range, dir]  dir=+1: joint above this piece; dir=-1: joint below
function piece(list, geo, color, bone, x, y, z, sx = 1, sy = 1, sz = 1, joints = [], face = false) {
  if (sx !== 1 || sy !== 1 || sz !== 1) geo.scale(sx, sy, sz);
  geo.translate(x, y, z);
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count, col = new THREE.Color(face ? '#ffffff' : color), pos = g.attributes.position;
  const ca = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    ca[i * 3] = col.r; ca[i * 3 + 1] = col.g; ca[i * 3 + 2] = col.b;
    let w2 = 0, b2 = 0; const vy = pos.getY(i);
    for (const [ob, jy, range, dir] of joints) {
      const s = dir > 0 ? (vy - (jy - range)) / range : ((jy + range) - vy) / range;
      const w = Math.max(0, Math.min(1, s)) * 0.5; if (w > w2) { w2 = w; b2 = BI[ob]; }
    }
    si[i * 4] = BI[bone]; si[i * 4 + 1] = b2; sw[i * 4] = 1 - w2; sw[i * 4 + 1] = w2;
  }
  g.setAttribute('color', new THREE.BufferAttribute(ca, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  if (!face || !g.attributes.uv) { const uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv[i * 2] = WHITE_UV[0]; uv[i * 2 + 1] = WHITE_UV[1]; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
  list.push(g);
}
const S = (r, ws = 14, hs = 10, ts = 0, tl = Math.PI) => new THREE.SphereGeometry(r, ws, hs, 0, Math.PI * 2, ts, tl);
const C = (r, l, cs = 4, rs = 10) => new THREE.CapsuleGeometry(r, l, cs, rs);
const Cy = (rt, rb, h, rs = 12) => new THREE.CylinderGeometry(rt, rb, h, rs);
function lumpy(r, detail, amt, seed) { const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + Math.sin(v.x * 40 + seed) * Math.sin(v.y * 37) * Math.sin(v.z * 43 + seed) * amt; v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }

/** Random look for a pedestrian */
export function randomLook(o = {}) {
  const body = o.body || (Math.random() < 0.5 ? 'f' : 'm');
  const skin = rp(SKIN_TONES), light = SKIN_TONES.indexOf(skin) < 3;
  return Object.assign({
    body, skin, hair: rp(HAIR_COLS.slice(0, light ? 7 : 3)), eyes: light && Math.random() < 0.4 ? rp(['#3e6c8f', '#4f7a3a', '#7a5a2a']) : '#3b2416',
    hairStyle: body === 'f' ? rp(['long', 'bun', 'braids', 'wrap', 'afro', 'long']) : rp(['short', 'fade', 'afro', 'bald', 'cap', 'short']),
    outfit: body === 'f' ? rp(['tshirt', 'longsleeve', 'dress', 'dress']) : rp(['tshirt', 'longsleeve', 'tshirt']),
    top: rp(CLOTH_COLS), bottom: rp(['#1d3557', '#2b2d42', '#3d405b', '#5c4b3a', '#6b705c', '#222', '#7f5539', '#adb5bd']),
    shoes: rp(['#1a1a1a', '#f2f2f2', '#6b3a1e', '#2b2d42', '#c1121f']), beard: body === 'm' && Math.random() < 0.25,
  }, o);
}

/** Build a skinned, rigged human facing +x. */
export function makeHuman(look = {}) {
  const L = Object.assign(randomLook(look.body ? { body: look.body } : {}), look);
  const f = L.body === 'f', sh = f ? 0.178 : 0.205, hipW = f ? 0.098 : 0.092;
  const skin = L.skin, top = L.top, bot = L.bottom, hair = L.hair;
  const long = L.outfit === 'longsleeve' || L.outfit === 'robe';
  const dress = L.outfit === 'dress', robe = L.outfit === 'robe';
  const topC = robe ? L.robeCol || top : top, dressC = L.dressCol || top;
  const P = [];
  // ---- torso
  piece(P, S(0.165, 14, 10), dress ? dressC : robe ? topC : bot, 'hips', 0, 0.96, 0, 0.86, 0.72, f ? 1.18 : 1.06);
  piece(P, C(0.142, 0.12, 4, 14), topC, 'spine', 0, 1.12, 0, 0.78, 1, f ? 1.0 : 1.08, [['hips', 1.02, 0.05, -1], ['chest', 1.24, 0.06, 1]]);
  piece(P, C(0.165, 0.14, 4, 16), topC, 'chest', 0, 1.32, 0, f ? 0.74 : 0.78, 1, f ? 1.06 : 1.2, [['spine', 1.22, 0.06, -1]]);
  if (f && !robe) piece(P, S(0.072, 10, 8), topC, 'chest', 0.078, 1.33, 0, 0.72, 0.85, 1.9);
  for (const [z, b] of [[-1, 'upperArmL'], [1, 'upperArmR']]) piece(P, S(0.07, 12, 8), topC, 'chest', 0, 1.425, z * (sh - 0.012), 1, 1, 1, [[b, 1.43, 0.05, -1]]);
  piece(P, new THREE.TorusGeometry(0.068, 0.018, 6, 16).rotateX(Math.PI / 2), shade(topC, 0.82), 'chest', 0.005, 1.475, 0);
  if (L.outfit === 'longsleeve') for (let i = 0; i < 3; i++) piece(P, S(0.012, 6, 4), '#e8e8e8', 'chest', 0.127, 1.4 - i * 0.07, 0);
  if (!dress && !robe) { piece(P, Cy(0.152, 0.158, 0.045, 18), '#3a2616', 'hips', 0, 1.02, 0, 0.82, 1, f ? 1.08 : 1.06); piece(P, roundedBox(0.02, 0.04, 0.05, 0.008, 1), '#d4af37', 'hips', 0.127, 1.02, 0); }
  if (robe) { piece(P, Cy(0.2, 0.37, 1.0, 18), topC, 'hips', 0, 0.5, 0); piece(P, Cy(0.172, 0.172, 0.06, 18), '#c9a227', 'spine', 0, 1.06, 0, 0.85, 1, 1.15); piece(P, Cy(0.37, 0.375, 0.05, 18), shade(topC, 0.75), 'hips', 0, 0.02, 0); }
  if (dress) { piece(P, Cy(0.17, 0.36, 0.56, 22), dressC, 'hips', 0, 0.68, 0); piece(P, Cy(0.155, 0.16, 0.05, 18), shade(dressC, 0.75), 'spine', 0, 1.03, 0, 0.9, 1, 1.12); }
  // ---- neck & head (head carries the painted face texture)
  piece(P, Cy(0.05, 0.057, 0.13, 10), skin, 'neck', 0, 1.52, 0, 1, 1, 1, [['chest', 1.47, 0.04, -1], ['head', 1.58, 0.04, 1]]);
  piece(P, S(0.112, 28, 20), skin, 'head', 0, 1.665, 0, 1.02, 1.13, 0.94, [], true);
  for (const z of [-1, 1]) piece(P, S(0.028, 8, 6), shade(skin, 0.93), 'head', -0.005, 1.66, z * 0.104, 0.5, 1, 0.6);
  piece(P, S(0.022, 8, 6), shade(skin, 0.97), 'head', 0.112, 1.655, 0, 1, 1.25, 0.8);
  // ---- hair
  // hair cap: full top down to the brow line, plus a back half that reaches the nape (keeps eyes and brows visible)
  const capG = (k = 0.56) => S(0.119, 22, 14, 0, Math.PI * k);
  const backG = (k) => new THREE.SphereGeometry(0.12, 22, 14, -Math.PI / 2, Math.PI, 0, Math.PI * k);
  const cap = (front = 0.33, back = 0.62, col = hair) => { piece(P, capG(front), col, 'head', -0.008, 1.672, 0, 1.05, 1.15, 0.99); piece(P, backG(back), col, 'head', -0.012, 1.672, 0, 1.06, 1.15, 1.0); };
  switch (L.hairStyle) {
    case 'short': cap(0.3, 0.6); piece(P, S(0.05, 10, 8), hair, 'head', 0.055, 1.765, 0.02, 1, 0.55, 1.6); break;
    case 'fade': cap(0.3, 0.55); break;
    case 'afro': piece(P, lumpy(0.162, 2, 0.08, 1), hair, 'head', -0.025, 1.73, 0, 1, 0.92, 1.05); break;
    case 'long': cap(); for (let i = -2; i <= 2; i++) piece(P, C(0.04, 0.26, 3, 8), hair, 'head', -0.075 - Math.abs(i) * 0.008, 1.51, i * 0.045); for (const z of [-1, 1]) piece(P, C(0.035, 0.22, 3, 8), hair, 'head', -0.01, 1.53, z * 0.105); break;
    case 'bun': cap(); piece(P, lumpy(0.06, 1, 0.1, 2), hair, 'head', -0.1, 1.775, 0); break;
    case 'braids': cap(0.34, 0.66); for (const z of [-1, 1]) for (let k = 0; k < 7; k++) piece(P, S(0.028, 8, 6), hair, 'head', -0.06 - k * 0.006, 1.6 - k * 0.05, z * 0.085); break;
    case 'wrap': { const w = L.wrapCol || top; piece(P, lumpy(0.14, 2, 0.05, 3), w, 'head', -0.015, 1.76, 0, 1.08, 0.82, 1.18); piece(P, S(0.08, 12, 8), w, 'head', -0.06, 1.87, 0, 1.3, 0.7, 1.8); piece(P, new THREE.ConeGeometry(0.11, 0.16, 12), shade(w, 0.85), 'head', -0.09, 1.9, 0); break; }
    case 'cap': { const c = L.capCol || top; piece(P, capG(0.36), c, 'head', -0.01, 1.685, 0, 1.08, 1.12, 1.03); piece(P, backG(0.55), hair, 'head', -0.012, 1.672, 0, 1.06, 1.15, 1.0); piece(P, roundedBox(0.12, 0.015, 0.17, 0.006, 1), c, 'head', 0.1, 1.715, 0); piece(P, S(0.012, 6, 4), shade(c, 0.7), 'head', -0.01, 1.82, 0); break; }
    case 'headcloth': { const c = L.clothCol || '#e9e1cf'; piece(P, S(0.13, 16, 12, 0, Math.PI * 0.6), c, 'head', -0.01, 1.68, 0, 1.05, 1.15, 1.05); piece(P, C(0.11, 0.18, 4, 12), c, 'head', -0.06, 1.52, 0, 0.5, 1, 1.25); piece(P, Cy(0.125, 0.125, 0.025, 16), '#6b4a2a', 'head', -0.01, 1.745, 0, 1.05, 1, 1.0); break; }
  }
  if (L.beard) { piece(P, lumpy(0.07, 1, 0.06, 4), L.beardCol || hair, 'head', 0.068, 1.56, 0, 0.5, 0.55, 1.05); piece(P, roundedBox(0.012, 0.012, 0.06, 0.005, 1), L.beardCol || hair, 'head', 0.108, 1.628, 0); }
  // ---- arms (smooth shoulder / elbow / wrist)
  for (const [s, z] of [['L', -1], ['R', 1]]) {
    const ua = 'upperArm' + s, fa = 'foreArm' + s, hd = 'hand' + s, ax = z * (sh + 0.012);
    piece(P, C(0.052, 0.2, 4, 10), topC, ua, 0, 1.3, ax, 1, 1, 1, [['chest', 1.43, 0.06, 1], [fa, 1.15, 0.05, -1]]);
    if (!long) piece(P, Cy(0.058, 0.06, 0.05, 12), shade(topC, 0.88), ua, 0, 1.25, ax);
    piece(P, S(0.046, 10, 8), long ? topC : skin, fa, 0, 1.15, ax, 1, 1, 1, [[ua, 1.15, 0.05, 1]]);
    piece(P, C(0.043, 0.2, 4, 10), long ? topC : skin, fa, 0, 1.03, ax + z * 0.004, 1, 1, 1, [[ua, 1.15, 0.05, 1], [hd, 0.9, 0.04, -1]]);
    if (long) piece(P, Cy(0.046, 0.046, 0.03, 10), shade(topC, 0.85), fa, 0, 0.92, ax + z * 0.006);
    piece(P, S(0.046, 10, 8), skin, hd, 0.005, 0.86, ax + z * 0.008, 0.72, 1.3, 0.6);
    piece(P, S(0.017, 6, 5), skin, hd, 0.04, 0.88, ax - z * 0.012, 1, 1.4, 1);
  }
  // ---- legs (smooth hip / knee / ankle)
  for (const [s, z] of [['L', -1], ['R', 1]]) {
    const th = 'thigh' + s, sn = 'shin' + s, ft = 'foot' + s, lz = z * hipW, legCol = dress ? skin : bot;
    piece(P, C(0.078, 0.3, 4, 12), dress ? skin : bot, th, 0, 0.72, lz, 1, 1, 1, [['hips', 0.93, 0.06, 1], [sn, 0.5, 0.06, -1]]);
    piece(P, S(0.066, 10, 8), legCol, sn, 0, 0.5, lz, 1, 1, 1, [[th, 0.5, 0.06, 1]]);
    piece(P, C(0.06, 0.3, 4, 10), legCol, sn, 0, 0.3, lz, 1, 1, 1, [[th, 0.5, 0.06, 1], [ft, 0.1, 0.05, -1]]);
    if (!dress && !robe) piece(P, Cy(0.066, 0.068, 0.04, 12), shade(bot, 0.8), sn, 0, 0.13, lz);
    piece(P, roundedBox(0.25, 0.075, 0.105, 0.032, 2), L.shoes, ft, 0.05, 0.065, lz);
    piece(P, roundedBox(0.265, 0.03, 0.112, 0.012, 1), L.shoes === '#f2f2f2' ? '#d8d8d8' : '#f0ede6', ft, 0.05, 0.018, lz);
  }
  if (L.staff) piece(P, Cy(0.03, 0.03, 2.0, 6), '#7a5230', 'handR', 0.02, 1.2, sh + 0.07);
  if (L.basket) piece(P, Cy(0.16, 0.12, 0.16, 12), '#b5823c', 'handL', 0.12, 0.8, -(sh + 0.12));
  const geo = mergeGeometries(P, false);
  geo.computeBoundingSphere(); geo.boundingSphere.radius = 1.4;
  // ---- skeleton
  const W = {
    root: [0, 0, 0], hips: [0, 0.95, 0], spine: [0, 1.07, 0], chest: [0, 1.3, 0], neck: [0, 1.5, 0], head: [0, 1.58, 0],
    upperArmL: [0, 1.43, -sh], foreArmL: [0, 1.15, -sh], handL: [0, 0.9, -sh], upperArmR: [0, 1.43, sh], foreArmR: [0, 1.15, sh], handR: [0, 0.9, sh],
    thighL: [0, 0.93, -hipW], shinL: [0, 0.5, -hipW], footL: [0, 0.08, -hipW], thighR: [0, 0.93, hipW], shinR: [0, 0.5, hipW], footR: [0, 0.08, hipW],
  };
  const PARENT = { hips: 'root', spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', upperArmL: 'chest', foreArmL: 'upperArmL', handL: 'foreArmL', upperArmR: 'chest', foreArmR: 'upperArmR', handR: 'foreArmR', thighL: 'hips', shinL: 'thighL', footL: 'shinL', thighR: 'hips', shinR: 'thighR', footR: 'shinR' };
  const bones = {}, list = [];
  for (const n of BONES) { const b = new THREE.Bone(); b.name = n; bones[n] = b; list.push(b); }
  for (const n of BONES) { const p = PARENT[n], w = W[n]; if (p) { const pw = W[p]; bones[n].position.set(w[0] - pw[0], w[1] - pw[1], w[2] - pw[2]); bones[p].add(bones[n]); } }
  const faceOpen = faceCanvas(L, false), faceShut = faceCanvas(L, true);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, map: faceOpen, roughness: 0.68, metalness: 0 });
  const mesh = new THREE.SkinnedMesh(geo, material);
  mesh.add(bones.root); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(list));
  mesh.castShadow = true; mesh.receiveShadow = false;
  const g = new THREE.Group(), body = new THREE.Group(); body.add(mesh); g.add(body);
  if (L.kid) g.scale.setScalar(0.66);
  g.userData = { mesh, bones, body, look: L, ph: Math.random() * 6, t: Math.random() * 10, w: 0, hipY: 0.95, seed: Math.random() * 6, wave: false, talk: false, sit: false, faceOpen, faceShut, blinkT: 1 + Math.random() * 4 };
  return g;
}

/** Procedural animation: idle / walk / run, plus wave, talk, cheer, pray, sit and blinking. */
export function animateHuman(g, speed, dt) {
  const u = g.userData, B = u.bones; if (!B) return;
  u.t += dt;
  u.blinkT -= dt;
  if (u.blinkT <= 0) { const m = u.mesh.material; if (m.map === u.faceOpen) { m.map = u.faceShut; u.blinkT = 0.12; } else { m.map = u.faceOpen; u.blinkT = 2 + Math.random() * 4; } }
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
  if (u.cheer) { B.upperArmL.rotation.set(2.5, 0, 0.2); B.upperArmR.rotation.set(-2.5, 0, 0.2); B.foreArmL.rotation.z = 0.3 + Math.sin(t * 10) * 0.2; B.foreArmR.rotation.z = 0.3 + Math.cos(t * 10) * 0.2; }
  if (u.pray) { B.upperArmL.rotation.set(-0.35, 0, 0.55); B.upperArmR.rotation.set(0.35, 0, 0.55); B.foreArmL.rotation.set(-0.6, 0, 1.6); B.foreArmR.rotation.set(0.6, 0, 1.6); B.neck.rotation.z = -0.35; }
  if (u.carry) { B.upperArmL.rotation.set(0.9, 0, -0.35); B.upperArmR.rotation.set(-0.9, 0, -0.35); B.foreArmL.rotation.z = 1.9; B.foreArmR.rotation.z = 1.9; }
}
export function lieDown(g, on) {
  const b = g.userData.body; b.rotation.z = on ? -Math.PI / 2 : 0; b.position.x = on ? -0.95 : 0; b.position.y = on ? 0.18 : 0;
}
export function disposeHuman(g) { const u = g.userData; u.mesh.geometry.dispose(); u.faceOpen.dispose(); u.faceShut.dispose(); u.mesh.material.dispose(); }
