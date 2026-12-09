// Çalışma odası setinin canlı parçaları (bölüm 1, 9, 11, 12 paylaşır): pencere manzarası, ay huzmesi, toz, lamba camı.
import * as THREE from 'three';
import { B, V3 } from '../bolum.js';
import { huzme, toz } from '../canli.js';
import { manzara } from '../manzara.js';

export function calismaCanli(bolum, { tur = 'gece', grup = 'calisma' } = {}) {
  const S = bolum.S.calisma, g = bolum.grup(grup);
  const ayYon = B(S.meta.nokta.ay_yon).normalize();
  const tepe = B([2.65, 4.85, 2.5]);
  const hz = huzme({ tepe, yon: ayYon, uzunluk: 3.6, yaricap: 0.75, kok: 0.45, renk: [0.55, 0.68, 1.0], guc: 0.16 });
  const tz = toz({ merkez: B([2.1, 3.9, 1.3]), boyut: [2.2, 1.6, 1.8], sayi: 1300, renk: [0.75, 0.85, 1.0], parlak: 0.55, huzme: { tepe, yon: ayYon, yaricap: 0.75, uzunluk: 3.6 } });
  const mz = manzara(tur, 16, 9); mz.position.copy(B([2.2, 4.6 + 4.5, 2.2]));
  g.add(hz, tz, mz);
  // abajur camı ışıması ve ampul parıltısı
  let abajur = null; S.kok.traverse((o) => { if (o.isMesh && /Abajur/.test(o.material?.name || '')) abajur = o.material; });
  const ampul = S.nokta('ampul');
  const lambaIsik = new THREE.PointLight(0xffb36a, 0, 4, 2); lambaIsik.position.copy(ampul).add(V3(0, -0.02, 0)); g.add(lambaIsik);
  const r = { S, g, hz, tz, mz, abajur, lambaIsik, ampul };
  /** 0 = sönük, 1 = yanık; lightmap 'ay' ile 'lamba' arasında karışır */
  r.lamba = (x) => {
    S.isik('ay', 'lamba', x);
    if (abajur) { abajur.emissive.setRGB(0.25, 0.9, 0.42); abajur.emissiveIntensity = 0.05 + 2.2 * x; }
    lambaIsik.intensity = 0.6 * x;
  };
  r.esya = (goster = []) => { for (const n of ['Mektup', 'Zarf', 'Telefon', 'TelEkran']) if (S.nes[n]) S.nes[n].visible = goster.includes(n); };
  return r;
}
