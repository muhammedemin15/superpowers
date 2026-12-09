// Bölüm 11 — Cebindeki kuantum. A: karanlıkta dağınık ışık noktaları sıralar halinde uygun adım yürümeye başlar, hizalanır ve
// tek parlak lazer huzmesine birleşip sisi keser. B: silikon çip makro: gece şehri gibi yollar; elektron ışıkları akar.
// C: sakin MR odası; halkanın içindeki minik pusulalar aynı yöne hizalanır. Ardından masadaki telefon ve 1. bölümün dolma kalemi.
import * as THREE from 'three';
import { Bolum, B, V3 } from '../bolum.js';
import { KameraYolu, sstep, clamp, dokuYukle, kosinusYumusak } from '../yardimci.js';
import { nokta, toz, parilti, ortam, hepsiniGuncelle } from '../canli.js';
import { calismaCanli } from './calisma_ortak.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function fotonlar(sira, kolon) {
  const n = sira * kolon, rast = new Float32Array(n * 3), izgara = new Float32Array(n * 3), tohum = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const s = Math.floor(i / kolon), k = i % kolon;
    izgara.set([k * 0.42 - kolon * 0.21, (s % 4) * 0.28 - 0.42, Math.floor(s / 4) * 0.28 - 0.42], i * 3);
    rast.set([(Math.random() - 0.5) * 12, (Math.random() - 0.5) * 3.5, (Math.random() - 0.5) * 3.5], i * 3);
    tohum[i] = Math.random();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(izgara, 3)); g.setAttribute('rast', new THREE.BufferAttribute(rast, 3)); g.setAttribute('tohum', new THREE.BufferAttribute(tohum, 1));
  const u = { uZaman: { value: 0 }, uHiza: { value: 0 }, uBirles: { value: 0 }, uOlcek: { value: innerHeight }, uHarita: { value: nokta() }, uUz: { value: kolon * 0.42 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uZaman, uHiza, uBirles, uOlcek, uUz; attribute vec3 rast; attribute float tohum; varying float vP;
      void main(){
        // hizalı: ızgara + ortak adım; dağınık: rastgele konum, kendi temposunda
        float adim = uZaman * 1.4;
        vec3 h = position; h.x = mod(h.x + adim + uUz * 0.5, uUz) - uUz * 0.5;
        h.yz *= 1.0 - uBirles * 0.96;
        vec3 r = rast + vec3(sin(uZaman * (0.6 + tohum) + tohum * 30.0) * 0.6, sin(uZaman * 0.7 + tohum * 11.0) * 0.3, cos(uZaman * 0.5 + tohum * 17.0) * 0.3);
        vec3 p = mix(r, h, uHiza);
        float nab = mix(0.5 + 0.5 * sin(uZaman * (3.0 + tohum * 4.0) + tohum * 50.0), 0.5 + 0.5 * sin(adim * 6.2832), uHiza);
        vP = 0.35 + 0.65 * nab;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = (0.05 + 0.02 * nab) * uOlcek / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uHarita; varying float vP; void main(){ float a = texture2D(uHarita, gl_PointCoord).a; gl_FragColor = vec4(vec3(1.0, 0.12, 0.06) * a * vP * 1.6, 1.0); }`,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 6; p.userData.u = u;
  p.guncelle = (t, r) => { u.uZaman.value = t; u.uOlcek.value = r.domElement.height / 2; };
  return p;
}

function lazerHuzme(uz) {
  const u = { uGuc: { value: 0 }, uZaman: { value: 0 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vN, vV; varying float vX; void main(){ vX = position.y; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uGuc, uZaman; varying vec3 vN, vV; varying float vX;
      void main(){ float k = pow(abs(dot(normalize(vN), normalize(vV))), 3.0); float s = 0.85 + 0.15 * sin(vX * 3.0 - uZaman * 9.0);
        gl_FragColor = vec4(vec3(1.0, 0.1, 0.04) * uGuc * k * s * 3.0 + vec3(1.0, 0.7, 0.6) * uGuc * pow(k, 12.0) * 2.0, 1.0); }`,
  });
  const g = new THREE.CylinderGeometry(0.03, 0.03, uz, 24, 1, true); g.rotateZ(Math.PI / 2);
  const ms = new THREE.Mesh(g, m); ms.frustumCulled = false; ms.renderOrder = 7; ms.userData.u = u;
  ms.guncelle = (t) => { u.uZaman.value = t; };
  return ms;
}

