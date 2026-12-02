// Kingdom Streets — models, sprites and markers (v2: rounded characters with faces, shaped cars)
import * as THREE from 'three';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';

const matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...opts }));
  return matCache.get(key);
}
export const QUALITY = { physical: true };

/* rounded box: box with spherified corners */
const rbCache = new Map();
export function roundedBox(w, h, d, r = 0.05, s = 3) {
  const key = [w, h, d, r, s].join(',');
  if (rbCache.has(key)) return rbCache.get(key).clone();
  const g = new THREE.BoxGeometry(w, h, d, s, s, s);
  const p = g.attributes.position, v = new THREE.Vector3(), inner = new THREE.Vector3(w / 2 - r, h / 2 - r, d / 2 - r);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const c = new THREE.Vector3(THREE.MathUtils.clamp(v.x, -inner.x, inner.x), THREE.MathUtils.clamp(v.y, -inner.y, inner.y), THREE.MathUtils.clamp(v.z, -inner.z, inner.z));
    const dir = v.clone().sub(c); if (dir.lengthSq() > 0) dir.normalize().multiplyScalar(r);
    p.setXYZ(i, c.x + dir.x, c.y + dir.y, c.z + dir.z);
  }
  g.computeVertexNormals(); rbCache.set(key, g); return g.clone();
}
const tint = (geo, hex) => {
  const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
};
const part = (g, hex, x = 0, y = 0, z = 0) => { g.translate(x, y, z); return tint(g, hex); };
const merge = parts => mergeGeometries(parts.map(g => g.index ? g.toNonIndexed() : g), false);

export const SKINS = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac', '#5c3a1e', '#a86b3c', '#7a4a2a'];
export const SHIRTS = ['#e4572e', '#29335c', '#f3a712', '#669bbc', '#a8c686', '#c1121f', '#6a4c93', '#f5f5f5', '#2a9d8f', '#e76f51', '#3d5a80', '#ee9b00', '#ff8fab', '#5e548e', '#e9c46a'];
export const PANTS = ['#2b2d42', '#3d405b', '#5c4b3a', '#1d3557', '#6b705c', '#222', '#4a4e69', '#7f5539'];
export const HAIRS = ['#1b1b1b', '#2b1a10', '#3b2416', '#6b4423', '#b08850', '#8a8a8a', '#d9d9d9', '#a0522d'];
export const SHOES = ['#1a1a1a', '#f2f2f2', '#6b3a1e', '#2b2d42', '#c1121f'];
const rp = a => a[Math.floor(Math.random() * a.length)];
const personMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });

