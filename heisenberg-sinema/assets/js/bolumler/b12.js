// Bölüm 12 — Kapanış, 1 Şubat 1976 · Münih. Kış gecesi, kar. Aynı çalışma masası; lamba son kez yanar, huzmede toz.
// Son cümlede kamera pencereye kayar, ardından karlı gökyüzüne doğru yükselir.
import * as THREE from 'three';
import { Bolum, B, V3 } from '../bolum.js';
import { KameraYolu, sstep, kosinusYumusak } from '../yardimci.js';
import { yagis, gokKubbe, hepsiniGuncelle } from '../canli.js';
import { calismaCanli } from './calisma_ortak.js';
import { manzara } from '../manzara.js';

export class Bolum12 extends Bolum {
  setAdlari() { return ['calisma']; }
  kur() {
    this.c = calismaCanli(this, { tur: 'kis_gece', grup: 'oda' });
    const S = this.S.calisma, go = this.gruplar.oda;
    // pencerenin dışında yağan kar (kameraya değil pencereye bağlı)
    const kar = yagis({ tur: 'kar', sayi: 2600, alan: 10, alanZ: 8, gorus: 12, yukseklik: 8, renk: [0.85, 0.9, 1], parlak: 0.9, hiz: 0.6, ruzgar: [0.25, 0, 0.05] });
    kar.userData.u.uMerkez.value.copy(B([2.2, 9.0, 1.8]));
    const og = kar.guncelle; kar.guncelle = (t, r) => og(t, r, null);
    go.add(kar);
    // ---------------- B: karlı gökyüzü ----------------
    const gg = this.grup('gok');
    gg.add(gokKubbe({ ust: [0.003, 0.005, 0.014], ufuk: [0.035, 0.045, 0.07], alt: [0.01, 0.012, 0.02] }));
    const mz = manzara('kis_gece', 60, 24); mz.position.set(0, 4, -26); gg.add(mz); this.mzB = mz;
    gg.add(yagis({ tur: 'kar', sayi: 7000, alan: 22, yukseklik: 16, renk: [0.85, 0.9, 1], parlak: 0.9, hiz: 0.8, ruzgar: [0.3, 0, 0.1] }));

    const kalem = S.nokta('kalem'), pen = S.nokta('pencere');
    this.cekimler.A = {
      setler: ['calisma'], gruplar: ['oda'], yakin: 0.02, uzak: 40, fov: 38, aralik: 0.25, bokeh: 3, tau: 12, sal: 0.002, gecisSure: 3,
      yollar: [
        new KameraYolu([B([1.45, 3.05, 1.12]), B([1.62, 3.25, 1.06])], [B([2.4, 4.15, 0.88]), B([2.35, 4.05, 0.84])]),
        new KameraYolu([B([1.7, 3.35, 1.1]), B([2.0, 3.95, 1.4]), B([2.15, 4.3, 1.62])], [B([2.3, 4.6, 1.3]), pen.clone(), pen.clone().add(V3(0, 0.6, -2))]),
      ],
      odak: (c) => (c.adim >= 1 ? pen : kalem),
      mood: {
        sis: { renk: [0.008, 0.011, 0.024], sac: [0.3, 0.3, 0.42], yon: B([0.3, 0.85, 0.55]), yog: 0.07, max: 30, us: 5 },
        grade: { lift: [0.006, 0.008, 0.016], gain: [0.98, 0.98, 1.06], doyma: 0.8, kontrast: 1.08, vinyet: 0.62, gren: 0.045 },
        bloom: { guc: 0.95, esik: 0.8 }, poz: 1.1,
      },
      basla(c) { this.c.esya([]); this._yan = c.yon < 0 ? 1 : 0; this._gokGecti = false; },
      her: (c, dt) => {
        // lamba son kez yanar
        if (c.t > 1.4) this._yan = Math.min(1, this._yan + dt / 1.6);
        this.c.lamba(kosinusYumusak(this._yan));
        if (c.adim >= 1 && !this._gokGecti && c.t - (c.adimT ?? 0) > 6.5) { this._gokGecti = true; this.otomatik({ cekim: 'B', renk: 0x0a1020, sure: 1.0, ac: 1.6 }); }
      },
    };
    this.cekimler.B = {
      setler: [], gruplar: ['gok'], yakin: 0.1, uzak: 200, fov: 44, aralik: 6, bokeh: 1.2, sal: 0.01,
      kamera: (c, k, h) => {
        const x = kosinusYumusak(Math.min(1, c.t / 16));
        k.set(0, 1.2 + 7 * x, 0); h.set(0, 1.6 + 7 * x + 14 * x, -18 + 6 * x);
      },
      mood: {
        sis: { renk: [0.02, 0.025, 0.04], sac: [0.2, 0.22, 0.3], yon: V3(0, 1, 0), yog: 0.02, max: 60, us: 3 },
        grade: { lift: [0.006, 0.008, 0.016], gain: [0.96, 0.98, 1.06], doyma: 0.8, kontrast: 1.05, vinyet: 0.6, gren: 0.045 },
        bloom: { guc: 0.8, esik: 0.8 }, poz: 1.1,
      },
    };
    this.adimCekim = ['A', 'A'];
  }
  canli() { for (const g of Object.values(this.gruplar)) if (g.visible) hepsiniGuncelle(g, this.zaman, this.motor.renderer, this.motor.kamera); }
}
