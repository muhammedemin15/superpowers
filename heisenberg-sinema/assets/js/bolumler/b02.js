// Bölüm 2 — Würzburg · Münih. A: öğleden sonra salonu; kamera piyano tuşları boyunca kayar, sonra nota kâğıdına ve
// üstündeki eski kitaba yükselir (dantel perdeden güneş, huzmede toz). B: Münih amfisi; kara tahtadan geriye, sıralar boyunca çekilme.
import * as THREE from 'three';
import { Bolum, B } from '../bolum.js';
import { KameraYolu } from '../yardimci.js';
import { huzme, toz, dantel, hepsiniGuncelle } from '../canli.js';

export class Bolum02 extends Bolum {
  setAdlari() { return ['salon', 'amfi']; }
  kur() {
    const S = this.S.salon, A = this.S.amfi;
    // --- salon canlıları ---
    const gs = this.grup('salon'), gy = B(S.meta.gunes_yon).normalize();
    for (const [y0, y1] of S.meta.pencereler) {
      const ym = (y0 + y1) / 2;
      gs.add(huzme({ tepe: B([-0.6, ym, 2.4]), yon: gy, uzunluk: 5.5, yaricap: 0.9, kok: 0.6, renk: [1, 0.86, 0.62], guc: 0.3 }));
      const d = dantel(y1 - y0 + 0.1, 2.25); d.position.copy(B([0.14, ym, 1.84])); d.rotation.y = Math.PI / 2; gs.add(d);
    }
    gs.add(toz({ merkez: B([2.4, 2.2, 1.4]), boyut: [4, 2.2, 3], sayi: 1800, renk: [1, 0.86, 0.6], parlak: 0.9,
      huzme: { tepe: B([-0.6, 1.5, 2.4]), yon: gy, yaricap: 0.9 * 1.6, uzunluk: 5.5 } }));
    const dis = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.2, 1.85) }));
    dis.position.copy(B([-2.2, 2.6, 1.9])); dis.rotation.y = Math.PI / 2; gs.add(dis);
    // --- amfi canlıları ---
    const ga = this.grup('amfi'), ay = B([0.7, -0.22, -0.68]).normalize();
    for (const ym of [2.7, 5.7, 8.7]) ga.add(huzme({ tepe: B([-0.5, ym, 4.6]), yon: ay, uzunluk: 9, yaricap: 1.4, kok: 0.9, renk: [0.85, 0.92, 1], guc: 0.08 }));
    ga.add(toz({ merkez: B([5.5, 5, 2.5]), boyut: [9, 4, 9], sayi: 1600, renk: [0.85, 0.9, 1], parlak: 0.35, boyutCarp: 1.6 }));
    const disA = new THREE.Mesh(new THREE.PlaneGeometry(16, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 2.0, 2.2) }));
    disA.position.copy(B([-2, 7, 4.5])); disA.rotation.y = Math.PI / 2; ga.add(disA);

    const nota = S.nokta('nota'), kitap = S.nokta('kitap');
    this.cekimler.A = {
      setler: ['salon'], gruplar: ['salon'], yakin: 0.02, uzak: 60, fov: 34, aralik: 0.16, bokeh: 3.5, tau: 10, sal: 0.002,
      yollar: [
        new KameraYolu([B([2.12, 1.44, 0.88]), B([2.75, 1.42, 0.86]), B([3.38, 1.45, 0.88])], [B([2.48, 1.86, 0.72]), B([3.1, 1.86, 0.72]), B([3.72, 1.88, 0.74])]),
        new KameraYolu([B([3.35, 1.36, 0.95]), B([3.2, 1.3, 1.04]), B([3.02, 1.26, 1.12])], [B([3.35, 1.9, 0.76]), B([3.05, 2.05, 1.0]), B([2.92, 2.06, 1.06])]),
      ],
      odak: (c) => (c.adim >= 1 ? nota.clone().lerp(kitap, 0.35) : null),
      mood: {
        sis: { renk: [0.1, 0.075, 0.05], sac: [0.9, 0.62, 0.32], yon: gy.clone().negate(), yog: 0.05, max: 30, us: 6 },
        grade: { lift: [0.012, 0.009, 0.006], gain: [1.08, 1.0, 0.86], doyma: 1.02, kontrast: 1.06, vinyet: 0.45 },
        bloom: { guc: 0.9, esik: 0.9 }, poz: 1.9,
      },
      basla() { S.isik('gun', 'gun', 0, 1.9); },
    };
    this.cekimler.B = {
      setler: ['amfi'], gruplar: ['amfi'], yakin: 0.05, uzak: 80, fov: 40, aralik: 2.5, bokeh: 2.2, tau: 11, sal: 0.006,
      gecis: { renk: 0xe8e4da, sure: 0.7, ac: 1.2 },
      yol: new KameraYolu([B([5.6, 1.15, 1.72]), B([5.5, 4.6, 2.5]), B([5.4, 9.8, 4.1])], [B([5.5, 0, 1.8]), B([5.5, 0.5, 1.6]), B([5.5, 1.3, 1.35])]),
      odak: (c) => A.nokta('kursu').lerp(B([5.5, 0.1, 1.8]), Math.max(0, 1 - c.t / 6)),
      mood: {
        sis: { renk: [0.03, 0.035, 0.04], sac: [0.3, 0.33, 0.38], yon: ay.clone().negate(), yog: 0.012, max: 60, us: 6 },
        grade: { lift: [0.01, 0.011, 0.014], gain: [0.94, 0.99, 1.08], doyma: 0.82, kontrast: 1.07, vinyet: 0.5 },
        bloom: { guc: 0.6, esik: 0.95 }, poz: 1.4,
      },
      basla() { A.isik('gun', 'gun', 0, 1.5); },
    };
    this.adimCekim = ['A', 'A', 'B'];
    this.cekimler.A.ilkAdim = 0;
  }
  canli() { for (const g of Object.values(this.gruplar)) if (g.visible) hepsiniGuncelle(g, this.zaman, this.motor.renderer, this.motor.kamera); }
}
