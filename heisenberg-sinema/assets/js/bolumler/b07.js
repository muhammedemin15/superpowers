// Bölüm 7 — Stockholm, 1932 Nobel. A: kadife kutuda jenerik altın madalya; mum ışığı, makro yörünge, odak kabartmada gezinir.
// B: Stockholm konser salonu: avizelerin altından ileri dolly, boş koltuk sıraları, pencerede kar. Çıkışta avizeler söner.
import * as THREE from 'three';
import { Bolum, B, V3 } from '../bolum.js';
import { KameraYolu, sstep, dokuYukle } from '../yardimci.js';
import { alev, toz, parilti, ortam, kabartma, yagis, hepsiniGuncelle } from '../canli.js';
import { manzara } from '../manzara.js';

export class Bolum07 extends Bolum {
  setAdlari() { return ['madalya', 'konser']; }
  async ekYukle() { this.dMad = await dokuYukle('assets/tex/ekstra/madalya.webp'); }
  kur() {
    const M = this.S.madalya, K = this.S.konser, r = this.motor.renderer;
    // ---------------- A: madalya ----------------
    const gm = this.grup('madalya');
    this.mumlar = M.meta.mumlar.map((m) => { const a = alev(B(m), { boy: 0.034, hale: 0.16 }); gm.add(a); return a; });
    const env = ortam(r, 'madalya_mum', M.meta.mumlar.map((m) => ({ yon: B(m).normalize().toArray(), renk: [26, 14, 5], boy: 4 })).concat([{ yon: [0, 1, 0.3], renk: [0.5, 0.3, 0.16], boy: 18 }]), [0.06, 0.035, 0.02]);
    const y = kabartma(this.dMad.image, null, { alt: 120, ust: 255, boy: 1024 });
    const altin = { color: new THREE.Color(1.0, 0.78, 0.42), metalness: 1, roughness: 0.22, envMap: env, envMapIntensity: 1.5 };
    const R = 0.033, KAL = 0.0024;
    const g = new THREE.CylinderGeometry(R, R, KAL, 128, 1);
    const yuz = new THREE.MeshStandardMaterial({ ...altin, map: y.renk, bumpMap: y.kab, bumpScale: 1.2, roughnessMap: null });
    this.madalya = new THREE.Mesh(g, [new THREE.MeshStandardMaterial({ ...altin, roughness: 0.3 }), yuz, yuz]);
    const mp = M.nokta('madalya'); this.madalya.position.copy(mp).add(V3(0, KAL / 2, 0)); this.madalya.rotation.y = 0.35;
    gm.add(this.madalya);
    gm.add(toz({ merkez: mp.clone().add(V3(0, 0.12, -0.3)), boyut: [1.2, 0.4, 1.0], sayi: 500, renk: [1, 0.75, 0.45], parlak: 0.35, boyutCarp: 0.35 }));
    // ---------------- B: konser ----------------
    const gk = this.grup('konser');
    const [W] = K.meta.oda;
    for (const [x, ry] of [[-7, Math.PI / 2], [W + 7, -Math.PI / 2]]) {
      const mz = manzara('kis_gece', 34, 16); mz.position.copy(B([x, 20, 9.75])); mz.rotation.y = ry; mz.userData.u.uIsik.value = 0.8;
      mz.userData.u.uGokUst.value.setRGB(0.02, 0.025, 0.05); mz.userData.u.uGokAlt.value.setRGB(0.07, 0.075, 0.1); gk.add(mz);
      // pencerelerin dışında yağan kar, salonun ışığını alır
      const kar = yagis({ tur: 'kar', sayi: 2400, alan: 4, alanZ: 30, gorus: 45, yukseklik: 12, renk: [1, 0.92, 0.8], parlak: 0.8, hiz: 0.7, ruzgar: [0, 0, 0.15] });
      kar.userData.u.uMerkez.value.copy(B([x < 0 ? -2.2 : W + 2.2, 20, 9.5]));
      const og = kar.guncelle; kar.guncelle = (t, r_) => og(t, r_, null); gk.add(kar);
    }
    for (const a of K.meta.avizeler) gk.add(parilti(B(a).add(V3(0, 0.2, 0)), { renk: [1, 0.78, 0.5], boy: 4.5, guc: 0.35 }));
    gk.add(toz({ merkez: B([W / 2, 22, 7]), boyut: [18, 10, 26], sayi: 2400, renk: [1, 0.85, 0.6], parlak: 0.28, boyutCarp: 2.2 }));

    this.cekimler.A = {
      setler: ['madalya'], gruplar: ['madalya'], yakin: 0.005, uzak: 10, fov: 30, aralik: 0.012, bokeh: 5,
      kamera: (c, k, h, o) => {
        const a = 0.9 + this.zaman * 0.07, d = 0.15 - 0.03 * sstep(0, 14, c.t), yy = 0.06 + 0.02 * Math.sin(this.zaman * 0.13);
        k.copy(mp).add(V3(Math.sin(a) * d, yy, Math.cos(a) * d)); h.copy(mp).add(V3(0, 0.004, 0));
        // odak kabartmanın üzerinde gezinir
        const f = this.zaman * 0.21; o.odak = mp.clone().add(V3(Math.sin(f) * 0.018, 0.003, Math.cos(f * 1.3) * 0.016));
      },
      mood: {
        sis: { renk: [0.02, 0.01, 0.006], sac: [0.6, 0.35, 0.15], yon: B([0, -1, -0.2]), yog: 0.12, max: 3, us: 3 },
        grade: { lift: [0.008, 0.004, 0.002], gain: [1.08, 0.98, 0.84], doyma: 1.05, kontrast: 1.1, vinyet: 0.62, gren: 0.045 },
        bloom: { guc: 1.1, esik: 0.7 }, poz: 1.15,
      },
      basla() { M.isik('mum'); },
      her: () => {
        let s = 0; for (const a of this.mumlar) s += a.guncelle(this.zaman); s /= this.mumlar.length;
        M.isik('mum', 'mum', 0, 0.92 + 0.12 * (s - 1) * 6);
        this.madalya.material[1].envMapIntensity = 1.5 * s;
      },
    };
    this.cekimler.B = {
      setler: ['konser'], gruplar: ['konser'], yakin: 0.1, uzak: 120, fov: 46, aralik: 8, bokeh: 1.4, tau: 14, sal: 0.01,
      gecis: { renk: 0x000000, sure: 0.7, ac: 1.4 },
      yol: new KameraYolu([B([W / 2 + 1.2, 33, 3.0]), B([W / 2 + 0.6, 25, 3.6]), B([W / 2, 16, 4.2])],
        [B([W / 2, 20, 5.2]), B([W / 2, 10, 4.6]), B([W / 2, 2, 4.2])]),
      mood: {
        sis: { renk: [0.06, 0.045, 0.03], sac: [0.8, 0.55, 0.3], yon: B([0, 0, -1]), yog: 0.02, max: 70, us: 3 },
        grade: { lift: [0.01, 0.008, 0.006], gain: [1.06, 1.0, 0.88], doyma: 0.95, kontrast: 1.06, vinyet: 0.5, gren: 0.04 },
        bloom: { guc: 1.0, esik: 0.8 }, poz: 1.0,
      },
      basla() { K.isik('isik'); this._son = 0; },
      her: (c, dt) => {
        if (this._son > 0) {           // çıkış: avizeler söner
          this._son = Math.min(1, this._son + dt / 1.4);
          const x = 1 - this._son;
          K.isik('isik', 'isik', 0, 0.015 + 0.985 * x * x);
          for (const p of this.gruplar.konser.children) if (p.isSprite) p.material.opacity = x;
        }
      },
    };
    this.adimCekim = ['A', 'A', 'B'];
    this.cikisGecisi = { renk: 0x000000, sure: 1.5, ac: 1.4 };
  }
  cikisAnim() { if (this.cekim?.ad === 'B') this._son = 0.0001; }
  cekimBaslat(ad, k, yon) {
    super.cekimBaslat(ad, k, yon);
    for (const p of this.gruplar.konser.children) if (p.isSprite) p.material.opacity = 1;
  }
  canli() { for (const g of Object.values(this.gruplar)) if (g.visible) hepsiniGuncelle(g, this.zaman, this.motor.renderer, this.motor.kamera); }
}
