// Kingdom Streets — mission sites: Noah's Ark, the Jerusalem wall, the brickyard and Cana market
import * as THREE from 'three';
import { T } from './config.js';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';

function canvasTex(w, h, draw, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 4; return t;
}
const rnd = (a, b) => a + Math.random() * (b - a);
function planks(base = [118, 78, 42]) {
  return canvasTex(256, 256, (g, w, h) => {
    const n = 8, ph = h / n;
    for (let i = 0; i < n; i++) {
      const k = rnd(0.82, 1.12); g.fillStyle = `rgb(${base[0] * k | 0},${base[1] * k | 0},${base[2] * k | 0})`; g.fillRect(0, i * ph, w, ph);
      for (let s = 0; s < 40; s++) { g.strokeStyle = `rgba(40,22,8,${rnd(0.05, 0.16)})`; g.lineWidth = 1; g.beginPath(); const y = i * ph + rnd(2, ph - 2); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + rnd(-2, 2), w * 0.6, y + rnd(-2, 2), w, y + rnd(-2, 2)); g.stroke(); }
      g.fillStyle = 'rgba(20,10,4,.55)'; g.fillRect(0, i * ph, w, 2);
      const jx = rnd(0, w); g.fillRect(jx, i * ph, 2, ph); g.fillStyle = 'rgba(30,30,30,.6)'; for (const x of [jx - 8, jx + 10]) { g.beginPath(); g.arc(x, i * ph + ph / 2, 1.6, 0, 7); g.fill(); }
    }
  });
}
function stones() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8a7a62'; g.fillRect(0, 0, w, h);
    const rows = 6, rh = h / rows;
    for (let r = 0; r < rows; r++) { let x = r % 2 ? -rnd(20, 40) : 0; while (x < w) { const bw = rnd(36, 70), k = rnd(0.85, 1.15); g.fillStyle = `rgb(${200 * k | 0},${178 * k | 0},${138 * k | 0})`; g.fillRect(x + 2, r * rh + 2, bw - 4, rh - 4); for (let s = 0; s < 18; s++) { g.fillStyle = `rgba(90,70,40,${rnd(0.05, 0.18)})`; g.fillRect(x + rnd(2, bw - 4), r * rh + rnd(2, rh - 4), rnd(1, 4), rnd(1, 3)); } x += bw; } }
  });
}
function bricks() {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#d6c7b0'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) { const k = rnd(0.85, 1.12); g.fillStyle = `rgb(${172 * k | 0},${82 * k | 0},${52 * k | 0})`; g.fillRect(c * 36 + (r % 2) * 18 + 1, r * 16 + 1, 34, 14); }
  });
}

// bake a static group into one mesh per material (far fewer draw calls)
export function mergeStatic(g) {
  (g.parent || g).updateMatrixWorld(true); const inv = g.parent ? g.parent.matrixWorld.clone().invert() : new THREE.Matrix4(), byMat = new Map(), kill = [], tmp = new THREE.Matrix4();
  g.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.userData.keep) return; const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k); if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2)); geo.applyMatrix4(tmp.multiplyMatrices(inv, o.matrixWorld)); if (!byMat.has(o.material)) byMat.set(o.material, []); byMat.get(o.material).push(geo); kill.push(o); });
  for (const o of kill) o.parent.remove(o);
  const out = new THREE.Group();
  for (const [m, geos] of byMat) { const merged = mergeGeometries(geos); if (!merged) continue; const me = new THREE.Mesh(merged, m); me.castShadow = me.receiveShadow = true; out.add(me); }
  g.parent.add(out); return out;
}
const M = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85 }, o));
function shadowAll(g) { g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; }

