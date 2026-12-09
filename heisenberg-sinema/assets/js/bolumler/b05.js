// Bölüm 5 — Belirsizlik ilkesi. A: siyah boşlukta ışıldayan olasılık bulutu: konumu netleşince (bulut daralınca) hız yönleri
// (altın kıvılcımlar) her yöne dağılır; bulut yayılınca kıvılcımlar tek yöne hizalanır. B: ıslak gece sokağı, 1920'ler otomobili:
// önce ışık çakmasıyla donmuş "hızlı çekim", sonra "uzun pozlama": araba silikleşir, stop lambaları kırmızı iz bırakır.
// C: kesintisiz ölçek dalışı: yağmur damlası → toz zerresi → bulanık atom bulutu (küçüldükçe bulanıklık artar).
import * as THREE from 'three';
import { Bolum, B, V3 } from '../bolum.js';
import { sstep, clamp, asimptot } from '../yardimci.js';
import { nokta, parilti, yansima, toz, ortam, hepsiniGuncelle } from '../canli.js';

/** Genel parçacık bulutu: konumlar fonksiyonla, renk ve boyut; uBulanik ile yumuşar. */
function noktaBulutu(sayi, konumFn, { renk = [0.4, 0.9, 1], boyut = 0.02, parlak = 1 } = {}) {
  const pos = new Float32Array(sayi * 3), tohum = new Float32Array(sayi), v = V3();
  for (let i = 0; i < sayi; i++) { konumFn(i, v); pos.set([v.x, v.y, v.z], i * 3); tohum[i] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('tohum', new THREE.BufferAttribute(tohum, 1));
  const u = { uZaman: { value: 0 }, uOlcek: { value: innerHeight }, uHarita: { value: nokta() }, uRenk: { value: new THREE.Color(...renk) },
    uBoyut: { value: boyut }, uParlak: { value: parlak }, uYay: { value: 1 }, uTitre: { value: 0.02 }, uBulanik: { value: 0 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uZaman, uOlcek, uBoyut, uYay, uTitre, uBulanik; attribute float tohum; varying float vA;
      void main(){ vec3 p = position * uYay;
        p += uTitre * vec3(sin(uZaman * 2.1 + tohum * 61.0), sin(uZaman * 1.7 + tohum * 37.0), sin(uZaman * 2.5 + tohum * 17.0));
        vec4 mv = modelViewMatrix * vec4(p, 1.0); float b = 1.0 + uBulanik * (0.5 + tohum * 2.5);
        gl_PointSize = uBoyut * b * (0.6 + tohum * 0.8) * uOlcek / -mv.z; vA = (0.55 + 0.45 * sin(uZaman * 3.0 + tohum * 40.0)) / (b * b);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uHarita; uniform vec3 uRenk; uniform float uParlak; varying float vA;
      void main(){ gl_FragColor = vec4(uRenk * uParlak * vA * texture2D(uHarita, gl_PointCoord).a, 1.0); }`,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 6; p.userData.u = u; p.userData.taban = boyut;
  p.guncelle = (t, r) => { u.uZaman.value = t; u.uOlcek.value = r.domElement.height / 2; };
  return p;
}
const gauss = () => { let u = 0, v = 0; while (u === 0) u = Math.random(); while (v === 0) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const rastYon = (v) => v.set(gauss(), gauss(), gauss()).normalize();

/** Hız kıvılcımları: merkezden dışarı uzanan kısa ışık çizgileri; hiza=1 iken hepsi +x yönünde. */
function kivilcimlar(sayi, renk) {
  const pos = new Float32Array(sayi * 6), rast = [], ofs = [];
  for (let i = 0; i < sayi; i++) { rast.push(rastYon(V3())); ofs.push(V3(gauss(), gauss(), gauss())); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const col = new Float32Array(sayi * 6); for (let i = 0; i < sayi; i++) { col.set([...renk, 0, 0, 0], i * 6); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  l.frustumCulled = false; l.renderOrder = 7;
  const d = V3(), a = V3(), b = V3(), x = V3(1, 0, 0.15).normalize();
  l.ayarla = (t, sx, hiza) => {
    for (let i = 0; i < sayi; i++) {
      d.copy(rast[i]).lerp(x, hiza).normalize();
      const faz = (t * 0.35 + i * 0.6180339) % 1;
      a.copy(ofs[i]).multiplyScalar(sx).addScaledVector(d, faz * 1.2);
      b.copy(a).addScaledVector(d, 0.06 + 0.1 * (1 - hiza));
      pos.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6);
    }
    g.attributes.position.needsUpdate = true;
  };
  return l;
}

function hayalet(o, opak) {
  const k = o.clone(true);
  k.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = opak; m.material.depthWrite = false; } });
  return k;
}
function iz(renk, gen) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uRenk: { value: new THREE.Color(...renk) }, uGuc: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uRenk; uniform float uGuc; varying vec2 vUv;
      void main(){ float x = abs(vUv.x - 0.5) * 2.0; float a = exp(-x * x * 5.0) * smoothstep(0.0, 0.35, vUv.y); gl_FragColor = vec4(uRenk * uGuc * a, 1.0); }`,
  });
  const g = new THREE.PlaneGeometry(gen, 1); g.translate(0, 0.5, 0); g.rotateX(-Math.PI / 2);   // +y boyunca uzunluk 1 → -z (three)
  const ms = new THREE.Mesh(g, m); ms.frustumCulled = false; ms.renderOrder = 6; return ms;
}

export class Bolum05 extends Bolum {
  setAdlari() { return ['sokak']; }
  kur() {
    const S = this.S.sokak, r = this.motor.renderer;
    // ---------------- A: olasılık bulutu ----------------
    const ga = this.grup('bulut');
    this.bulut = noktaBulutu(5000, (i, v) => v.set(gauss(), gauss(), gauss()), { renk: [0.35, 0.85, 1.0], boyut: 0.035, parlak: 0.55 });
    this.cekirdek = parilti(V3(), { renk: [0.6, 0.95, 1], boy: 0.5, guc: 1.2 });
    this.kiv = kivilcimlar(260, [1.0, 0.72, 0.3]);
    ga.add(this.bulut, this.cekirdek, this.kiv);

    // ---------------- B: sokak + araba ----------------
    const gb = this.grup('sokak');
    const lambalar = S.meta.lambalar.map((l) => B(l));
    for (const l of lambalar) { gb.add(parilti(l, { renk: [1, 0.7, 0.38], boy: 0.9, guc: 0.8 })); gb.add(yansima(l, 0.0, { renk: [1, 0.62, 0.3], guc: 0.9, gen: 0.5 })); }
    gb.add(toz({ merkez: B([0, 24, 3]), boyut: [9, 5, 26], sayi: 1500, renk: [1, 0.8, 0.55], parlak: 0.25, boyutCarp: 2 }));
    const env = ortam(r, 'sokak_gece', [...[-1, 1].map((sx) => ({ yon: [sx * 0.5, 1, -0.3], renk: [14, 8, 3.5], boy: 3 })), { yon: [0, 1, 0], renk: [0.05, 0.07, 0.12], boy: 20 }], [0.006, 0.008, 0.014]);
    this.araba = S.nes.Araba;
    this.araba.traverse((m) => { if (m.isMesh) { m.material.envMap = env; m.material.envMapIntensity = 1.4; } });
    this.hayaletler = Array.from({ length: 9 }, (_, i) => hayalet(this.araba, 0.16 * (1 - i / 10)));
    for (const h of this.hayaletler) gb.add(h);
    this.izler = [];
    for (const [sx, y, z, renk] of [[-0.6, -1.97, 0.82, [3, 0.12, 0.05]], [0.6, -1.97, 0.82, [3, 0.12, 0.05]], [-0.38, 2.12, 1.05, [2.2, 1.9, 1.4]], [0.38, 2.12, 1.05, [2.2, 1.9, 1.4]]]) {
      const m = iz(renk, 0.1); m.userData.ofs = [sx, y, z]; this.izler.push(m); gb.add(m);
    }
    this.cekimler.A = {
      setler: [], gruplar: ['bulut'], yakin: 0.05, uzak: 60, fov: 35, aralik: 1.2, bokeh: 2,
      kamera: (c, k, h) => { const a = this.zaman * 0.12; k.set(Math.sin(a) * 4.2, 0.6 + Math.sin(this.zaman * 0.2) * 0.3, Math.cos(a) * 4.2); h.set(0.35, -0.1, 0); },
      mood: { sis: { yog: 0 }, grade: { lift: [0.002, 0.004, 0.008], gain: [0.95, 1.0, 1.08], doyma: 1.0, kontrast: 1.05, vinyet: 0.6, gren: 0.05 }, bloom: { guc: 1.2, esik: 0.6 }, poz: 1.0 },
      her: (c) => {
        // konum belirsizliği (sx) ile hız hizası ters yönde salınır
        const f = 0.5 + 0.5 * Math.sin(c.t * 0.55 - 1.2);
        const sx = 0.06 + 0.85 * f;
        this.bulut.userData.u.uYay.value = sx; this.bulut.userData.u.uParlak.value = 0.35 + 0.5 * (1 - f) * (1 - f) + 0.15;
        this.cekirdek.scale.setScalar(0.25 + 0.9 * (1 - f)); this.cekirdek.material.opacity = 0.3 + 0.7 * (1 - f);
        this.kiv.ayarla(this.zaman, sx * 0.5, f);
      },
    };
    this.cekimler.B = {
      setler: ['sokak'], gruplar: ['sokak'], yakin: 0.1, uzak: 120, fov: 38, aralik: 6, bokeh: 1.6, sal: 0.0015,
      gecis: { renk: 0x000000, sure: 0.6, ac: 1.0 },
      kamera: (c, k, h) => { k.copy(B([4.3, 8.5, 1.5])); h.copy(B([-0.6, 30, 1.7])); },
      odak: () => this.araba.position.clone().add(V3(0, 1, 0)),
      mood: {
        sis: { renk: [0.012, 0.014, 0.022], sac: [0.5, 0.32, 0.16], yon: B([0, -1, -0.4]), yog: 0.028, max: 80, us: 4 },
        grade: { lift: [0.006, 0.008, 0.014], gain: [1.05, 0.98, 0.92], doyma: 0.92, kontrast: 1.1, vinyet: 0.55, gren: 0.05 },
        bloom: { guc: 1.1, esik: 0.75 }, poz: 1.25,
      },
      basla(c) { S.isik('gece'); S.nes.Araba.visible = true; this.flas = c.yon < 0 ? 2 : 0; this.flasT = -9; },
      her: (c) => this.sokakGuncelle(c),
    };
    // ---------------- C: ölçek dalışı ----------------
    const gc = this.grup('dalis');
    this.dalis = new THREE.Group(); gc.add(this.dalis);
    const k0 = new THREE.Group(), k1 = new THREE.Group(), k2 = new THREE.Group();
    this.katlar = [[k0, 1], [k1, 1 / 40], [k2, 1 / 1600]];
    for (const [g, s] of this.katlar) { g.scale.setScalar(s); this.dalis.add(g); }
    const damlaEnv = ortam(r, 'damla', [{ yon: [-0.6, 0.5, -0.6], renk: [30, 16, 6], boy: 3 }, { yon: [0.7, 0.3, -0.5], renk: [18, 10, 4], boy: 2 }, { yon: [0, 1, 0], renk: [0.3, 0.4, 0.7], boy: 18 }], [0.01, 0.012, 0.02]);
    this.damla = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.MeshPhysicalMaterial({
      color: 0xffffff, roughness: 0.02, transmission: 1, thickness: 1.5, ior: 1.33, envMap: damlaEnv, envMapIntensity: 1.6, transparent: true, specularIntensity: 1 }));
    this.damla.scale.set(1, 1.12, 1);
    k0.add(this.damla);
    for (let i = 0; i < 14; i++) k0.add(parilti(V3((Math.random() - 0.5) * 30, (Math.random() - 0.3) * 12, -12 - Math.random() * 20), { renk: [1, 0.66, 0.32], boy: 2 + Math.random() * 3, guc: 0.5 }));
    // toz zerresi: düzensiz, lifli bir küme
    k1.add(noktaBulutu(2600, (i, v) => { rastYon(v).multiplyScalar(0.55 + 0.35 * Math.pow(Math.random(), 0.5)); v.x *= 1.4; v.y *= 0.8; }, { renk: [1, 0.82, 0.55], boyut: 0.05, parlak: 0.35 }));
    k1.add(noktaBulutu(500, (i, v) => rastYon(v).multiplyScalar(1 + Math.random() * 4), { renk: [0.9, 0.85, 0.75], boyut: 0.03, parlak: 0.15 }));
    // atom: çekirdek + iki loblu (p) ve küresel (s) olasılık bulutu
    k2.add(parilti(V3(), { renk: [1, 0.85, 0.6], boy: 0.08, guc: 2 }));
    k2.add(noktaBulutu(5000, (i, v) => {
      if (i % 3 === 0) { rastYon(v).multiplyScalar(Math.abs(gauss()) * 0.35); return; }
      const r_ = -Math.log(Math.random() * Math.random()) * 0.18, th = Math.acos(2 * Math.random() - 1), cz = Math.cos(th);
      if (Math.random() > cz * cz) { v.set(0, 0, 0); rastYon(v).multiplyScalar(r_ * 0.3); return; }
      const ph = Math.random() * 6.283; v.set(Math.sin(th) * Math.cos(ph), cz, Math.sin(th) * Math.sin(ph)).multiplyScalar(r_ * 2.2);
    }, { renk: [0.35, 0.8, 1], boyut: 0.03, parlak: 0.45 }));
    this.atomBulut = k2.children[1];
    this.cekimler.C = {
      setler: [], gruplar: ['dalis'], yakin: 0.01, uzak: 200, fov: 34, aralik: 0.8, bokeh: 1.5,
      gecis: { renk: 0x000000, sure: 0.5, ac: 0.8 },
      kamera: (c, k, h, o) => {
        const p = Math.log(1600) * asimptot(Math.max(0, c.t - 0.8), 3.4);        // ölçek dalışı (logaritmik ilerleme)
        const sc = Math.exp(p); this.dalis.scale.setScalar(sc);
        const a = this.zaman * 0.08; k.set(Math.sin(a) * 3.2, 0.3, Math.cos(a) * 3.2); h.set(0, 0, 0);
        for (const [g, s] of this.katlar) {
          const g_ = sc * s; g.visible = g_ > 0.012 && g_ < 25;
          for (const ch of g.children) if (ch.userData.u) { ch.userData.u.uBoyut.value = ch.userData.taban * g_; ch.userData.u.uTitre.value = 0.02 * g_; }
        }
        // derinleştikçe bulanıklık
        const bul = clamp(p / Math.log(1600));
        o.bokeh = 1.2 + 3.5 * bul; o.aralik = 1.2 - 0.6 * bul;
        this.atomBulut.userData.u.uBulanik.value = 1.5 * bul;
        this.damla.material.opacity = 1 - sstep(4, 12, sc);
      },
      mood: { sis: { yog: 0 }, grade: { lift: [0.004, 0.006, 0.012], gain: [0.98, 1.0, 1.06], doyma: 1.0, kontrast: 1.05, vinyet: 0.6, gren: 0.05 }, bloom: { guc: 1.2, esik: 0.6 }, poz: 1.1 },
    };
    this.adimCekim = ['A', 'A', 'B', 'C'];
    this.cikisGecisi = { renk: 0xffffff, sure: 0.8, ac: 1.6 };
  }

  sokakGuncelle(c) {
    const M = this.motor, t = c.t;
    // 0–3,5 sn: hızlı çekim (donmuş araba, ışık çakması); sonra uzun pozlama
    // ışık çakması: pozlama kısa süre sıçrar (deklanşör yerine)
    if (this.flas === 0 && t > 0.6) { this.flas = 1; this.flasT = t; }
    const uzun = t > 3.8;
    if (uzun && this.flas === 1) { this.flas = 2; this.flasT = t; }
    M.pozlama = 1.25 * (1 + 7 * Math.exp(-Math.max(0, t - (this.flasT ?? -9)) * 9));
    let y;
    if (!uzun) y = 20;
    else { const u = ((t - 3.8) % 7) / 7; y = 14 + 34 * u; }
    this.araba.position.set(0.6, 0, -y);
    const opak = uzun ? 0.5 : 1;
    this.araba.traverse((m) => { if (m.isMesh) { m.material.transparent = uzun; m.material.opacity = opak; m.material.depthWrite = !uzun; } });
    this.hayaletler.forEach((h, i) => { h.visible = uzun; h.position.set(0.6, 0, -(y - (i + 1) * 0.55)); });
    const bas = 14;
    for (const m of this.izler) {
      const [sx, yy, z] = m.userData.ofs; const uz = uzun ? Math.max(0.01, y - bas) : 0.01;
      m.position.copy(B([0.6 + sx, bas + yy, z])); m.scale.set(1, 1, uz); m.material.uniforms.uGuc.value = uzun ? 1 : 0;
    }
  }
  cekimBaslat(ad, k, yon) {
    super.cekimBaslat(ad, k, yon);
    if (ad !== 'B' && this.S?.sokak) this.S.sokak.nes.Araba.visible = false;
  }
  canli() { for (const g of Object.values(this.gruplar)) if (g.visible) hepsiniGuncelle(g, this.zaman, this.motor.renderer, this.motor.kamera); }
}