function cipYuzeyi(dCip, dIsik) {
  const u = { uZaman: { value: 0 }, uCip: { value: dCip }, uIsik: { value: dIsik } };
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D uCip, uIsik; uniform float uZaman; varying vec2 vUv; varying vec3 vW;
      float h(float x){ return fract(sin(x * 91.7) * 43758.55); }
      void main(){
        vec3 c = texture2D(uCip, vUv).rgb; float maske = texture2D(uIsik, vUv).r;
        // yatay yollarda x boyunca, dikey yollarda y boyunca akan elektron darbeleri
        float sx = pow(fract(vUv.x * 5.0 + h(floor(vUv.y * 700.0)) * 9.0 - uZaman * (0.25 + 0.2 * h(floor(vUv.y * 700.0) + 3.0))), 18.0);
        float sy = pow(fract(vUv.y * 5.0 + h(floor(vUv.x * 700.0) + 7.0) * 9.0 - uZaman * (0.25 + 0.2 * h(floor(vUv.x * 700.0) + 5.0))), 18.0);
        float akis = maske * (0.15 + 3.5 * max(sx, sy));
        // görüş açısına bağlı gökkuşağı girişimi
        vec3 v = normalize(cameraPosition - vW); float f = 1.0 - abs(v.y);
        vec3 gk = 0.5 + 0.5 * cos(6.2832 * (f * 1.6 + vUv.x * 2.0 + vec3(0.0, 0.33, 0.67)));
        vec3 renk = c * 0.55 + gk * 0.06 * (0.3 + f) + akis * vec3(0.45, 0.75, 1.3);
        gl_FragColor = vec4(renk, 1.0); }`,
  });
  const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2);
  const ms = new THREE.Mesh(g, m); ms.userData.u = u; ms.guncelle = (t) => { u.uZaman.value = t; }; return ms;
}

export class Bolum11 extends Bolum {
  setAdlari() { return ['mr', 'calisma']; }
  async ekYukle() {
    const [c, i] = await Promise.all([dokuYukle('assets/tex/ekstra/cip.webp'), dokuYukle('assets/tex/ekstra/cip_isik.webp', { srgb: false })]);
    c.anisotropy = i.anisotropy = 8; this.dCip = c; this.dIsik = i;
  }
  kur() {
    const MR = this.S.mr, r = this.motor.renderer;
    // ---------------- A: lazer ----------------
    const gl = this.grup('lazer');
    this.foton = fotonlar(16, 36); gl.add(this.foton);
    this.lazer = lazerHuzme(60); gl.add(this.lazer);
    this.lazerCikis = parilti(V3(-7.6, 0, 0), { renk: [1, 0.2, 0.1], boy: 0.6, guc: 0 }); gl.add(this.lazerCikis);
    this.tozL = toz({ merkez: V3(0, 0, 0), boyut: [16, 4, 5], sayi: 2600, renk: [1, 0.2, 0.1], parlak: 0.8, boyutCarp: 0.8,
      huzme: { tepe: V3(-30, 0, 0), yon: V3(1, 0, 0), yaricap: 0.12, uzunluk: 60 } });
    gl.add(this.tozL);
    // ---------------- B: çip ----------------
    const gc = this.grup('cip');
    this.cip = cipYuzeyi(this.dCip, this.dIsik); gc.add(this.cip);
    // ---------------- C: MR ----------------
    const gm = this.grup('mr');
    const h = MR.meta.halka, C = B(h.merkez), ic = h.ic, boy = h.boy;
    const env = ortam(r, 'mr', [{ yon: [0, 1, 0], renk: [6, 6.5, 7], boy: 6 }, { yon: [0, 0, 1], renk: [1, 1.05, 1.1], boy: 10 }], [0.1, 0.11, 0.12]);
    // pusula iğnesi: iki renkli (kırmızı kuzey ucu, açık gri güney ucu); eksen -z (Blender +y)
    const ku = new THREE.ConeGeometry(0.014, 0.05, 10); ku.translate(0, 0.025, 0); const gu = new THREE.ConeGeometry(0.014, 0.05, 10); gu.rotateZ(Math.PI); gu.translate(0, -0.025, 0);
    const renkle = (g, c) => { const n_ = g.attributes.position.count, a = new Float32Array(n_ * 3); for (let i = 0; i < n_; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const ibre = mergeGeometries([renkle(ku, [0.75, 0.08, 0.05]), renkle(gu, [0.85, 0.87, 0.9])]); ibre.rotateX(-Math.PI / 2);
    const n = 110, im = new THREE.InstancedMesh(ibre, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.3, roughness: 0.35, envMap: env, envMapIntensity: 1.2 }), n);
    this.ibreler = []; for (let i = 0; i < n; i++) {
      const rr = Math.sqrt(Math.random()) * (ic - 0.06), a = Math.random() * 6.283, yy = (Math.random() - 0.5) * (boy - 0.25);
      this.ibreler.push({ p: C.clone().add(V3(Math.cos(a) * rr, Math.sin(a) * rr, -yy)), q0: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6.3, Math.random() * 6.3, Math.random() * 6.3)), f: Math.random() * 10 });
    }
    this.ibreIm = im; gm.add(im);
    gm.add(toz({ merkez: C.clone(), boyut: [3, 2, 4], sayi: 500, renk: [0.85, 0.92, 1], parlak: 0.2 }));
    // ---------------- D: masa: telefon ve dolma kalem ----------------
    this.c = calismaCanli(this, { tur: 'kis_gece', grup: 'masa' });
    const Cs = this.S.calisma;
    const envM = ortam(r, 'calisma_lamba', [{ yon: [0.5, 0.9, -0.3], renk: [10, 6, 3], boy: 2 }, { yon: [-0.2, 0.5, -1], renk: [0.6, 0.8, 1.4], boy: 4 }], [0.02, 0.016, 0.012]);
    for (const nn of ['Telefon', 'TelEkran']) Cs.nes[nn]?.traverse((m) => { if (m.isMesh) { m.material.envMap = envM; m.material.envMapIntensity = 1; } });
    Cs.nes.TelEkran?.traverse((m) => { if (m.isMesh) { this.ekranM = m.material; m.material.emissive = new THREE.Color(0.4, 0.55, 0.9); m.material.emissiveIntensity = 0; } });
    const tel = B([2.55, 3.9, 0.77]), kalem = Cs.nokta('kalem');
    this.telParilti = parilti(tel.clone().add(V3(0, 0.01, 0)), { renk: [0.5, 0.65, 1], boy: 0.35, guc: 0 }); this.gruplar.masa.add(this.telParilti);

    this.cekimler.A = {
      setler: [], gruplar: ['lazer'], yakin: 0.05, uzak: 80, fov: 40, aralik: 2, bokeh: 1.6, sal: 0.01,
      kamera: (c, k, hh) => {
        const t = c.t + (c.adim >= 1 ? 5 : 0), d = sstep(6, 14, t);
        k.set(-4 + 3.5 * sstep(0, 14, t), 0.5 + 0.4 * d, 3.6 - 1.4 * d); hh.set(1.5 + 3 * d, -0.1, 0);
      },
      mood: { sis: { renk: [0.004, 0.002, 0.002], sac: [1.0, 0.12, 0.06], yon: V3(-1, 0, 0), yog: 0.05, max: 40, us: 10 }, grade: { lift: [0.003, 0.002, 0.002], gain: [1.0, 0.98, 0.98], doyma: 1.05, kontrast: 1.08, vinyet: 0.6, gren: 0.05 }, bloom: { guc: 1.4, esik: 0.6 }, poz: 1.0 },
      her: (c) => {
        const t = c.t + (c.adim >= 1 ? 5 : 0);
        const hiza = sstep(1.5, 6, t), bir = sstep(6.5, 10, t);
        this.foton.userData.u.uHiza.value = hiza; this.foton.userData.u.uBirles.value = bir;
        this.lazer.userData.u.uGuc.value = sstep(8.5, 10.5, t); this.lazerCikis.material.opacity = sstep(8.5, 10.5, t); this.lazerCikis.material.color.setRGB(3, 0.6, 0.3);
        this.tozL.userData.u.uParlak.value = 0.15 + 1.2 * sstep(8.5, 10.5, t);
      },
    };
    this.cekimler.B = {
      setler: [], gruplar: ['cip'], yakin: 0.002, uzak: 20, fov: 42, aralik: 0.08, bokeh: 3.2, sal: 0.0015,
      gecis: { renk: 0xff2010, sure: 0.4, ac: 0.9 },
      kamera: (c, k, hh) => {
        const x = c.t * 0.035;
        k.set(-0.7 + x, 0.045 + 0.01 * Math.sin(c.t * 0.3), 0.55 - x * 0.6); hh.set(-0.35 + x, 0.0, 0.25 - x * 0.6);
      },
      mood: { sis: { renk: [0.004, 0.006, 0.012], sac: [0.3, 0.45, 0.8], yon: V3(0, 0, 1), yog: 0.6, max: 3, us: 3 }, grade: { lift: [0.003, 0.004, 0.008], gain: [0.95, 1.0, 1.1], doyma: 1.1, kontrast: 1.08, vinyet: 0.55, gren: 0.04 }, bloom: { guc: 1.3, esik: 0.6 }, poz: 1.1 },
    };
    this.cekimler.C = {
      setler: ['mr'], gruplar: ['mr'], yakin: 0.01, uzak: 30, fov: 40, aralik: 0.6, bokeh: 2.2, tau: 8, sal: 0.002,
      gecis: { renk: 0xffffff, sure: 0.6, ac: 1.3 },
      yol: new KameraYolu([C.clone().add(V3(0.08, 0.04, 1.25)), C.clone().add(V3(0.5, 0.2, 2.4)), C.clone().add(V3(1.3, 0.5, 3.8))],
        [C.clone().add(V3(0, 0, 0.2)), C.clone(), C.clone().add(V3(0, -0.1, 0))]),
      odak: () => C.clone().add(V3(0, 0, 0.5)),
      mood: { sis: { renk: [0.08, 0.09, 0.1], sac: [0.5, 0.55, 0.6], yon: V3(0, -1, 0), yog: 0.02, max: 20, us: 3 }, grade: { lift: [0.01, 0.012, 0.016], gain: [0.96, 1.0, 1.06], doyma: 0.75, kontrast: 1.04, vinyet: 0.45, gren: 0.03 }, bloom: { guc: 0.6, esik: 0.95 }, poz: 1.0 },
      basla() { MR.isik('isik'); },
      her: (c) => this.ibreGuncelle(c),
      sonra: { t: 9.5, cekim: 'D', renk: 0x000000, sure: 0.8, ac: 1.4 },
    };
    this.cekimler.D = {
      setler: ['calisma'], gruplar: ['masa'], yakin: 0.01, uzak: 40, fov: 32, aralik: 0.1, bokeh: 3, tau: 12, sal: 0.0015,
      yol: new KameraYolu([tel.clone().add(V3(0.32, 0.22, 0.42)), tel.clone().add(V3(0.2, 0.16, 0.3))], [tel.clone().lerp(kalem, 0.4), tel.clone().lerp(kalem, 0.5)]),
      odak: (c) => tel.clone().lerp(kalem, sstep(3, 7, c.t)),
      mood: {
        sis: { renk: [0.008, 0.01, 0.02], sac: [0.25, 0.3, 0.45], yon: B([0.3, 0.85, 0.55]), yog: 0.05, max: 20, us: 5 },
        grade: { lift: [0.006, 0.007, 0.012], gain: [0.98, 0.99, 1.04], doyma: 0.85, kontrast: 1.06, vinyet: 0.6, gren: 0.045 },
        bloom: { guc: 0.9, esik: 0.75 }, poz: 1.1,
      },
      basla() { this.c.lamba(0.35); this.c.esya(['Telefon', 'TelEkran']); },
      her: (c) => { const x = sstep(0.5, 2.5, c.t); if (this.ekranM) this.ekranM.emissiveIntensity = 0.55 * x; this.telParilti.material.opacity = 0.5 * x; },
    };
    this.adimCekim = ['A', 'A', 'B', 'C'];
    this.cikisGecisi = { renk: 0x000000, sure: 1.0, ac: 1.6 };
  }
  ibreGuncelle(c) {
    const hiza = kosinusYumusak(sstep(1.5, 6.5, c.t));
    const hedef = new THREE.Quaternion(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), e = new THREE.Euler();
    this.ibreler.forEach((b, i) => {
      e.set(Math.sin(this.zaman * 1.3 + b.f) * 0.6, Math.sin(this.zaman * 0.9 + b.f * 2) * 0.8, 0); hedef.setFromEuler(e).premultiply(b.q0);
      q.copy(hedef).slerp(new THREE.Quaternion(), hiza);
      const tit = (1 - hiza) * 0.004; m.compose(b.p.clone().add(V3(Math.sin(this.zaman * 7 + b.f) * tit, 0, 0)), q, V3(1, 1, 1));
      this.ibreIm.setMatrixAt(i, m);
    });
    this.ibreIm.instanceMatrix.needsUpdate = true;
  }
  cekimBaslat(ad, k, yon) {
    super.cekimBaslat(ad, k, yon);
    if (ad === 'C' && this.cekim) this.cekim.sonra = yon < 0;          // geri gelirken masaya otomatik geçme
  }
  canli() { for (const g of Object.values(this.gruplar)) if (g.visible) hepsiniGuncelle(g, this.zaman, this.motor.renderer, this.motor.kamera); }
}