/** Rounded person facing +x. Options: skin, shirt, pants, hair, shoes, style('m'|'f'), hairStyle, robe, headcloth, beard, staff, kid */
export function makePerson(o = {}) {
  const style = o.style || (Math.random() < 0.5 ? 'f' : 'm');
  const skin = o.skin || rp(SKINS), shirt = o.shirt || rp(SHIRTS), pants = o.pants || rp(PANTS), hair = o.hair || rp(HAIRS), shoes = o.shoes || rp(SHOES);
  const hs = o.hairStyle || (style === 'f' ? rp(['long', 'bun', 'long', 'afro', 'pony']) : rp(['short', 'short', 'bald', 'afro', 'cap']));
  const dress = o.dress !== undefined ? o.dress : (style === 'f' && !o.robe && Math.random() < 0.5 ? rp(SHIRTS) : null);
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  // legs (pivot at hip)
  const legGeo = () => merge([part(roundedBox(0.19, 0.78, 0.2, 0.08), pants, 0, -0.39, 0), part(roundedBox(0.3, 0.12, 0.21, 0.05), shoes, 0.05, -0.8, 0)]);
  const legL = new THREE.Mesh(legGeo(), personMat), legR = new THREE.Mesh(legGeo(), personMat);
  const lp = new THREE.Group(), rpv = new THREE.Group(); lp.position.set(0, 0.86, -0.12); rpv.position.set(0, 0.86, 0.12); lp.add(legL); rpv.add(legR);
  // arms (pivot at shoulder)
  const sleeve = o.robe ? o.robe : shirt;
  const armGeo = () => merge([part(roundedBox(0.15, 0.32, 0.16, 0.06), sleeve, 0, -0.13, 0), part(roundedBox(0.12, 0.3, 0.13, 0.05), o.robe ? o.robe : skin, 0, -0.4, 0), part(roundedBox(0.12, 0.12, 0.13, 0.05), skin, 0.01, -0.6, 0)]);
  const armL = new THREE.Mesh(armGeo(), personMat), armR = new THREE.Mesh(armGeo(), personMat);
  const al = new THREE.Group(), ar = new THREE.Group(); al.position.set(0, 1.42, -0.31); ar.position.set(0, 1.42, 0.31); al.add(armL); ar.add(armR);
  // torso + head (one mesh)
  const P = [];
  P.push(part(roundedBox(0.3, 0.24, 0.44, 0.1), pants, 0, 0.92, 0));
  P.push(part(roundedBox(0.3, 0.6, 0.5, 0.12), shirt, 0, 1.2, 0));
  if (dress) P.push(part(new THREE.CylinderGeometry(0.24, 0.36, 0.55, 12), dress, 0, 0.78, 0));
  if (o.robe) { P.push(part(new THREE.CylinderGeometry(0.27, 0.4, 1.12, 12), o.robe, 0, 0.62, 0)); P.push(part(roundedBox(0.31, 0.6, 0.51, 0.12), o.robe, 0, 1.2, 0)); P.push(part(new THREE.BoxGeometry(0.33, 0.06, 0.52), '#c9a227', 0, 1.0, 0)); }
  P.push(part(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 8), skin, 0, 1.53, 0));
  P.push(part(roundedBox(0.33, 0.37, 0.32, 0.12), skin, 0, 1.73, 0));
  // face
  for (const z of [-0.075, 0.075]) {
    P.push(part(new THREE.BoxGeometry(0.02, 0.065, 0.065), '#ffffff', 0.162, 1.75, z));
    P.push(part(new THREE.BoxGeometry(0.02, 0.045, 0.04), '#1c1c1c', 0.172, 1.745, z));
    P.push(part(new THREE.BoxGeometry(0.02, 0.022, 0.08), hair === '#d9d9d9' ? '#999' : hair, 0.165, 1.8, z));
  }
  P.push(part(roundedBox(0.06, 0.07, 0.05, 0.02), skin, 0.175, 1.69, 0));
  P.push(part(new THREE.BoxGeometry(0.02, 0.025, 0.1), '#7a2a2a', 0.164, 1.62, 0));
  for (const z of [-0.165, 0.165]) P.push(part(roundedBox(0.06, 0.09, 0.03, 0.012), skin, 0, 1.72, z));
  // hair
  const H = (geo, x, y, z) => P.push(part(geo, hair, x, y, z));
  if (o.headcloth) { P.push(part(roundedBox(0.37, 0.16, 0.36, 0.06), o.headcloth, -0.01, 1.92, 0)); P.push(part(new THREE.BoxGeometry(0.28, 0.4, 0.37), o.headcloth, -0.07, 1.73, 0)); P.push(part(new THREE.BoxGeometry(0.36, 0.04, 0.38), '#7a5a2a', 0, 1.88, 0)); }
  else if (hs === 'short') { H(roundedBox(0.35, 0.1, 0.34, 0.04), -0.01, 1.91, 0); H(new THREE.BoxGeometry(0.1, 0.24, 0.34), -0.13, 1.8, 0); }
  else if (hs === 'afro') H(new THREE.IcosahedronGeometry(0.26, 1), -0.04, 1.9, 0);
  else if (hs === 'long') { H(roundedBox(0.36, 0.12, 0.35, 0.05), -0.01, 1.91, 0); H(roundedBox(0.14, 0.5, 0.36, 0.05), -0.13, 1.66, 0); }
  else if (hs === 'bun') { H(roundedBox(0.35, 0.1, 0.34, 0.04), -0.01, 1.91, 0); H(new THREE.SphereGeometry(0.1, 10, 8), -0.14, 1.98, 0); H(new THREE.BoxGeometry(0.1, 0.22, 0.34), -0.13, 1.8, 0); }
  else if (hs === 'pony') { H(roundedBox(0.35, 0.1, 0.34, 0.04), -0.01, 1.91, 0); H(roundedBox(0.1, 0.36, 0.1, 0.04), -0.2, 1.72, 0); }
  else if (hs === 'cap') { P.push(part(roundedBox(0.36, 0.12, 0.35, 0.05), o.capCol || rp(SHIRTS), -0.01, 1.92, 0)); P.push(part(new THREE.BoxGeometry(0.16, 0.03, 0.3), o.capCol || '#222', 0.2, 1.88, 0)); }
  if (o.beard) P.push(part(roundedBox(0.08, 0.17, 0.3, 0.04), o.beard, 0.14, 1.6, 0));
  if (o.staff) P.push(part(new THREE.CylinderGeometry(0.035, 0.035, 2.0, 6), '#7a5230', 0.16, 1.0, 0.5));
  const torso = new THREE.Mesh(merge(P), personMat);
  for (const m of [torso, legL, legR, armL, armR]) { m.castShadow = true; }
  body.add(lp, rpv, al, ar, torso);
  if (o.kid) g.scale.setScalar(0.68);
  g.userData = { legL: lp, legR: rpv, armL: al, armR: ar, body, torso, phase: Math.random() * 6 };
  return g;
}
export function animatePerson(g, speed, dt) {
  const u = g.userData; const amp = Math.min(1, speed / 3.2);
  u.phase += dt * (2.2 + speed * 2.1);
  const s = Math.sin(u.phase) * 0.7 * amp;
  u.legL.rotation.z = s; u.legR.rotation.z = -s; u.armL.rotation.z = -s * 0.85; u.armR.rotation.z = s * 0.85;
  u.body.position.y = Math.abs(Math.cos(u.phase)) * 0.06 * amp + (amp < 0.05 ? Math.sin(u.phase * 0.5) * 0.008 : 0);
  u.torso.rotation.x = Math.sin(u.phase) * 0.04 * amp;
}
export function poseLying(g, on) { const b = g.userData.body; b.rotation.z = on ? -Math.PI / 2 : 0; b.position.x = on ? -0.95 : 0; b.position.y = on ? 0.2 : 0; }

