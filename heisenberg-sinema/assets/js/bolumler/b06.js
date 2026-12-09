// Bölüm 6 — Kopenhag. A: karlı çam ormanı, sabah; yüksekten iki kayak izi boyunca kayan drone planı, uzakta iki küçük silüet,
// yumuşak kar. B: enstitü masasında dönen madeni para (dalga / nokta yüzleri dönerken karışır, durduğunda biri kalır).
// C: para dönmeye devam ederken kamera geri çekilir; masaya dönük olmayan boş sandalye, pencerede akşam alacası.
import * as THREE from 'three';
import { Bolum, B, V3 } from '../bolum.js';
import { KameraYolu, sstep, clamp, glbYukle, dokuYukle, kosinusYumusak } from '../yardimci.js';
import { yagis, toz, huzme, ortam, temasGolgesi, gokKubbe, kabartma, hepsiniGuncelle } from '../canli.js';
import { manzara } from '../manzara.js';

const PR = 0.0125, PK = 0.0021;                       // para yarıçapı, kalınlığı

/** Bir çoklu çizgiyi (Blender noktaları) zeminde ince şerit olarak çizer; ofs: yanal kaydırma */
function serit(noktalar, gen, ofs, malz) {
  const V = [], I = [], a = V3(), b = V3(), yan = V3(), yuk = V3(0, 1, 0);
  const P = noktalar.map((p) => B(p));
  for (let i = 0; i < P.length; i++) {
    a.copy(P[Math.max(0, i - 1)]); b.copy(P[Math.min(P.length - 1, i + 1)]);
    yan.copy(b).sub(a).cross(yuk).normalize();
    const m = P[i].clone().addScaledVector(yan, ofs);
    V.push(...m.clone().addScaledVector(yan, -gen / 2).toArray(), ...m.clone().addScaledVector(yan, gen / 2).toArray());
    if (i) { const k = 2 * i; I.push(k - 2, k - 1, k + 1, k - 2, k + 1, k); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I);
  const ms = new THREE.Mesh(g, malz); ms.renderOrder = 2; return ms;
}
/** Çizgi üzerinde 0..1 konum */
function cizgiNokta(P, u, h = V3()) {
  const f = clamp(u) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f));
  return h.copy(P[i]).lerp(P[i + 1], f - i);
}

export class Bolum06 extends Bolum {
  setAdlari() { return ['orman', 'enstitu']; }
  async ekYukle() {
    const [sil, dalga, nok] = await Promise.all([glbYukle('assets/models/siluet.glb'), dokuYukle('assets/tex/ekstra/para_dalga.webp'), dokuYukle('assets/tex/ekstra/para_nokta.webp')]);
    this.silGltf = sil; this.dDalga = dalga; this.dNokta = nok;
  }
  kur() {
    const O = this.S.orman, E = this.S.enstitu, r = this.motor.renderer;
    // ---------------- A: orman ----------------
    const go = this.grup('orman');
    go.add(gokKubbe({ ust: [0.32, 0.42, 0.58], ufuk: [0.82, 0.85, 0.9], alt: [0.75, 0.78, 0.84], gunes: B([-0.45, -0.62, 0.35]), gunesRenk: [2.4, 2.1, 1.7] }));
    const izMalz = new THREE.MeshBasicMaterial({ color: 0x2c3850, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    this.izP = O.meta.izler.map((iz) => iz.map((p) => B(p)));
    for (const iz of O.meta.izler) for (const o of [-0.13, 0.13]) go.add(serit(iz, 0.12, o, izMalz));
    go.add(yagis({ tur: 'kar', sayi: 5000, alan: 40, yukseklik: 22, renk: [0.95, 0.97, 1], parlak: 0.8, hiz: 1.1, ruzgar: [0.35, 0, 0.12] }));
    // iki silüet: izlerin ilerisinde, yavaşça iniyor
    const sil = this.silGltf.scene;
    sil.traverse((o) => { if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ color: 0x0d0f14 }); } });
    this.kayakcilar = [sil, sil.clone(true)];
    for (const k of this.kayakcilar) go.add(k);
    // ---------------- B/C: enstitü ----------------
    const ge = this.grup('enstitu');
    const pen = E.meta.pencere;                        // x0, x1, z0, z1 (kuzey duvarı y=D)
    const D = E.meta.oda[1];
    this.mz = manzara('kis_gunduz', 18, 10); this.mz.position.copy(B([(pen[0] + pen[1]) / 2, D + 5, 1.9])); ge.add(this.mz);
    const gy = B([0.1, -1, -0.35]).normalize();
    ge.add(huzme({ tepe: B([(pen[0] + pen[1]) / 2, D + 0.3, pen[3] - 0.2]), yon: gy, uzunluk: 4.2, yaricap: 1.1, kok: 0.9, renk: [0.75, 0.84, 1], guc: 0.06 }));
    ge.add(toz({ merkez: B([2.6, 3.2, 1.3]), boyut: [2.6, 1.8, 2.4], sayi: 900, renk: [0.85, 0.9, 1], parlak: 0.3 }));
    // para: kenar + iki yüz
    const env = ortam(r, 'enstitu_kis', [{ yon: B([0, 1, 0.45]).toArray(), renk: [9, 10, 12], boy: 6 }, { yon: [0, 1, 0], renk: [1.2, 1.2, 1.3], boy: 12 }, { yon: [0, -1, 0], renk: [0.35, 0.22, 0.12], boy: 14 }], [0.05, 0.045, 0.04]);
    const ana = { color: new THREE.Color(0.95, 0.78, 0.55), metalness: 1, roughness: 0.32, envMap: env, envMapIntensity: 1.3 };
    for (const t of [this.dDalga, this.dNokta]) { t.anisotropy = 8; }
    // dokular kabartma maskesidir: renk = parlak metal, maske → kabartma (bump) ve hafif koyulaşma; dönerken iki yüz karışır
    const yeniden = (i1, i2) => kabartma(i1, i2);
    this.yDalga = yeniden(this.dDalga.image); this.yNokta = yeniden(this.dNokta.image); this.yKaris = yeniden(this.dDalga.image, this.dNokta.image);
    const yuz = (y) => new THREE.MeshStandardMaterial({ ...ana, map: y.renk, bumpMap: y.kab, bumpScale: 0.6 });
    this.mUst = yuz(this.yDalga); this.mAlt = yuz(this.yNokta);
    const mKenar = new THREE.MeshStandardMaterial({ ...ana, roughness: 0.4 });
    const pg = new THREE.CylinderGeometry(PR, PR, PK, 96, 1);
    this.para = new THREE.Mesh(pg, [mKenar, this.mUst, this.mAlt]);
    this.paraKok = new THREE.Group(); this.paraKok.add(this.para); ge.add(this.paraKok);
    this.paraYer = E.nokta('para');
    this.paraKok.position.copy(this.paraYer);
    this.golge = temasGolgesi(PR * 5, 0.5); this.golge.position.copy(this.paraYer).add(V3(0, 0.0006, 0)); ge.add(this.golge);

