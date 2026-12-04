// Kingdom Streetz — particles: skid marks, tyre smoke, sparkles, confetti
import * as THREE from 'three';
import { glowTexture } from './models.js';

export class FX {
  constructor(scene) {
    this.scene = scene; this.o = new THREE.Object3D();
    const sg = new THREE.PlaneGeometry(0.26, 0.55); sg.rotateX(-Math.PI / 2);
    this.maxSkid = 600; this.skidI = 0;
    this.skid = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ color: '#0d0d0d', transparent: true, opacity: 0.5, depthWrite: false }), this.maxSkid);
    this.skid.count = 0; this.skid.frustumCulled = false; this.skid.renderOrder = 1; scene.add(this.skid);
    this.pool = []; this.live = [];
    const cg = new THREE.PlaneGeometry(0.2, 0.12);
    this.conf = new THREE.InstancedMesh(cg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 220);
    this.conf.count = 0; this.conf.frustumCulled = false; scene.add(this.conf); this.confData = [];
    const c = new THREE.Color(); for (let i = 0; i < 220; i++) { c.set(['#ffd46b', '#ff5d8f', '#5ec8ff', '#7bff8a', '#ffffff', '#c77dff'][i % 6]); this.conf.setColorAt(i, c); }
  }
  addSkid(x, z, a) {
    const o = this.o; o.position.set(x, 0.04, z); o.rotation.set(0, Math.PI / 2 - a, 0); o.scale.set(1, 1, 1); o.updateMatrix();
    this.skid.setMatrixAt(this.skidI % this.maxSkid, o.matrix); this.skidI++;
    this.skid.count = Math.min(this.maxSkid, this.skidI); this.skid.instanceMatrix.needsUpdate = true;
  }
  sprite(x, y, z, o) {
    let s = this.pool.pop();
    if (!s) { s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, depthWrite: false })); }
    s.material.color.set(o.color || '#ffffff'); s.material.blending = o.add ? THREE.AdditiveBlending : THREE.NormalBlending; s.material.opacity = o.opacity ?? 0.6;
    s.position.set(x, y, z); s.scale.setScalar(o.size || 1);
    s.userData = { vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, grow: o.grow || 0, life: o.life || 1, t: o.life || 1, op: o.opacity ?? 0.6, g: o.g || 0 };
    this.scene.add(s); this.live.push(s);
  }
  smoke(x, z, amt = 1) { this.sprite(x + (Math.random() - 0.5) * 0.4, 0.4, z + (Math.random() - 0.5) * 0.4, { color: '#d9d9d9', size: 0.9 * amt, grow: 2.4, vy: 0.9, life: 1.2, opacity: 0.35 * amt }); }
  dust(x, z) { this.sprite(x, 0.3, z, { color: '#b59a6a', size: 0.8, grow: 2, vy: 0.5, life: 0.9, opacity: 0.35 }); }
  sparkle(x, y, z, color = '#ffd46b', n = 18) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 1.5 + Math.random() * 2.5; this.sprite(x, y, z, { color, add: true, size: 0.45, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 2 + Math.random() * 3, g: 6, life: 0.9 + Math.random() * 0.4, opacity: 1 }); }
  }
  confetti(x, z) {
    this.confData = []; for (let i = 0; i < 220; i++) this.confData.push({ x: x + (Math.random() - 0.5) * 10, y: 6 + Math.random() * 8, z: z + (Math.random() - 0.5) * 10, vy: -1.2 - Math.random() * 1.6, sx: Math.random() * 6, sy: Math.random() * 6, ph: Math.random() * 6 });
    this.conf.count = 220; this.confT = 6;
  }
  update(dt) {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const s = this.live[i], u = s.userData; u.t -= dt;
      if (u.t <= 0) { this.scene.remove(s); this.live.splice(i, 1); this.pool.push(s); continue; }
      u.vy -= u.g * dt; s.position.x += u.vx * dt; s.position.y += u.vy * dt; s.position.z += u.vz * dt;
      s.scale.setScalar(s.scale.x + u.grow * dt); s.material.opacity = u.op * (u.t / u.life);
    }
    if (this.conf.count) {
      this.confT -= dt; const o = this.o;
      this.confData.forEach((c, i) => { c.y += c.vy * dt; c.ph += dt * 3; o.position.set(c.x + Math.sin(c.ph) * 0.6, Math.max(0.2, c.y), c.z); o.rotation.set(c.sx * c.ph, c.sy * c.ph, 0); o.scale.setScalar(1); o.updateMatrix(); this.conf.setMatrixAt(i, o.matrix); });
      this.conf.instanceMatrix.needsUpdate = true; if (this.confT <= 0) this.conf.count = 0;
    }
  }
}