/* ---------- cars ---------- */
const glassMat = new THREE.MeshPhysicalMaterial({ color: '#0e1620', roughness: 0.05, metalness: 0.2, clearcoat: 1, transparent: true, opacity: 0.88 });
const tyreMat = new THREE.MeshStandardMaterial({ color: '#151515', roughness: 0.9 });
const rimMat = new THREE.MeshStandardMaterial({ color: '#c9ccd1', metalness: 0.9, roughness: 0.25 });
const trimMat = new THREE.MeshStandardMaterial({ color: '#1b1c1e', roughness: 0.6 });
const chromeMat = new THREE.MeshStandardMaterial({ color: '#e6e8eb', metalness: 1, roughness: 0.15 });
const plateMat = new THREE.MeshStandardMaterial({ color: '#f4f4f4', roughness: 0.5 });
function profile(pts, depth, bevel = 0.12) {
  const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 4 });
  g.translate(0, 0, -(depth - bevel * 2) / 2); g.computeVertexNormals(); return g;
}
const CAR_SPECS = {
  //        length width  body profile (x,y) along length                              cabin bottom/top x-ranges            cabinTop
  sedan: { L: 4.5, W: 1.9, body: [[-2.25, .35], [2.25, .35], [2.25, .72], [1.15, .98], [-1.6, .98], [-2.25, .9]], cab: [-1.45, 0.95, -0.95, 0.45], top: 1.5 },
  hatch: { L: 3.9, W: 1.8, body: [[-1.95, .35], [1.95, .35], [1.95, .74], [1.0, .98], [-1.95, .98]], cab: [-1.88, 0.85, -1.72, 0.3], top: 1.55 },
  van: { L: 4.9, W: 2.0, body: [[-2.45, .35], [2.45, .35], [2.45, .85], [1.7, 1.05], [-2.45, 1.05]], cab: [-2.4, 1.55, -2.4, 1.1], top: 2.15 },
  pickup: { L: 5.0, W: 2.0, body: [[-2.5, .38], [2.5, .38], [2.5, .8], [1.35, 1.05], [-2.5, 1.05]], cab: [-0.55, 1.25, -0.4, 0.85], top: 1.75 },
  taxi: null, ambulance: null,
};
CAR_SPECS.taxi = CAR_SPECS.sedan; CAR_SPECS.ambulance = CAR_SPECS.van;
const carGeoCache = new Map();
function carGeos(type) {
  if (carGeoCache.has(type)) return carGeoCache.get(type);
  const s = CAR_SPECS[type];
  const body = profile(s.body, s.W, 0.14);
  const by = s.body.reduce((m, p) => Math.max(m, p[1]), 0);
  const [b0, b1, t0, t1] = s.cab;
  const cab = profile([[b0, by - 0.02], [b1, by - 0.02], [t1, s.top - 0.06], [t0, s.top - 0.06]], s.W * 0.86, 0.06);
  const roof = profile([[t0 - 0.04, s.top - 0.08], [t1 + 0.04, s.top - 0.08], [t1 - 0.02, s.top], [t0, s.top]], s.W * 0.88, 0.05);
  const r = { body, cab, roof, by };
  carGeoCache.set(type, r); return r;
}
/** Shaped, clear-coated car facing +x. */
export function makeCar(color, type = 'sedan') {
  const s = CAR_SPECS[type] || CAR_SPECS.sedan, geos = carGeos(type);
  const g = new THREE.Group();
  const paint = QUALITY.physical ? new THREE.MeshPhysicalMaterial({ color, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 }) : new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.35 });
  const add = (geo, m, x = 0, y = 0, z = 0, shadow = true) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = shadow; g.add(me); return me; };
  add(geos.body, paint);
  add(geos.cab, glassMat);
  add(geos.roof, paint);
  const L = s.L, W = s.W, by = geos.by;
  // bumpers, grille, plates, mirrors, trims
  add(roundedBox(0.22, 0.26, W * 0.96, 0.08), trimMat, L / 2 + 0.02, 0.45, 0);
  add(roundedBox(0.22, 0.26, W * 0.96, 0.08), trimMat, -L / 2 - 0.02, 0.45, 0);
  add(new THREE.BoxGeometry(0.04, 0.16, W * 0.45), trimMat, L / 2 + 0.01, 0.66, 0, false);
  add(new THREE.BoxGeometry(0.03, 0.12, 0.42), plateMat, L / 2 + 0.14, 0.45, 0, false);
  add(new THREE.BoxGeometry(0.03, 0.12, 0.42), plateMat, -L / 2 - 0.14, 0.48, 0, false);
  for (const z of [-1, 1]) {
    add(roundedBox(0.16, 0.1, 0.14, 0.04), paint, s.cab[1] - 0.05, by + 0.1, z * (W / 2 + 0.05), false);
    add(new THREE.BoxGeometry(L * 0.7, 0.04, 0.02), chromeMat, 0.05, by - 0.12, z * (W / 2 - 0.01), false);
  }
  if (type === 'pickup') { add(new THREE.BoxGeometry(2.1, 0.05, W * 0.84), trimMat, -1.35, by + 0.01, 0, false); }
  if (type === 'taxi') { const sign = new THREE.MeshStandardMaterial({ color: '#fff7c2', emissive: '#ffcc33', emissiveIntensity: 0.6 }); add(roundedBox(0.45, 0.22, 0.9, 0.06), sign, (s.cab[2] + s.cab[3]) / 2, s.top + 0.12, 0); add(new THREE.BoxGeometry(L * 0.92, 0.12, 0.02), trimMat, 0, 0.72, W / 2 + 0.005, false); add(new THREE.BoxGeometry(L * 0.92, 0.12, 0.02), trimMat, 0, 0.72, -W / 2 - 0.005, false); }
  let bar = null;
  if (type === 'ambulance') {
    const red = mat('#d62828'); for (const z of [-1, 1]) add(new THREE.BoxGeometry(L * 0.95, 0.22, 0.02), red, 0, 0.8, z * (W / 2 + 0.005), false);
    bar = new THREE.MeshStandardMaterial({ color: '#ff4040', emissive: '#ff2020', emissiveIntensity: 1.2 });
    add(roundedBox(0.35, 0.16, 1.2, 0.05), bar, 1.2, s.top + 0.08, 0);
  }
  const head = new THREE.MeshStandardMaterial({ color: '#fffbe8', emissive: '#fff2b0', emissiveIntensity: 0.3, roughness: 0.2 });
  const tail = new THREE.MeshStandardMaterial({ color: '#8a0f12', emissive: '#ff1a1a', emissiveIntensity: 0.3, roughness: 0.3 });
  const hy = s.body[2][1] - 0.12;
  for (const z of [-1, 1]) {
    add(roundedBox(0.1, 0.16, 0.42, 0.05), head, L / 2 - 0.02, hy, z * (W / 2 - 0.32), false);
    add(roundedBox(0.1, 0.16, 0.36, 0.05), tail, -L / 2 + 0.02, Math.min(by - 0.15, 0.86), z * (W / 2 - 0.28), false);
  }
  // wheels
  const tyre = new THREE.CylinderGeometry(0.38, 0.38, 0.3, 18), rim = new THREE.CylinderGeometry(0.24, 0.24, 0.32, 10), spoke = new THREE.BoxGeometry(0.42, 0.05, 0.33);
  const wheels = [], wx = L / 2 - (type === 'van' ? 0.9 : 0.82);
  for (const [x, z, front] of [[wx, -W / 2 + 0.12, 1], [wx, W / 2 - 0.12, 1], [-wx + 0.05, -W / 2 + 0.12, 0], [-wx + 0.05, W / 2 - 0.12, 0]]) {
    const piv = new THREE.Group(); piv.position.set(x, 0.38, z);
    const w = new THREE.Group(); w.rotation.x = Math.PI / 2; piv.add(w);
    const t = new THREE.Mesh(tyre, tyreMat); t.castShadow = true; w.add(t);
    w.add(new THREE.Mesh(rim, rimMat));
    for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(spoke, rimMat); sp.rotation.y = k * Math.PI / 3; w.add(sp); }
    piv.userData = { front, wheel: w }; wheels.push(piv); g.add(piv);
  }
  g.userData = { wheels, head, tail, len: L, paint, bar };
  return g;
}

