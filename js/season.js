// Kingdom Streets — Christmas season: nativity stable, star of Bethlehem, city tree, snow
import * as THREE from 'three';
import { makePerson, animatePerson, glowTexture, makeLabel, mat } from './models.js';

export function isChristmasSeason(d = new Date()) { const m = d.getMonth(), day = d.getDate(); return m === 11 || (m === 0 && day <= 6); }

export function buildChristmas(scene, W, T) {
  const X = {};
  // --- nativity at the shepherd's field stable (Bethlehem)
  const sx = (62 + 2.6) * T, sz = (2 + 2.6) * T, front = { x: sx, z: sz + 4.2 };
  X.stable = front;
  const g = new THREE.Group(); g.position.set(sx, 0.18, sz + 2.4); scene.add(g);
  const wood = mat('#7a5230'), straw = mat('#d8b85a');
  const roof = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.18, 3.2), wood); roof.position.set(0, 2.8, 0.6); roof.rotation.x = 0.18; roof.castShadow = true; g.add(roof);
  for (const x of [-3, 3]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.8, 0.2), wood); p.position.set(x, 1.4, 1.9); p.castShadow = true; g.add(p); }
  const hay = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 0.1, 18), straw); hay.position.set(0, 0.06, 0.8); hay.scale.z = 0.5; g.add(hay);
  const manger = new THREE.Group(); manger.position.set(0, 0, 1.0); g.add(manger);
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 0.6), wood); box.position.y = 0.55; manger.add(box);
  for (const [x, r] of [[-0.45, 0.4], [0.45, -0.4]]) for (const z of [-0.25, 0.25]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.08), wood); l.position.set(x, 0.3, z); l.rotation.z = r; manger.add(l); }
  const babyHay = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.12, 0.5), straw); babyHay.position.y = 0.8; manger.add(babyHay);
  const baby = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.34, 4, 10), new THREE.MeshStandardMaterial({ color: '#fffaf0', emissive: '#fff1c4', emissiveIntensity: 0.6 }));
  baby.rotation.z = Math.PI / 2; baby.position.set(0, 0.92, 0); manger.add(baby);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), mat('#c68642')); head.position.set(0.3, 0.95, 0); manger.add(head);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#ffe9a8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.set(2.6, 2.6, 1); halo.position.set(0, 1.0, 0); manger.add(halo);
  const mary = makePerson({ look: { body: 'f', skin: '#a86b3c', outfit: 'robe', robeCol: '#2b59c3', hairStyle: 'headcloth', clothCol: '#dbe7ff' } });
  const bale = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 0.6), straw); bale.position.set(-1.15, 0.22, 1.2); g.add(bale);
  mary.position.set(-1.1, 0, 1.2); mary.rotation.y = 0.2; mary.userData.sit = true; g.add(mary);
  const joseph = makePerson({ look: { body: 'm', skin: '#a86b3c', outfit: 'robe', robeCol: '#7a5230', hairStyle: 'headcloth', clothCol: '#e9e1cf', beard: true, beardCol: '#3b2416', staff: true } });
  joseph.position.set(1.3, 0, 0.9); joseph.rotation.y = Math.PI - 0.3; g.add(joseph);
  X.people = [mary, joseph];
  const lab = makeLabel('✨ The Nativity', 0.7, { bg: 'rgba(30,22,12,.85)', fg: '#ffd46b' }); lab.position.set(0, 3.8, 1); g.add(lab);
  // --- star of Bethlehem
  const star = new THREE.Group(); star.position.set(sx, 70, sz + 2);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#fff6d8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); core.scale.set(16, 16, 1); star.add(core);
  const rays = new THREE.Sprite(new THREE.SpriteMaterial({ map: starRays(), color: '#ffe7a3', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); rays.scale.set(46, 46, 1); star.add(rays);
  const beamM = new THREE.MeshBasicMaterial({ color: '#fff1c4', transparent: true, opacity: 0.08, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(5, 70, 24, 1, true), beamM); beam.position.y = -35; star.add(beam);
  scene.add(star); X.star = star; X.rays = rays;
  // --- giant city Christmas tree on the planter nearest the city centre
  const c = { x: 148, z: 148 }, pl = (W.planters || []).slice().sort((a, b) => Math.hypot(a[0] - c.x, a[1] - c.z) - Math.hypot(b[0] - c.x, b[1] - c.z))[0] || [124, 150];
  const tree = new THREE.Group(); tree.position.set(pl[0], 0.9, pl[1]); scene.add(tree);
  const tm = new THREE.MeshStandardMaterial({ color: '#1f5e2e', roughness: 0.9 });
  [[3.6, 4.6, 2.6], [3.0, 4.0, 5.4], [2.3, 3.4, 8.0], [1.5, 2.6, 10.3]].forEach(([r, h, y]) => { const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 18), tm); cone.position.y = y; cone.castShadow = true; tree.add(cone); });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.6, 10), mat('#5a3a1a')); trunk.position.y = 0.8; tree.add(trunk);
  const topStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), new THREE.MeshStandardMaterial({ color: '#ffd46b', emissive: '#ffc233', emissiveIntensity: 2 })); topStar.position.y = 12.2; tree.add(topStar); X.topStar = topStar;
  const n = 90, bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 1.6 }), n);
  const o = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < n; i++) { const t = i / n, y = 1.2 + t * 10, r = 3.5 * (1 - t * 0.85), a = t * 40; o.position.set(Math.cos(a) * r, y, Math.sin(a) * r); o.updateMatrix(); bulbs.setMatrixAt(i, o.matrix); col.set(['#ff3b3b', '#ffd60a', '#3a86ff', '#7bff8a', '#ffffff'][i % 5]); bulbs.setColorAt(i, col); }
  tree.add(bulbs); X.bulbs = bulbs;
  for (let i = 0; i < 6; i++) { const gift = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.8), mat(['#c1121f', '#2a9d8f', '#ffd60a', '#3a86ff', '#e76f51', '#6a4c93'][i])); const a = i * 1.05; gift.position.set(Math.cos(a) * 2.3, 0.3, Math.sin(a) * 2.3); gift.rotation.y = a; tree.add(gift); }
  X.treePos = { x: pl[0], z: pl[1] };
  // --- snow
  const N = 2200, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 120; pos[i * 3 + 1] = Math.random() * 40; pos[i * 3 + 2] = (Math.random() - 0.5) * 120; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  X.snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 0.18, transparent: true, opacity: 0.85, depthWrite: false, map: glowTexture() }));
  X.snow.frustumCulled = false; scene.add(X.snow);
  X.update = (dt, t, cam, snowOn) => {
    for (const p of X.people) animatePerson(p, 0, dt);
    X.rays.material.rotation += dt * 0.05; const s = 46 + Math.sin(t * 1.3) * 3; X.rays.scale.set(s, s, 1);
    topStar.rotation.y += dt; halo.material.opacity = 0.75 + Math.sin(t * 2) * 0.2;
    X.snow.visible = snowOn;
    if (snowOn) { X.snow.position.set(cam.x, 0, cam.z); const p = sg.attributes.position.array; for (let i = 0; i < N; i++) { p[i * 3 + 1] -= dt * (1.4 + (i % 7) * 0.15); p[i * 3] += Math.sin(t + i) * dt * 0.3; if (p[i * 3 + 1] < 0) p[i * 3 + 1] = 40; } sg.attributes.position.needsUpdate = true; }
    if (Math.floor(t * 2) % 2 !== X._b) { X._b = Math.floor(t * 2) % 2; bulbs.material.emissiveIntensity = X._b ? 2 : 1.1; }
  };
  return X;
}
function starRays() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.translate(128, 128);
  for (let i = 0; i < 8; i++) { x.rotate(Math.PI / 4); const g = x.createLinearGradient(0, 0, 0, i % 2 ? 80 : 125); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(-5, 0); x.lineTo(0, i % 2 ? 80 : 125); x.lineTo(5, 0); x.fill(); }
  const t = new THREE.CanvasTexture(c); return t;
}
