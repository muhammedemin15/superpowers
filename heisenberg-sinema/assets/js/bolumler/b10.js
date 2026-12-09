// Bölüm 10 — Farm Hall, Ağustos 1945. A: gece, kırmızı tuğla Georgian malikâne; kamera cephe boyunca kayar, ışıklı bir pencereye
// yaklaşır; eşleşen kayma ile içeride duvar boyunca devam eder: kalkık duvar kâğıdının ardında gizli mikrofon kablosu.
// B: lambalı radyonun frekans ışığı parlar; masada titreşen çay fincanı; radyodan koltuğun koluna rack-focus. Çıkışta radyo söner.
import * as THREE from 'three';
import { Bolum, B, V3 } from '../bolum.js';
import { KameraYolu, sstep, kosinusYumusak } from '../yardimci.js';
import { toz, parilti, ortam, gokKubbe, hepsiniGuncelle } from '../canli.js';

export class Bolum10 extends Bolum {
  setAdlari() { return ['malikane', 'farmhall']; }
  kur() {
    const M = this.S.malikane, F = this.S.farmhall, r = this.motor.renderer;
    const [W, , H] = M.meta.govde;
    // ---------------- A: dış cephe ----------------
    const gd = this.grup('dis');
    gd.add(gokKubbe({ ust: [0.004, 0.006, 0.016], ufuk: [0.025, 0.035, 0.06], alt: [0.004, 0.005, 0.007], gunes: B([0.35, 0.9, 0.4]), gunesRenk: [0.6, 0.65, 0.8] }));
    for (const p of M.meta.isikli) gd.add(parilti(B(p).add(V3(0, 0, 0.1)), { renk: [1, 0.62, 0.3], boy: 2.4, guc: 0.28 }));
    gd.add(toz({ merkez: B([W / 2, -8, 3]), boyut: [30, 6, 14], sayi: 1200, renk: [0.6, 0.7, 0.9], parlak: 0.12, boyutCarp: 3 }));
    // ışıklı pencerelerden birini hedef al (merkeze en yakın üst kat)
    const hedefPen = M.meta.isikli.reduce((a, b) => (Math.abs(b[0] - W / 2) + (b[2] > 4 ? 0 : 3) < Math.abs(a[0] - W / 2) + (a[2] > 4 ? 0 : 3) ? b : a));
    const hp = B(hedefPen);
    // ---------------- A2 / B: Farm Hall içi ----------------
    const gi = this.grup('ic');
    const env = ortam(r, 'farmhall', [{ yon: [0.6, 0.6, -0.4], renk: [8, 4.5, 2], boy: 2 }, { yon: [0.2, 0.1, 0.2], renk: [2.5, 1.2, 0.4], boy: 1 }], [0.01, 0.008, 0.007]);
    for (const n of ['Tabak', 'Fincan', 'Cay', 'KagitSerit', 'Kablo', 'RadyoKadran']) F.nes[n]?.traverse((m) => { if (m.isMesh) { m.material.envMap = env; m.material.envMapIntensity = 1; } });
    this.kadran = F.nes.RadyoKadran; this.kadranM = null; this.kadran?.traverse((m) => { if (m.isMesh) this.kadranM = m.material; });
    if (this.kadranM) { this.kadranM.emissive = new THREE.Color(1, 0.5, 0.15); this.kadranM.emissiveIntensity = 0; }
    this.radyoParilti = parilti(F.nokta('radyo').add(V3(0, 0, 0.02)), { renk: [1, 0.55, 0.2], boy: 0.13, guc: 0.7 }); gi.add(this.radyoParilti);
    this.radyoIsik = new THREE.PointLight(0xff9040, 0, 2.5, 2); this.radyoIsik.position.copy(F.nokta('radyo')).add(V3(0, 0.05, 0.25)); gi.add(this.radyoIsik);
    gi.add(parilti(F.nokta('lamba'), { renk: [1, 0.66, 0.36], boy: 0.9, guc: 0.5 }));
    gi.add(toz({ merkez: F.nokta('radyo').add(V3(-0.4, 0.5, 0.3)), boyut: [2, 1.2, 1.6], sayi: 700, renk: [1, 0.7, 0.4], parlak: 0.3, kaynak: F.nokta('lamba') }));
    this.titreyen = ['Tabak', 'Fincan', 'Cay'].map((n) => F.nes[n]).filter(Boolean);
    // kalkık duvar kâğıdı şeridi: sol dikey kenarından menteşe gibi odaya doğru açılır
    this.serit = null;
    if (F.nes.KagitSerit) {
      const piv = new THREE.Group(); piv.position.copy(B([F.meta.oda[0] - 0.03, 1.55, 1.7])); F.kok.add(piv);
      F.kok.updateMatrixWorld(true); piv.updateMatrixWorld(true); piv.attach(F.nes.KagitSerit); this.serit = piv;
    }
    const kablo = F.nokta('kablo');
    // A2: duvar boyunca sıyıran sıcak ışık; kalkık şerit ve kablo gölge düşürsün
    this.siyiran = new THREE.SpotLight(0xffa860, 0, 4, 0.5, 0.6, 1.6);
    this.siyiran.position.copy(kablo).add(V3(-0.22, 0.55, -1.4)); this.siyiran.target.position.copy(kablo).add(V3(0, -0.15, 0.2));
    gi.add(this.siyiran, this.siyiran.target);

    this.cekimler.A = {
      setler: ['malikane'], gruplar: ['dis'], yakin: 0.2, uzak: 200, fov: 38, aralik: 10, bokeh: 1.4, tau: 14, sal: 0.01, ilkAdim: 0,
      yollar: [
        new KameraYolu([B([1, -19, 2.4]), B([7, -18, 2.6]), B([12, -17, 2.8])], [B([6, 0, 4.2]), B([11, 0, 4.4]), B([15, 0, 4.6])]),
        new KameraYolu([B([12, -16, 3.2]), B([hedefPen[0] - 0.6, -6, hedefPen[2] + 0.2]), B([hedefPen[0], -1.4, hedefPen[2]])], [B([15, 0, 4.6]), hp.clone(), hp.clone().add(V3(0, 0, -1))]),
      ],
      gecisSure: 3,
      mood: {
        sis: { renk: [0.01, 0.014, 0.024], sac: [0.25, 0.25, 0.3], yon: B([0.3, 0.8, -0.5]), yog: 0.012, max: 160, us: 4 },
        grade: { lift: [0.004, 0.006, 0.014], gain: [1.0, 0.98, 1.06], doyma: 0.85, kontrast: 1.08, vinyet: 0.6, gren: 0.05 },
        bloom: { guc: 1.0, esik: 0.8 }, poz: 1.35,
      },
      basla() { M.isik('gece'); this._icGecti = false; },
      her: (c) => {
        // ikinci adım: pencereye yaklaşınca içeriye eşleşen geçiş
        if (c.adim >= 1 && !this._icGecti && c.t - (c.adimT ?? 0) > 4.2) { this._icGecti = true; this.otomatik({ cekim: 'A2', renk: 0x3a1c0a, sure: 0.45, ac: 0.9 }); }
      },
    };
    this.cekimler.A2 = {
      setler: ['farmhall'], gruplar: ['ic'], yakin: 0.01, uzak: 30, fov: 36, aralik: 0.25, bokeh: 3, tau: 7, sal: 0.002,
      yol: new KameraYolu([kablo.clone().add(V3(-1.1, 0.15, 1.3)), kablo.clone().add(V3(-0.85, 0.08, 0.75)), kablo.clone().add(V3(-0.62, 0.02, 0.38))],
        [kablo.clone().add(V3(0, 0.2, 0.7)), kablo.clone().add(V3(0, 0.05, 0.25)), kablo.clone().add(V3(0, -0.05, 0.05))]),
      odak: () => kablo,
      mood: {
        sis: { renk: [0.02, 0.014, 0.01], sac: [0.5, 0.32, 0.16], yon: B([0, 0, -1]), yog: 0.04, max: 20, us: 4 },
        grade: { lift: [0.008, 0.006, 0.004], gain: [1.06, 0.98, 0.88], doyma: 0.88, kontrast: 1.08, vinyet: 0.62, gren: 0.05 },
        bloom: { guc: 0.8, esik: 0.85 }, poz: 2.0,
      },
      basla() { F.isik('gece', 'gece', 0, 2.2); this.kadranYak(0.3); this.siyiran.intensity = 0; },
      her: (c) => {
        if (this.serit) this.serit.rotation.y = 0.55 * sstep(0.5, 3.5, c.t);
        this.siyiran.intensity = 6 * sstep(0, 1.2, c.t) * (0.92 + 0.08 * Math.sin(this.zaman * 9) * Math.sin(this.zaman * 3.1));
      },
    };
    const radyo = F.nokta('radyo'), kol = F.nokta('koltuk_kol');
    this.cekimler.B = {
      setler: ['farmhall'], gruplar: ['ic'], yakin: 0.01, uzak: 30, fov: 32, aralik: 0.2, bokeh: 2.6, sal: 0.0015,
      gecis: { renk: 0x000000, sure: 0.6, ac: 1.0 },
      kamera: (c, k, h, o) => {
        const x = sstep(0, 12, c.t);
        k.copy(radyo).add(V3(-1.3 + 0.55 * x, 0.12 - 0.02 * x, 0.9 - 0.35 * x)); h.copy(radyo).lerp(kol, 0.25 * sstep(6, 10, c.t));
        o.odak = radyo.clone().lerp(kol, kosinusYumusak(sstep(6.5, 9, c.t)));
      },
      mood: {
        sis: { renk: [0.012, 0.007, 0.004], sac: [0.6, 0.32, 0.12], yon: B([0, 0, -1]), yog: 0.05, max: 20, us: 4 },
        grade: { lift: [0.006, 0.004, 0.002], gain: [1.1, 0.96, 0.8], doyma: 0.95, kontrast: 1.1, vinyet: 0.68, gren: 0.055 },
        bloom: { guc: 1.0, esik: 0.75 }, poz: 1.2,
      },
      basla() { F.isik('gece', 'gece', 0, 0.55); this._son = 0; this.siyiran.intensity = 0; if (this.serit) this.serit.rotation.y = 0.55; },
      her: (c, dt) => {
        let parlak = 0.75 + 0.25 * Math.sin(this.zaman * 7) * Math.sin(this.zaman * 2.3);
        if (this._son > 0) { this._son = Math.min(1, this._son + dt / 1.2); parlak *= 1 - this._son; }
        this.kadranYak(parlak * sstep(0, 1.5, c.t));
        // fincan titrer (radyodan gelen ses ve sarsıntı)
        const tit = 0.0009 * sstep(2, 4, c.t);
        for (const o of this.titreyen) o.position.set(Math.sin(this.zaman * 61) * tit, Math.abs(Math.sin(this.zaman * 47)) * tit * 0.5, Math.cos(this.zaman * 53) * tit);
      },
    };
    this.adimCekim = ['A', 'A', 'B'];
    this.cikisGecisi = { renk: 0x000000, sure: 1.3, ac: 1.4 };
  }
  kadranYak(x) {
    if (this.kadranM) this.kadranM.emissiveIntensity = 3.5 * x;
    this.radyoParilti.material.opacity = x; this.radyoIsik.intensity = 0.8 * x;
  }
  cikisAnim() { if (this.cekim?.ad === 'B') this._son = 0.0001; }
  canli() { for (const g of Object.values(this.gruplar)) if (g.visible) hepsiniGuncelle(g, this.zaman, this.motor.renderer, this.motor.kamera); }
}