export function makeSheep() {
  const g = new THREE.Group();
  const wool = mat('#f4f1ea', { roughness: 1 }), dark = mat('#2b2b2b');
  const b = new THREE.Group(); b.position.y = 0.75; g.add(b);
  for (const [x, y, z, r] of [[0, 0, 0, 0.5], [0.3, 0.05, 0.15, 0.36], [-0.3, 0.05, -0.12, 0.38], [0.15, 0.18, -0.15, 0.34], [-0.25, 0.15, 0.18, 0.34]]) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), wool); m.position.set(x, y, z); m.castShadow = true; b.add(m); }
  const h = new THREE.Mesh(roundedBox(0.36, 0.3, 0.28, 0.1), dark); h.position.set(0.68, 0.92, 0); g.add(h);
  for (const z of [-0.16, 0.16]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.16), dark); e.position.set(0.6, 1.02, z * 1.4); g.add(e); }
  for (const [x, z] of [[0.35, 0.22], [0.35, -0.22], [-0.35, 0.22], [-0.35, -0.22]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.1), dark); l.position.set(x, 0.22, z); g.add(l); }
  g.userData = { body: b, phase: Math.random() * 6 };
  return g;
}
export function makePig() {
  const g = new THREE.Group();
  const pink = mat('#f2a7b5'), snout = mat('#e38a9c');
  const b = new THREE.Mesh(roundedBox(1.15, 0.62, 0.68, 0.24), pink); b.position.y = 0.55; b.castShadow = true; g.add(b);
  const h = new THREE.Mesh(roundedBox(0.4, 0.42, 0.48, 0.14), pink); h.position.set(0.7, 0.64, 0); g.add(h);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 10), snout); s.rotation.z = Math.PI / 2; s.position.set(0.93, 0.6, 0); g.add(s);
  for (const [x, z] of [[0.35, 0.2], [0.35, -0.2], [-0.35, 0.2], [-0.35, -0.2]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.12), pink); l.position.set(x, 0.15, z); g.add(l); }
  g.userData = { body: b, phase: Math.random() * 6 };
  return g;
}

