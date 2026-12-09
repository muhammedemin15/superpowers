// Bölüm 9 — Kopenhag'da bir yürüyüş, 1941. A: sonbahar akşamı, gaz lambalı park yolu; iki silüet yan yana yürür, aralarındaki
// mesafe giderek açılır (arkadan uzun odak). B: 1. bölümün masası: pulsuz zarf, el yazısı mektup; zaman atlaması (gün/gece
// ışığı akar, toz birikir, kâğıt sararır). C: ıslak yapraklarda iki ayak izi dizisi sise doğru ayrılır ve kaybolur.
import * as THREE from 'three';
import { Bolum, B, V3 } from '../bolum.js';
import { KameraYolu, sstep, clamp, glbYukle, dokuYukle } from '../yardimci.js';
import { yagis, toz, parilti, ortam, nokta, hepsiniGuncelle } from '../canli.js';
import { calismaCanli } from './calisma_ortak.js';

/** Masa yüzeyine zamanla biriken toz: eşik altında kalan noktalar görünür olur */
function birikenToz(merkez, gen, der, sayi = 4000) {
  const pos = new Float32Array(sayi * 3), tohum = new Float32Array(sayi);
  for (let i = 0; i < sayi; i++) { pos.set([merkez.x + (Math.random() - 0.5) * gen, merkez.y, merkez.z + (Math.random() - 0.5) * der], i * 3); tohum[i] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('tohum', new THREE.BufferAttribute(tohum, 1));
  const u = { uBirikim: { value: 0 }, uOlcek: { value: innerHeight }, uHarita: { value: nokta() } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `uniform float uBirikim, uOlcek; attribute float tohum; varying float vA;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vA = smoothstep(tohum, tohum + 0.05, uBirikim);
        gl_PointSize = (0.0025 + tohum * 0.003) * uOlcek / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uHarita; varying float vA;
      void main(){ float a = texture2D(uHarita, gl_PointCoord).a * vA * 0.55; gl_FragColor = vec4(vec3(0.62, 0.58, 0.52) * 0.35, a); }`,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 5; p.userData.u = u;
  p.guncelle = (t, r) => { u.uOlcek.value = r.domElement.height / 2; };
  return p;
}

export class Bolum09 extends Bolum {
  setAdlari() { return ['park', 'calisma']; }
  async ekYukle() {
    const [sil, ayak] = await Promise.all([glbYukle('assets/models/siluet.glb'), dokuYukle('assets/tex/ekstra/ayakizi.webp')]);
    this.silGltf = sil; this.dAyak = ayak;
  }
  kur() {
    const P = this.S.park, r = this.motor.renderer;
    const yol = P.meta.yol.map((p) => B(p));                         // yol[i]: Blender y = i - 6
    const yolNokta = (by, yan = 0) => {
      const f = clamp(by + 6, 0, yol.length - 1.001), i = Math.floor(f);
      const p = yol[i].clone().lerp(yol[i + 1], f - i);
      const ileri = yol[Math.min(yol.length - 1, i + 1)].clone().sub(yol[i]).normalize();
      return p.add(V3(-ileri.z, 0, ileri.x).multiplyScalar(-yan));    // yan>0: yolun sağı (Blender +x)
    };
    this.yolNokta = yolNokta;
    // ---------------- A: park ----------------
    const gp = this.grup('park');
    for (const l of P.meta.lambalar) gp.add(parilti(B(l), { renk: [1, 0.7, 0.38], boy: 1.1, guc: 0.7 }));
    const yaprak = yagis({ tur: 'kar', sayi: 1600, alan: 26, yukseklik: 12, renk: [0.85, 0.45, 0.16], parlak: 0.45, hiz: 0.55, ruzgar: [0.5, 0, 0.2] });
    gp.add(yaprak);
    gp.add(toz({ merkez: B([0, 22, 3]), boyut: [16, 5, 30], sayi: 1400, renk: [0.6, 0.85, 0.8], parlak: 0.2, boyutCarp: 2.5 }));
    const sil = this.silGltf.scene;
    sil.traverse((o) => { if (o.isMesh) o.material = new THREE.MeshBasicMaterial({ color: 0x07090a }); });
    this.yuruyen = [sil, sil.clone(true)]; for (const s of this.yuruyen) gp.add(s);
    // ---------------- C: ayak izleri (aynı park, yere yakın) ----------------
    const gi = this.grup('izler');
    gi.add(toz({ merkez: B([0, 14, 1]), boyut: [8, 2, 14], sayi: 900, renk: [0.6, 0.85, 0.8], parlak: 0.18, boyutCarp: 1.5 }));
    gi.add(yagis({ tur: 'kar', sayi: 700, alan: 16, yukseklik: 8, renk: [0.8, 0.42, 0.15], parlak: 0.35, hiz: 0.45, ruzgar: [0.4, 0, 0.1] }));
    const izMalz = new THREE.MeshBasicMaterial({ map: this.dAyak, transparent: true, depthWrite: false, color: 0x1c1a17, opacity: 0.9, polygonOffset: true, polygonOffsetFactor: -2 });
    const izG = new THREE.PlaneGeometry(0.13, 0.27); izG.rotateX(-Math.PI / 2);
    for (const [kol, yon] of [[0, -1], [1, 1]]) {
      for (let k = 0; k < 34; k++) {
        const by = 4.2 + k * 0.38;
        const ayr = yon * (0.16 + 1.35 * sstep(1, 10, by - 4.2));
        const sag = (k % 2 ? 1 : -1) * 0.1;
        const p = yolNokta(by, ayr + sag);
        const m = new THREE.Mesh(izG, izMalz); m.position.copy(p).add(V3(0, 0.025, 0));
        const p2 = yolNokta(by + 0.38, yon * (0.16 + 1.35 * sstep(1, 10, by + 0.38 - 4.2)));
        m.rotation.y = Math.atan2(-(p2.x - p.x), -(p2.z - p.z)); m.renderOrder = 3; gi.add(m);
        void kol;
      }
    }
    // ---------------- B: masa (çalışma odası) ----------------
    this.c = calismaCanli(this, { tur: 'gece', grup: 'masa' });
    const Cs = this.S.calisma, gm = this.gruplar.masa;
    const envM = ortam(r, 'calisma_lamba', [{ yon: [0.5, 0.9, -0.3], renk: [10, 6, 3], boy: 2 }, { yon: [-0.2, 0.5, -1], renk: [0.6, 0.8, 1.4], boy: 4 }], [0.02, 0.016, 0.012]);
    this.kagitlar = [];
    for (const n of ['Mektup', 'Zarf']) { const o = Cs.nes[n]; o?.traverse((m) => { if (m.isMesh) { m.material.envMap = envM; m.material.envMapIntensity = 2.6; this.kagitlar.push(m.material); } }); }
    for (const m of this.kagitlar) m.userData.ilk = m.color.clone();
    const mk = Cs.nokta('mektup');
    this.birikim = birikenToz(mk.clone().add(V3(0.25, 0.0022, -0.1)), 1.5, 0.7); gm.add(this.birikim);

    this.cekimler.A = {
      setler: ['park'], gruplar: ['park'], yakin: 0.1, uzak: 120, fov: 17, aralik: 4, bokeh: 1.8, sal: 0.006,
      kamera: (c, k, h) => {
        const geri = 2.5 * sstep(4, 30, c.t + (c.adim >= 1 ? 6 : 0));
        k.copy(yolNokta(9 - geri, 0.2)).add(V3(0, 1.62, 0)); h.copy(yolNokta(26, 0)).add(V3(0, 1.2, 0));
      },
      odak: () => this.yuruyen[0].position.clone().add(V3(0, 1, 0)),
      mood: {
        sis: { renk: [0.012, 0.024, 0.026], sac: [0.5, 0.32, 0.15], yon: B([0, -1, -0.3]), yog: 0.022, max: 90, us: 4 },
        grade: { lift: [0.006, 0.012, 0.012], gain: [1.06, 0.98, 0.9], doyma: 0.85, kontrast: 1.1, vinyet: 0.6, gren: 0.05 },
        bloom: { guc: 1.0, esik: 0.8 }, poz: 1.2,
      },
      basla() { P.isik('aksam'); },
      her: (c) => {
        const t = c.t + (c.adim >= 1 ? 6 : 0);
        for (let i = 0; i < 2; i++) {
          const ay = 0.32 + 1.1 * sstep(2, 26, t);                    // aradaki mesafe açılır
          const by = 15 + t * (0.42 - i * 0.05);
          const p = yolNokta(by, (i ? 1 : -1) * ay);
          const s = this.yuruyen[i]; s.position.copy(p).add(V3(0, Math.abs(Math.sin(t * 3.4 + i)) * 0.025, 0));
          const ileri = yolNokta(by + 1, (i ? 1 : -1) * ay).sub(p);
          s.rotation.set(0, Math.atan2(ileri.x, ileri.z) + Math.PI, Math.sin(t * 3.4 + i) * 0.02);
        }
      },
    };
    this.cekimler.B = {
      setler: ['calisma'], gruplar: ['masa'], yakin: 0.01, uzak: 40, fov: 34, aralik: 0.15, bokeh: 2.5, sal: 0.001,
      gecis: { renk: 0x000000, sure: 0.7, ac: 1.2 },
      kamera: (c, k, h) => {
        const a = 0.3 + this.zaman * 0.025;
        k.copy(mk).add(V3(Math.sin(a) * 0.1, 0.98 - 0.12 * sstep(0, 14, c.t), Math.cos(a) * 0.1)); h.copy(mk).add(V3(0.05, 0, -0.02));
      },
      odak: () => mk,
      mood: {
        sis: { renk: [0.02, 0.016, 0.012], sac: [0.5, 0.35, 0.2], yon: B([0.3, 0.85, 0.55]), yog: 0.04, max: 20, us: 5 },
        grade: { lift: [0.01, 0.008, 0.005], gain: [1.06, 0.98, 0.86], doyma: 0.78, kontrast: 1.06, vinyet: 0.62, gren: 0.05 },
        bloom: { guc: 0.8, esik: 0.85 }, poz: 1.15,
      },
      basla() { this.c.esya(['Mektup', 'Zarf']); },
      her: (c) => {
        // zaman atlaması: ışık gün/gece akar, toz birikir, kâğıt sararır
        const x = sstep(0, 16, c.t);
        this.c.lamba(0.5 + 0.5 * Math.sin(c.t * 2.6));
        this.birikim.userData.u.uBirikim.value = x;
        const sari = new THREE.Color(0.86, 0.72, 0.48);
        for (const m of this.kagitlar) m.color.copy(m.userData.ilk).lerp(sari.clone().multiply(m.userData.ilk), x * 0.85);
        this.c.tz.userData.u.uParlak.value = 0.55 + 0.4 * Math.sin(c.t * 2.6 + 1);
      },
    };
    this.cekimler.C = {
      setler: ['park'], gruplar: ['izler'], yakin: 0.03, uzak: 60, fov: 38, aralik: 1.5, bokeh: 2.2, tau: 11, sal: 0.005,
      gecis: { renk: 0x8fa3a0, sure: 0.8, ac: 1.4 },
      yol: new KameraYolu([yolNokta(2.6, 0).add(V3(0, 0.45, 0)), yolNokta(6, 0).add(V3(0, 0.55, 0)), yolNokta(10, 0).add(V3(0, 0.7, 0))],
        [yolNokta(6, 0), yolNokta(11, 0), yolNokta(18, 0)]),
      mood: {
        sis: { renk: [0.05, 0.07, 0.07], sac: [0.2, 0.22, 0.2], yon: B([0, -1, -0.3]), yog: 0.07, max: 40, us: 3 },
        grade: { lift: [0.02, 0.028, 0.028], gain: [0.95, 1.0, 1.0], doyma: 0.6, kontrast: 1.04, vinyet: 0.5, gren: 0.05 },
        bloom: { guc: 0.6, esik: 0.9 }, poz: 1.1,
      },
      basla() { P.isik('aksam', 'aksam', 0, 0.6); },
    };
    this.adimCekim = ['A', 'A', 'B', 'C'];
    this.cikisGecisi = { renk: 0x10181a, sure: 1.2, ac: 1.6 };
  }
  canli() { for (const g of Object.values(this.gruplar)) if (g.visible) hepsiniGuncelle(g, this.zaman, this.motor.renderer, this.motor.kamera); }
}