    // ---------------- çekimler ----------------
    const izOrta = (y) => { const a = cizgiNokta(this.izP[0], y), b = cizgiNokta(this.izP[1], y); return a.add(b).multiplyScalar(0.5); };
    const kam = [0.04, 0.2, 0.36, 0.52].map((u) => izOrta(u).add(V3(-4, 14, 0)));
    const hed = [0.16, 0.32, 0.5, 0.68].map((u) => izOrta(u));
    this.cekimler.A = {
      setler: ['orman'], gruplar: ['orman'], yakin: 0.5, uzak: 420, fov: 42, aralik: 40, bokeh: 0.8, tau: 28, sal: 0.05,
      yol: new KameraYolu(kam, hed),
      mood: {
        sis: { renk: [0.62, 0.68, 0.78], sac: [0.9, 0.85, 0.75], yon: B([0.45, 0.62, -0.35]), yog: 0.0035, max: 400, us: 4, gok: 0.4 },
        grade: { lift: [0.01, 0.012, 0.018], gain: [0.96, 1.0, 1.06], doyma: 0.82, kontrast: 1.04, vinyet: 0.4, gren: 0.035 },
        bloom: { guc: 0.5, esik: 1.0 }, poz: 1.35,
      },
      basla() { O.isik('sabah'); },
      her: (c) => {
        for (let i = 0; i < 2; i++) {
          const u = 0.6 + 0.05 * clamp(c.t / 40) + i * 0.006;
          const p = cizgiNokta(this.izP[i], u);
          const ileri = cizgiNokta(this.izP[i], u + 0.01).sub(p);
          this.kayakcilar[i].position.copy(p);
          this.kayakcilar[i].rotation.set(0, Math.atan2(-ileri.x, -ileri.z), 0);
          this.kayakcilar[i].scale.setScalar(1.0);
        }
      },
    };
    const P = this.paraYer;
    this.cekimler.B = {
      setler: ['enstitu'], gruplar: ['enstitu'], yakin: 0.008, uzak: 30, fov: 30, aralik: 0.035, bokeh: 4, sal: 0.0006,
      gecis: { renk: 0x000000, sure: 0.6, ac: 1.0 },
      kamera: (c, k, h) => {
        const x = sstep(0, 12, c.t);
        k.copy(P).add(V3(0.085 - 0.02 * x, 0.028 + 0.004 * x, 0.12 - 0.03 * x)); h.copy(P).add(V3(0, 0.012, 0));
      },
      odak: () => this.paraKok.position.clone().add(V3(0, 0.01, 0)),
      mood: {
        sis: { renk: [0.05, 0.055, 0.065], sac: [0.45, 0.5, 0.58], yon: gy.clone().negate(), yog: 0.03, max: 20, us: 5 },
        grade: { lift: [0.008, 0.008, 0.01], gain: [1.03, 1.0, 0.96], doyma: 0.92, kontrast: 1.08, vinyet: 0.55, gren: 0.04 },
        bloom: { guc: 0.7, esik: 0.9 }, poz: 1.1,
      },
      basla(c) { E.isik('gun'); this.paraSim = c.yon < 0 ? 99 : 0; this.alacaKur(0); },
      her: (c, dt) => this.paraGuncelle(dt, true),
    };
    const sand = E.nokta('sandalye');
    this.cekimler.C = {
      setler: ['enstitu'], gruplar: ['enstitu'], yakin: 0.01, uzak: 30, fov: 34, aralik: 0.6, bokeh: 3, tau: 9, sal: 0.002,
      gecis: { renk: 0x000000, sure: 0.4, ac: 0.6 },
      yol: new KameraYolu([P.clone().add(V3(0.09, 0.04, 0.1)), P.clone().add(V3(0.5, 0.25, 0.55)), B([4.5, 0.65, 1.45])],
        [P.clone().add(V3(0, 0.01, 0)), P.clone().lerp(sand, 0.3), P.clone().lerp(sand, 0.55).add(V3(0, 0.05, 0))]),
      odak: (c) => P.clone().lerp(sand, sstep(2, 8, c.t)),
      mood: {
        sis: { renk: [0.05, 0.045, 0.06], sac: [0.55, 0.4, 0.35], yon: gy.clone().negate(), yog: 0.035, max: 20, us: 5 },
        grade: { lift: [0.01, 0.008, 0.014], gain: [1.02, 0.95, 0.96], doyma: 0.85, kontrast: 1.08, vinyet: 0.6, gren: 0.045 },
        bloom: { guc: 0.75, esik: 0.85 }, poz: 1.05,
      },
      basla() { this.paraSim = 0; },
      her: (c, dt) => { this.alacaKur(sstep(0, 9, c.t)); this.paraGuncelle(dt, false); },
    };
    this.adimCekim = ['A', 'A', 'B', 'C'];
    this.cikisGecisi = { renk: 0x000000, sure: 1.0, ac: 1.8 };
  }

  /** Pencere ışığı ve manzarayı gün → akşam alacasına götürür */
  alacaKur(x) {
    const E = this.S.enstitu, u = this.mz.userData.u;
    E.isik('gun', 'gun', 0, 1 - 0.6 * x);
    u.uGun.value = 1 - 0.75 * x; u.uIsik.value = x;
    u.uGokUst.value.setRGB(0.55 - 0.4 * x, 0.62 - 0.45 * x, 0.72 - 0.38 * x);
    u.uGokAlt.value.setRGB(0.85 - 0.2 * x, 0.86 - 0.42 * x, 0.88 - 0.55 * x);
    u.uCatiRenk.value.setRGB(0.18 - 0.15 * x, 0.17 - 0.14 * x, 0.17 - 0.13 * x);
  }

  /** Dönen para: dik dönüş → yavaşlama, yalpalama → düşüp tek yüzü gösterme (ağır çekim). surekli=false iken hep döner. */
  paraGuncelle(dt, dusur) {
    const T_DUS = 6.5;
    const s = this.paraSim; const yak = dusur && s > T_DUS - 0.8 && s < T_DUS + 0.6;
    this.paraSim += dt * (yak ? 0.25 : 1);
    const t = this.paraSim;
    const dus = dusur ? sstep(T_DUS - 1.6, T_DUS, t) : 0;                     // 0: dik, 1: yatık
    const w = dusur ? 26 * (1 - 0.8 * sstep(2, T_DUS, t)) : 26;                // açısal hız (rad/sn)
    this._aci = (this._aci ?? 0) + w * dt * (yak ? 0.25 : 1);
    const egim = Math.PI / 2 * (1 - kosinusYumusak(dus));   // dikten (π/2) yatığa (0)
    const pk = this.para;
    // para ekseni: silindir y ekseni; dik dururken eksen yatay
    pk.rotation.set(0, 0, 0);
    this.paraKok.rotation.set(0, this._aci * (1 - dus) + 0.6 * dus, 0);
    pk.rotation.x = dusur ? Math.PI - egim : egim;          // düşerken 'nokta' yüzü yukarı kalır
    const yuk = Math.sin(egim) * PR + Math.cos(egim) * PK / 2;
    this.paraKok.position.copy(this.paraYer).add(V3(0, yuk, 0));
    // dönerken iki yüz karışır; yavaşlayınca ayrılır
    const hizli = w > 12 && dus < 0.5;
    const yu = hizli ? this.yKaris : this.yDalga, ya = hizli ? this.yKaris : this.yNokta;
    if (this.mUst.map !== yu.renk) { this.mUst.map = yu.renk; this.mUst.bumpMap = yu.kab; this.mAlt.map = ya.renk; this.mAlt.bumpMap = ya.kab; }
  }
  canli() { for (const g of Object.values(this.gruplar)) if (g.visible) hepsiniGuncelle(g, this.zaman, this.motor.renderer, this.motor.kamera); }
}