/* ---------- sprites ---------- */
const texCache = new Map();
export function textTexture(text, { font = '800 44px Nunito, sans-serif', fg = '#fff', bg = 'rgba(14,20,12,0.78)', pad = 22, border = null } = {}) {
  const key = text + font + fg + bg + border;
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'), x = c.getContext('2d');
  x.font = font; const w = Math.ceil(x.measureText(text).width) + pad * 2, h = 72;
  c.width = w; c.height = h; x.font = font;
  x.fillStyle = bg; const r = h / 2; x.beginPath(); if (x.roundRect) x.roundRect(2, 2, w - 4, h - 4, r - 2); else x.rect(2, 2, w - 4, h - 4); x.fill();
  if (border) { x.strokeStyle = border; x.lineWidth = 4; x.stroke(); }
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.userData = { aspect: w / h };
  texCache.set(key, t); return t;
}
export function makeLabel(text, height = 0.5, opts) {
  const t = textTexture(text, opts);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true }));
  s.scale.set(height * t.userData.aspect, height, 1); s.renderOrder = 5;
  return s;
}
export function bubbleTexture(emoji, ring = '#ffffff') {
  const key = 'bub' + emoji + ring;
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 8;
  x.fillStyle = ring; x.beginPath(); x.arc(64, 58, 48, 0, 7); x.fill();
  x.beginPath(); x.moveTo(48, 98); x.lineTo(64, 124); x.lineTo(80, 98); x.fill();
  x.shadowBlur = 0;
  x.font = '58px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(emoji, 64, 62);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; texCache.set(key, t); return t;
}
export function makeBubble(emoji, ring) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTexture(emoji, ring), depthWrite: false, transparent: true }));
  s.scale.set(0.9, 0.9, 1); s.renderOrder = 6; return s;
}
export function setBubble(s, emoji, ring) { s.material.map = bubbleTexture(emoji, ring); s.material.needsUpdate = true; }

