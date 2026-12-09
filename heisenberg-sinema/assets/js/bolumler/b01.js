// Bölüm 1 — Açılış. Gece, çalışma masası; pencereden süzülen ay ışığı huzmesinde toz. Kamera masa yüzeyinden
// çok yavaş ileri kayar, odak havadaki tozdan dolma kaleme geçer. Çıkışta lamba yanar, ekran beyaza açılır.
import { Bolum, B, V3, mood } from '../bolum.js';
import { KameraYolu, sstep, kosinusYumusak } from '../yardimci.js';
import { calismaCanli } from './calisma_ortak.js';
import { hepsiniGuncelle } from '../canli.js';

export class Bolum01 extends Bolum {
  setAdlari() { return ['calisma']; }
  kur() {
    this.c = calismaCanli(this, { tur: 'gece' });
    const kalem = this.S.calisma.nokta('kalem');
    this.cekimler.A = {
      setler: ['calisma'], gruplar: ['calisma'], yakin: 0.02, uzak: 40, tau: 16, fov: 38, aralik: 0.12, bokeh: 4,
      yol: new KameraYolu([B([1.5, 3.0, 1.04]), B([1.72, 3.28, 0.97]), B([1.98, 3.52, 0.9])],
        [B([2.5, 4.3, 0.92]), B([2.42, 4.12, 0.84]), B([2.36, 3.95, 0.775])]),
      odak: (c) => B([2.15, 3.95, 1.12]).lerp(kalem, sstep(2.5, 8, c.t + (c.adim >= 1 ? 3 : 0))),
      mood: {
        sis: { renk: [0.008, 0.011, 0.024], sac: [0.12, 0.16, 0.3], yon: B([0.3, 0.85, 0.55]), yog: 0.07, max: 30, us: 5 },
        grade: { lift: [0.006, 0.008, 0.016], gain: [0.9, 0.98, 1.12], doyma: 0.82, kontrast: 1.08, vinyet: 0.62, gren: 0.045 },
        bloom: { guc: 0.9, esik: 0.8 }, poz: 1.05,
      },
      basla() { this.c.lamba(0.16); this.c.esya([]); },   // sönük, sıcak lamba
    };
    this.adimCekim = ['A', 'A'];
    this.cikisGecisi = { renk: 0xfff2dc, sure: 1.4, ac: 1.8 };
  }
  /** İleri çıkarken: lamba yanar (lightmap ay -> lamba), ardından beyaz açılma (bir sonraki bölüm yapar). */
  cikisAnim() { this._yan = 0.0001; }
  canli(dt) {
    if (this._yan) { this._yan = Math.min(1, this._yan + dt / 0.9); this.c.lamba(0.16 + 0.84 * kosinusYumusak(this._yan)); if (this._yan >= 1) this._yan = 0; }
    hepsiniGuncelle(this.c.g, this.zaman, this.motor.renderer, this.motor.kamera);
  }
  cekimBaslat(ad, k, yon) { this._yan = 0; super.cekimBaslat(ad, k, yon); }
}
