// Henüz üretilmemiş bölümler için geçici sahne: karanlıkta tek ışık huzmesi ve toz (sunumun ana motifi).
// Pilot aşamasında yalnızca Helgoland tam sahnedir; bu sahne diğer bölümlerde metnin altında sakin bir zemin verir.
import * as THREE from 'three';
import { noktaDokusu, sstep } from './yardimci.js';

export class GeciciBolum {
  constructor(motor, sira) {
    this.motor = motor; this.sira = sira; this.t = 0;
    const S = this.sahne = new THREE.Scene();
    S.background = new THREE.Color(0.004, 0.005, 0.008);
    // huzme
    const kon = new THREE.ConeGeometry(1.6, 9, 48, 1, true); kon.translate(0, -4.5, 0);
    this.huzmeU = { uGuc: { value: 0.22 }, uRenk: { value: new THREE.Color(1, 0.86, 0.66) } };
    const hm = new THREE.ShaderMaterial({
      uniforms: this.huzmeU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying float vU; varying vec3 vN; varying vec3 vV; void main(){ vU = uv.y; vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'uniform float uGuc; uniform vec3 uRenk; varying float vU; varying vec3 vN; varying vec3 vV; void main(){ float k = pow(abs(dot(vN, vV)), 2.0); gl_FragColor = vec4(uRenk*uGuc*k*pow(vU,1.5),1.0); }',
    });
    this.huzme = new THREE.Mesh(kon, hm); this.huzme.position.set(1.5, 4.2, -3); this.huzme.rotation.z = 0.32; S.add(this.huzme);
    // toz
    const n = 1400, p = new Float32Array(n * 3), s = new Float32Array(n);
    for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * 6; p[i * 3 + 1] = Math.random() * 4.5 - 1; p[i * 3 + 2] = -3 + (Math.random() - 0.5) * 4; s[i] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('tohum', new THREE.BufferAttribute(s, 1));
    this.tozU = { uZaman: { value: 0 }, uHarita: { value: noktaDokusu() }, uOlcek: { value: innerHeight } };
    const tm = new THREE.ShaderMaterial({
      uniforms: this.tozU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `uniform float uZaman, uOlcek; attribute float tohum; varying float vP;
        void main(){ vec3 p = position; float t = uZaman*(0.03+tohum*0.04);
          p += vec3(sin(t*5.0+tohum*40.0)*0.3, sin(t*3.0+tohum*17.0)*0.2, cos(t*4.0+tohum*23.0)*0.3);
          vec2 ax = vec2(1.5, 4.2) + vec2(sin(-0.32), -cos(-0.32)) * 0.0; float x = p.x - (1.5 - (4.2 - p.y)*tan(0.32));
          vP = exp(-x*x*1.6) * (0.4 + 0.6*sin(uZaman*0.6+tohum*30.0)*sin(uZaman*0.6+tohum*30.0));
          vec4 mv = modelViewMatrix*vec4(p,1.0); gl_PointSize = (0.012+tohum*0.02)*uOlcek/-mv.z; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: 'uniform sampler2D uHarita; varying float vP; void main(){ vec4 t = texture2D(uHarita, gl_PointCoord); gl_FragColor = vec4(vec3(1.0,0.85,0.65)*vP*t.a*0.8,1.0); }',
    });
    this.toz = new THREE.Points(g, tm); this.toz.frustumCulled = false; S.add(this.toz);
    this.hazir = true;
  }
  async yukle() {}
  async giris(adim, yon) {
    const M = this.motor;
    await M.kapat(0x000000, 0.5);
    M.sahneAyarla(this.sahne, 0.1, 100); M.efektler({ dof: true, isin: false });
    const s = M.sis.uniforms; s.get('uYogunluk').value = 0; s.get('uGokSis').value = 0;
    const G = M.grade.uniforms;
    const sicak = this.sira % 2 === 0;
    G.get('uLift').value.set(0.01, 0.01, 0.015); G.get('uGamma').value.set(1, 1, 1);
    G.get('uGain').value.set(...(sicak ? [1.04, 1.0, 0.92] : [0.94, 0.98, 1.06])); G.get('uTon').value.set(1, 1, 1);
    G.get('uDoyma').value = 0.9; G.get('uKontrast').value = 1.05; G.get('uVinyet').value = 0.5; G.get('uGren').value = 0.04;
    M.bloom.intensity = 0.7; M.pozlama = 1;
    this.t = 0; M.isit(2); M.ac(1.4);
  }
  adim() {}
  cikis() {}
  sahipMi(s) { return s === this.sahne; }
  guncelle(dt) {
    const M = this.motor, k = M.kamera; this.t += dt;
    k.position.set(Math.sin(this.t * 0.05) * 0.6, 1.4 + Math.sin(this.t * 0.07) * 0.1, 3.5 - Math.min(this.t * 0.03, 1));
    k.lookAt(0.6, 1.3, -3); k.fov = 40; k.updateProjectionMatrix();
    M.dof.target.set(0.9, 1.5, -3); M.dof.cocMaterial.focusRange = 2.5; M.dof.bokehScale = 3;
    this.tozU.uZaman.value = this.t + this.sira * 10; this.tozU.uOlcek.value = innerHeight * M.renderer.getPixelRatio();
    this.huzmeU.uGuc.value = 0.22 * sstep(0, 3, this.t);
  }
}