/* ---------- markers ---------- */
let beamTex = null;
function beamTexture() {
  if (beamTex) return beamTex;
  const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0.95)');
  x.fillStyle = gr; x.fillRect(0, 0, 4, 128); beamTex = new THREE.CanvasTexture(c); return beamTex;
}
export function makeBeam(color, radius = 1.6, height = 30) {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color, map: beamTexture(), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 28, 1, true), m); cyl.position.y = height / 2; g.add(cyl);
  const ring = new THREE.Mesh(new THREE.RingGeometry(radius * 0.8, radius * 1.05, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.25; g.add(ring);
  g.userData = { ring, cyl };
  return g;
}
export function makeArrow() {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: '#ffd46b', emissive: '#ffb020', emissiveIntensity: 0.8, roughness: 0.4 });
  const c = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.8, 4), m); c.rotation.z = -Math.PI / 2; c.position.x = 0.35; g.add(c);
  const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.18), m); s.position.x = -0.2; g.add(s);
  return g;
}
export function makeScroll() {
  const g = new THREE.Group();
  const paper = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.9, 12), new THREE.MeshStandardMaterial({ color: '#f3e3b5', emissive: '#a07a20', emissiveIntensity: 0.35 }));
  paper.rotation.z = Math.PI / 2; g.add(paper);
  const goldM = new THREE.MeshStandardMaterial({ color: '#d4a017', metalness: 0.8, roughness: 0.3, emissive: '#7a5500', emissiveIntensity: 0.5 });
  for (const x of [-0.5, 0.5]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 8), goldM); e.position.x = x; e.rotation.z = Math.PI / 2; g.add(e); }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#ffd46b', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.set(2.6, 2.6, 1); g.add(glow);
  return g;
}
let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64); glowTex = new THREE.CanvasTexture(c); return glowTex;
}