/* ---------- Noah's Ark ---------- */
export function buildArk(scene, site) {
  const g = new THREE.Group(); g.position.set(site.x, 0.18, site.z);
  const wood = M({ map: planks(), roughness: 0.8 }), dark = M({ map: planks([84, 54, 30]), roughness: 0.85 }), pitch = M({ color: '#2a1d12', roughness: 0.6 });
  // hull: extruded side profile (length along x, beam along z)
  const L = 22, H = 5.2, B = 13;
  const sh = new THREE.Shape(); sh.moveTo(-L / 2 - 1.6, H); sh.quadraticCurveTo(-L / 2 - 0.6, 0.6, -L / 2 + 2, 0.4); sh.lineTo(L / 2 - 2, 0.4); sh.quadraticCurveTo(L / 2 + 0.6, 0.6, L / 2 + 1.6, H); sh.lineTo(-L / 2 - 1.6, H);
  const hullGeo = new THREE.ExtrudeGeometry(sh, { depth: B, bevelEnabled: true, bevelThickness: 0.6, bevelSize: 0.5, bevelSegments: 3, curveSegments: 16 }); hullGeo.translate(0, 1.6, -B / 2);
  { const p = hullGeo.attributes.position, uv = hullGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + p.getZ(i)) / 6, p.getY(i) / 3); }
  const hull = new THREE.Mesh(hullGeo, wood); g.add(hull);
  const keel = new THREE.Mesh(new THREE.BoxGeometry(L, 0.6, B * 0.6), pitch); keel.position.y = 1.7; g.add(keel);
  // supports / cradle
  for (const x of [-8, -3, 2, 7]) for (const z of [-4, 4]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.2, 0.5), dark); s.position.set(x, 1.1, z); s.rotation.z = (z > 0 ? 1 : -1) * 0.12; g.add(s); }
  // deck + house
  const deck = new THREE.Mesh(new THREE.BoxGeometry(L + 2.4, 0.3, B + 0.6), dark); deck.position.y = H + 1.7; g.add(deck);
  const houseH = 3.4, house = new THREE.Mesh(new THREE.BoxGeometry(L * 0.72, houseH, B * 0.62), wood); house.position.y = H + 1.85 + houseH / 2; g.add(house);
  const roofGeo = new THREE.CylinderGeometry(0.1, B * 0.48, 2.4, 4, 1); roofGeo.rotateY(Math.PI / 4); roofGeo.scale(L * 0.78 / (B * 0.68), 1, 1);
  const roof = new THREE.Mesh(roofGeo, M({ map: planks([96, 70, 44]), roughness: 0.8 })); roof.position.y = H + 1.85 + houseH + 1.15; g.add(roof);
  // window strip
  for (let i = -3; i <= 3; i++) { const w = new THREE.Mesh(new THREE.BoxGeometry(1, 0.7, 0.1), pitch); w.position.set(i * 2.1, H + 1.85 + houseH - 0.7, B * 0.31 + 0.02); g.add(w); }
  // door + ramp (south side, +z)
  const door = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.2, 0.2), pitch); door.position.set(0, 3.6, B / 2 + 0.75); g.add(door);
  const rampLen = 6.2, ramp = new THREE.Mesh(new THREE.BoxGeometry(3, 0.25, rampLen), dark);
  ramp.position.set(0, 1.25, B / 2 + 0.8 + rampLen / 2 - 0.4); ramp.rotation.x = Math.atan2(2.3, rampLen); g.add(ramp);
  for (let i = 0; i < 8; i++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(3, 0.08, 0.12), pitch); sl.position.set(0, 0.14 + (rampLen - i * 0.75) * Math.sin(ramp.rotation.x) * 0.36 + 0.3, B / 2 + 0.6 + i * 0.75); sl.rotation.x = ramp.rotation.x; g.add(sl); }
  // timber piles + tools
  for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 6, 8), dark); l.rotation.z = Math.PI / 2; l.position.set(-14 + (i % 3) * 0.1, 0.3 + Math.floor(i / 3) * 0.5, -6 + (i % 3) * 0.6 + Math.floor(i / 3) * 0.3); g.add(l); }
  scene.add(g); mergeStatic(g); scene.remove(g);
  return g;
}

