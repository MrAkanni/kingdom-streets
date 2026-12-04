// Kingdom Streetz — weather: rain, wet roads, storms, lightning and rainbows
import * as THREE from 'three';

const lerp = (a, b, t) => a + (b - a) * t;
const GREY = new THREE.Color('#7f8a96'), GREY_N = new THREE.Color('#10151f'), WHITE = new THREE.Color('#ffffff'), CLOUD_DARK = new THREE.Color('#596270');
const DRY = new THREE.Color('#ffffff'), WETC = new THREE.Color('#9a9fa6');

export class Weather {
  constructor(scene, W, count = 2200) {
    this.scene = scene; this.W = W; this.rain = 0; this.target = 0; this.wet = 0; this.mode = 'auto'; this.forced = false;
    this.timer = 90 + Math.random() * 120; this.flash = 0; this.boltT = 6; this.rainbow = 0; this.peak = 0;
    this.base = { near: scene.fog.near, far: scene.fog.far };
    // rain streaks
    this.N = count; const pos = new Float32Array(count * 6); this.drops = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) { this.drops[i * 3] = (Math.random() - 0.5) * 80; this.drops[i * 3 + 1] = Math.random() * 36; this.drops[i * 3 + 2] = (Math.random() - 0.5) * 80; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setDrawRange(0, 0);
    this.lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#c9d6e6', transparent: true, opacity: 0.4, depthWrite: false, fog: false }));
    this.lines.frustumCulled = false; this.lines.renderOrder = 5; scene.add(this.lines);
    // splash rings on the ground
    const sg = new THREE.RingGeometry(0.05, 0.12, 10).rotateX(-Math.PI / 2);
    this.splash = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ color: "#dfe8f2", transparent: true, opacity: 0.2, depthWrite: false }), 160);
    this.splash.frustumCulled = false; this.splashT = new Float32Array(160); this.splashP = new Float32Array(160 * 2); this.splash.count = 0; scene.add(this.splash);
    this._o = new THREE.Object3D();
    // rainbow
    const rg = new THREE.RingGeometry(300, 340, 96, 1, 0, Math.PI);
    this.rbMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, uniforms: { a: { value: 0 } },
      vertexShader: 'varying float vR; void main(){ vR = length(position.xy); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform float a; varying float vR;
        vec3 hue(float h){ return clamp(abs(mod(h*6.0+vec3(0.0,4.0,2.0),6.0)-3.0)-1.0,0.0,1.0); }
        void main(){ float t = clamp((vR-300.0)/40.0,0.0,1.0); gl_FragColor = vec4(hue(t*0.78), a*sin(3.14159*t)*0.7); }`,
    });
    this.rb = new THREE.Mesh(rg, this.rbMat); this.rb.visible = false; this.rb.renderOrder = -1; scene.add(this.rb);
  }
  setMode(m) { this.mode = m; if (m === 'clear') this.target = 0; if (m === 'rain') this.target = 0.85; }
  storm(on) { this.forced = on; if (on) this.target = 1; else { this.target = this.mode === 'rain' ? 0.85 : 0; this.timer = 200 + Math.random() * 200; } }
  update(dt, cam, { snow = false, onRain, inCar = false, audio } = {}) {
    // scheduling
    if (!this.forced && this.mode === 'auto') {
      this.timer -= dt;
      if (this.timer <= 0) {
        if (this.target > 0) { this.target = 0; this.timer = 240 + Math.random() * 260; }
        else if (!snow && Math.random() < 0.5) { this.target = 0.45 + Math.random() * 0.5; this.timer = 80 + Math.random() * 110; }
        else this.timer = 120 + Math.random() * 160;
      }
    }
    const was = this.rain;
    this.rain += Math.sign(this.target - this.rain) * Math.min(Math.abs(this.target - this.rain), dt * 0.07);
    this.peak = Math.max(this.peak * (this.rain > 0.05 ? 1 : 0.995), this.rain);
    this.wet = this.rain > this.wet ? Math.min(this.rain, this.wet + dt * 0.12) : Math.max(0, this.wet - dt * 0.006);
    if (was > 0.02 && this.rain <= 0.02 && this.peak > 0.4) { this.rainbow = 1; this.peak = 0; this.justRainbow = true; }
    if (this.rainbow > 0) this.rainbow = Math.max(0, this.rainbow - dt / 100);
    // drops
    const r = this.rain, n = Math.floor(this.N * Math.min(1, r * 1.15)), L = 0.9 + r * 0.5, d = this.drops, p = this.lines.geometry.attributes.position.array;
    const wind = 2 + r * 4, fall = 24 + r * 6, by = Math.max(0, cam.y - 16);
    for (let i = 0; i < n; i++) {
      const k = i * 3; d[k + 1] -= fall * dt; d[k] += wind * dt;
      if (d[k + 1] < 0) { d[k + 1] += 36; d[k] = (Math.random() - 0.5) * 80; d[k + 2] = (Math.random() - 0.5) * 80; }
      if (d[k] > 40) d[k] -= 80;
      const x = cam.x + d[k], y = d[k + 1] + by, z = cam.z + d[k + 2], j = i * 6;
      p[j] = x; p[j + 1] = y; p[j + 2] = z; p[j + 3] = x - wind * 0.035 * L; p[j + 4] = y + L; p[j + 5] = z;
    }
    this.lines.geometry.attributes.position.needsUpdate = true; this.lines.geometry.setDrawRange(0, n * 2);
    this.lines.visible = n > 0; this.lines.material.opacity = 0.18 + r * 0.3;
    // splashes
    let sc = 0; const o = this._o;
    for (let i = 0; i < 160; i++) {
      this.splashT[i] -= dt;
      if (this.splashT[i] <= 0 && r > 0.05 && Math.random() < r) { this.splashT[i] = 0.35; this.splashP[i * 2] = cam.x + (Math.random() - 0.5) * 30; this.splashP[i * 2 + 1] = cam.z + (Math.random() - 0.5) * 30; }
      if (this.splashT[i] > 0) { const s = 0.6 + (0.35 - this.splashT[i]) * 4; o.position.set(this.splashP[i * 2], 0.2, this.splashP[i * 2 + 1]); o.scale.set(s, 1, s); o.updateMatrix(); this.splash.setMatrixAt(sc++, o.matrix); }
    }
    this.splash.count = sc; this.splash.instanceMatrix.needsUpdate = true; this.splash.visible = sc > 0;
    // lightning
    this.flash = Math.max(0, this.flash - dt * 6);
    if (r > 0.75) { this.boltT -= dt; if (this.boltT <= 0) { this.boltT = 7 + Math.random() * 14; this.flash = 1; const dd = Math.random(); if (audio) audio.thunder(dd); } }
    if (audio) audio.rain(r, inCar);
    return r;
  }
  // call after updateSky() each frame
  apply(scene, night, center, sunDir) {
    const W = this.W, r = this.rain, w = this.wet;
    if (r > 0.001) {
      W.sun.intensity *= 1 - 0.72 * r;
      W.hemi.intensity *= 1 + this.flash * 5;
      scene.fog.color.lerp(night > 0.5 ? GREY_N : GREY, r * 0.75);
      const su = W.sky.material.uniforms; su.turbidity.value += r * 9; su.brightness.value *= 1 - 0.45 * r;
      scene.environmentIntensity *= 1 - 0.25 * r;
    }
    scene.fog.near = this.base.near * (1 - 0.75 * r); scene.fog.far = this.base.far * (1 - 0.62 * r);
    W.cloudMat.color.copy(WHITE).lerp(CLOUD_DARK, r); W.cloudMat.opacity = 0.92 + r * 0.08;
    if (W.roadMat) { W.roadMat.roughness = lerp(0.88, 0.28, w); W.roadMat.color.copy(DRY).lerp(WETC, w * 0.8); W.roadMat.envMapIntensity = 1 + w * 0.8; }
    if (W.slabMat) { W.slabMat.roughness = lerp(0.9, 0.42, w); W.slabMat.color.copy(DRY).lerp(WETC, w * 0.6); }
    // rainbow opposite the sun
    this.rb.visible = this.rainbow > 0 && night < 0.3 && r < 0.1;
    if (this.rb.visible) {
      const a = Math.atan2(sunDir ? -sunDir.z : 0.5, sunDir ? -sunDir.x : -1);
      this.rb.position.set(center.x + Math.cos(a) * 700, -40, center.z + Math.sin(a) * 700);
      this.rb.lookAt(center.x, -40, center.z);
      this.rbMat.uniforms.a.value = Math.min(1, this.rainbow * 4) * (1 - night * 3);
    }
  }
}