/* ---------- Jerusalem wall (rebuilt in stages) ---------- */
export function buildWall(scene, site) {
  const stone = stones(), mat = M({ map: stone, roughness: 0.9 }), mat2 = M({ map: stone, roughness: 0.95, color: '#cbbfa8' });
  const g = new THREE.Group(); scene.add(g);
  const full = 3.6, segs = [];
  const z = site.segs[0].z;
  // towers at each end
  for (const x of [(site.ox + 1.5) * T, (site.ox + 8.5) * T]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(T + 0.6, full + 1.6, T + 0.6), mat); t.position.set(x, 0.18 + (full + 1.6) / 2, z); g.add(t);
    for (const sx of [-1.6, 0, 1.6]) for (const sz of [-1.6, 1.6]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), mat); m.position.set(x + sx, 0.18 + full + 2, z + sz); g.add(m); }
  }
  for (const p of site.segs) {
    const sg = new THREE.Group(); sg.position.set(p.x, 0.18, z); g.add(sg);
    const body = new THREE.Mesh(new THREE.BoxGeometry(T, 1, 1.4), mat); sg.add(body);
    const cren = new THREE.Group(); for (const dx of [-1.4, 0, 1.4]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.7, 1.4), mat); c.position.x = dx; cren.add(c); } sg.add(cren);
    // rubble at the base
    const rub = new THREE.Group(); for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(rnd(0.2, 0.45), 0), mat2); r.position.set(rnd(-1.8, 1.8), 0.15, rnd(0.9, 1.8) * (Math.random() < 0.5 ? -1 : 1)); r.rotation.set(rnd(0, 3), rnd(0, 3), 0); rub.add(r); } sg.add(rub);
    const rubM = mergeStatic(rub); sg.remove(rub);
    const seg = { g: sg, body, cren, rub: rubM, h: rnd(0.5, 1.1), want: 0, built: false };
    seg.set = h => { seg.h = h; body.scale.y = h; body.position.y = h / 2; cren.visible = h > full - 0.2; cren.position.y = h + 0.35; };
    seg.base = seg.h; seg.set(seg.h); segs.push(seg);
  }
  shadowAll(g);
  return {
    segs, full,
    reset() { for (const s of segs) { s.built = false; s.want = s.base; s.set(s.base); s.rub.visible = true; } },
    build(i) { const s = segs[i]; if (!s) return; s.built = true; s.want = full; s.rub.visible = false; },
    complete() { for (const s of segs) { s.built = true; s.want = full; s.set(full); s.rub.visible = false; } },
    update(dt) { for (const s of segs) if (s.want && Math.abs(s.h - s.want) > 0.01) s.set(s.h + Math.sign(s.want - s.h) * Math.min(Math.abs(s.want - s.h), dt * 1.6)); },
  };
}

/* ---------- Brickyard ---------- */
export function buildYard(scene, site) {
  const g = new THREE.Group(); scene.add(g);
  const brickM = M({ map: bricks(), roughness: 0.9 }), clay = M({ color: '#b3603c', roughness: 0.9 }), wood = M({ map: planks(), roughness: 0.85 });
  // kiln on the BL tiles (local 2..3)
  const kx = (site.ox + 3) * T, kz = (site.oy + 3) * T;
  const kiln = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.9, 4.2, 18), brickM); kiln.position.set(kx, 2.3, kz); g.add(kiln);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), brickM); dome.position.set(kx, 4.4, kz); g.add(dome);
  const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 3, 10), brickM); chim.position.set(kx + 1.2, 7, kz); g.add(chim);
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(1, 16, 0, Math.PI), M({ color: '#ff7a2a', emissive: '#ff5a10', emissiveIntensity: 1.5 })); mouth.position.set(kx, 0.6, kz + 3.92); g.add(mouth);
  // pallets of bricks near the pickup point
  const bg = new THREE.BoxGeometry(0.42, 0.14, 0.2); const n = 6 * 4 * 5 * 3;
  const inst = new THREE.InstancedMesh(bg, clay, n); const o = new THREE.Object3D(); let k = 0;
  for (let p = 0; p < 3; p++) { const px = site.x - 4 + p * 4, pz = site.z - 3; const pal = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 1.4), wood); pal.position.set(px, 0.28, pz); g.add(pal);
    for (let l = 0; l < 5; l++) for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { if (k >= n) break; o.position.set(px - 1.1 + c * 0.44, 0.45 + l * 0.15, pz - 0.45 + r * 0.3); o.rotation.set(0, 0, 0); o.updateMatrix(); inst.setMatrixAt(k++, o.matrix); } }
  inst.count = k; g.add(inst);
  // a wheelbarrow
  const wb = new THREE.Group(); const tray = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 0.8), M({ color: '#4d7c8a', metalness: 0.4, roughness: 0.5 })); tray.position.y = 0.6; wb.add(tray);
  const wh = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.08, 8, 16), M({ color: '#222' })); wh.position.set(0.7, 0.3, 0); wb.add(wh);
  wb.position.set(site.x + 4, 0.18, site.z + 2); wb.rotation.y = 0.6; g.add(wb);
  mouth.userData.keep = true; inst.userData.keep = true; mergeStatic(g);
  return { mouth };
}
export function brickLoad() {
  const g = new THREE.Group(); const m = M({ color: '#b3603c', roughness: 0.9 });
  for (let l = 0; l < 3; l++) for (let c = 0; c < 2; c++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.2), m); b.position.set(0, l * 0.15, (c - 0.5) * 0.22); b.castShadow = true; g.add(b); }
  return g;
}

/* ---------- Cana market square ---------- */
export function buildMarket(scene, site) {
  const g = new THREE.Group(); scene.add(g);
  const wood = M({ map: planks(), roughness: 0.85 }); const cols = [['#c1121f', '#f4f1de'], ['#2a9d8f', '#f4f1de'], ['#e9c46a', '#6b3a1e'], ['#5e3a8c', '#f4f1de']];
  site.stalls.forEach((s, i) => {
    const st = new THREE.Group(); st.position.set(s.x, 0.18, s.z); g.add(st);
    const table = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.9, 1.8), wood); table.position.y = 0.45; st.add(table);
    for (const [x, z] of [[-1.6, -0.8], [1.6, -0.8], [-1.6, 0.8], [1.6, 0.8]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), wood); p.position.set(x, 1.3, z); st.add(p); }
    const aw = canvasTex(64, 64, (c, w, h) => { for (let k = 0; k < 8; k++) { c.fillStyle = cols[i][k % 2]; c.fillRect(k * 8, 0, 8, h); } });
    const can = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 2.4), M({ map: aw, roughness: 0.9 })); can.position.y = 2.65; can.rotation.x = 0.12; st.add(can);
    const produce = ['#e63946', '#f4a261', '#90be6d', '#7b2cbf', '#ffd166'];
    for (let k = 0; k < 14; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), M({ color: produce[(k + i) % produce.length], roughness: 0.6 })); f.position.set(-1.3 + (k % 7) * 0.42, 0.98, -0.3 + Math.floor(k / 7) * 0.5); st.add(f); }
  });
  // fountain on the water tiles
  const stoneM = M({ color: '#d9cdb5', roughness: 0.7 });
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.8, 0.8, 32, 1, true), stoneM); basin.position.set(site.x, 0.55, site.z); g.add(basin);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(3.7, 0.22, 8, 40), stoneM); rim.rotation.x = Math.PI / 2; rim.position.set(site.x, 0.95, site.z); g.add(rim);
  const water = new THREE.Mesh(new THREE.CircleGeometry(3.6, 32), M({ color: '#3d7fb0', roughness: 0.05, metalness: 0.6 })); water.rotation.x = -Math.PI / 2; water.position.set(site.x, 0.78, site.z); g.add(water);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 2.4, 12), stoneM); col.position.set(site.x, 1.6, site.z); g.add(col);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), stoneM); bowl.position.set(site.x, 2.9, site.z); g.add(bowl);
  water.userData.keep = true; mergeStatic(g);
  return { water };
}
// a glinting silver coin
export function makeCoin() {
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 20), new THREE.MeshStandardMaterial({ color: '#e8e8f0', metalness: 1, roughness: 0.18, emissive: '#666', emissiveIntensity: 0.3 }));
  c.rotation.x = 0.25; c.position.y = 0.24; g.add(c); g.userData.coin = c; return g;
}
