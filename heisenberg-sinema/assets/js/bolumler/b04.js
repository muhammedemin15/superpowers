// Bölüm 4 — Bakmak, dokunmaktır. A: zifiri karanlık bilardo salonu; tek el feneri huzmesi sisin içinde arar, kırmızı topu bulur,
// top hafifçe sarsılır; ikinci adımda kamera huzme boyunca ilerler. B: tepe lambası yanar; masa seviyesinde beyaz top yuvarlanır,
// görünmeyen topa çarpar; çarpışma anında hedef ilk kez görünür ve kaçar (ağır çekim).
import * as THREE from 'three';
import { Bolum, B, V3 } from '../bolum.js';
import { KameraYolu, sstep, clamp } from '../yardimci.js';
import { huzme, toz, parilti, ortam, temasGolgesi, hepsiniGuncelle } from '../canli.js';

const R = 0.028575;                                    // top yarıçapı (57,15 mm)
function topMalz(renk, env) {
  return new THREE.MeshPhysicalMaterial({ color: renk, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, envMap: env, envMapIntensity: 1 });
}

export class Bolum04 extends Bolum {
  setAdlari() { return ['bilardo']; }
  kur() {
    const S = this.S.bilardo, r = this.motor.renderer, m = S.meta.masa;
    const Z = m.z + R, C = m.merkez;
    this.Z = Z;
    const envLamba = ortam(r, 'bilardo_lamba', [-0.8, 0, 0.8].map((dx) => ({ yon: [dx * 0.5, 1, 0], renk: [60, 48, 32], boy: 2.2 })), [0.02, 0.025, 0.02]);
    const envFener = ortam(r, 'bilardo_fener', [{ yon: [-0.75, 0.45, 0.6], renk: [90, 85, 75], boy: 1.4 }], [0.001, 0.001, 0.0015]);
    this.envLamba = envLamba; this.envFener = envFener;

    // --- A: el feneri ---
    const ga = this.grup('karanlik');
    this.kirmizi = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 32), topMalz(0x8a0f0a, envFener));
    this.hedef = B([C[0] + 0.35, C[1] + 0.05, Z]);
    this.kirmizi.position.copy(this.hedef);
    this.fenerKonum = B([C[0] - 2.2, C[1] - 1.7, 1.45]);
    this.spot = new THREE.SpotLight(0xfff1dc, 0, 9, 0.13, 0.55, 2); this.spot.position.copy(this.fenerKonum);
    ga.add(this.spot, this.spot.target);
    const yon0 = this.hedef.clone().sub(this.fenerKonum).normalize();
    this.fHuzme = huzme({ tepe: this.fenerKonum, yon: yon0, uzunluk: 3.6, yaricap: 0.42, kok: 0.03, renk: [1, 0.95, 0.85], guc: 0.22 });
    this.fToz = toz({ merkez: this.fenerKonum.clone().lerp(this.hedef, 0.5), boyut: [2.6, 1.2, 2.6], sayi: 1400, renk: [1, 0.95, 0.85], parlak: 0.8, boyutCarp: 0.45,
      huzme: { tepe: this.fenerKonum, yon: yon0, yaricap: 0.42, uzunluk: 3.6 } });
    this.fenerParilti = parilti(this.fenerKonum, { renk: [1, 0.95, 0.85], boy: 0.25, guc: 1.2 });
    ga.add(this.fHuzme, this.fToz, this.fenerParilti);

    // --- B: lamba yanık; beyaz top + görünmeyen hedef ---
    const gb = this.grup('lamba');
    this.beyaz = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 32), topMalz(0xf2eee2, envLamba));
    this.gizli = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 32), topMalz(0x8a0f0a, envLamba));
    this.gizli.material.transparent = true;
    this.golgeB = temasGolgesi(R * 4, 0.7); this.golgeG = temasGolgesi(R * 4, 0.7);
    this.flas = parilti(V3(), { renk: [1, 0.92, 0.8], boy: 0.18, guc: 1.6 });
    gb.add(this.beyaz, this.gizli, this.golgeB, this.golgeG, this.flas);
    gb.add(toz({ merkez: B([C[0], C[1], 1.3]), boyut: [3, 1, 1.6], sayi: 900, renk: [1, 0.9, 0.7], parlak: 0.3 }));
    this.golgeK = temasGolgesi(R * 4, 0.75); ga.add(this.golgeK);
    this.golgeK.position.set(this.hedef.x, m.z + 0.001, this.hedef.z);
    ga.add(this.kirmizi);

    // B kinematiği (Blender x ekseni boyunca): beyaz top soldan gelir, hedef C.x+0.35'te bekler
    this.bx0 = C[0] - 1.05; this.hx = C[0] + 0.35; this.hy = C[1] + 0.05; this.v0 = 1.25;

    const hedef = this.hedef;
    this.cekimler.A = {
      setler: ['bilardo'], gruplar: ['karanlik'], yakin: 0.02, uzak: 30, fov: 36, aralik: 0.25, bokeh: 3, tau: 9, sal: 0.003,
      yollar: [
        new KameraYolu([B([C[0] - 1.9, C[1] - 2.3, 1.55]), B([C[0] - 1.85, C[1] - 2.25, 1.52])], [B([C[0] + 0.2, C[1] + 0.1, 0.95]), B([C[0] + 0.3, C[1] + 0.05, 0.9])]),
        new KameraYolu([B([C[0] - 1.85, C[1] - 2.2, 1.5]), B([C[0] - 0.9, C[1] - 1.05, 1.18]), B([C[0] - 0.12, C[1] - 0.42, 0.95])],
          [B([C[0] + 0.3, C[1] + 0.05, 0.9]), B([C[0] + 0.34, C[1] + 0.05, 0.85]), B([C[0] + 0.35, C[1] + 0.05, 0.83])]),
      ],
      odak: () => hedef,
      mood: {
        sis: { renk: [0.004, 0.004, 0.005], sac: [0.25, 0.24, 0.22], yon: yon0.clone().negate(), yog: 0.09, max: 12, us: 9 },
        grade: { lift: [0.002, 0.002, 0.003], gain: [1.0, 0.98, 0.95], doyma: 0.85, kontrast: 1.12, vinyet: 0.7, gren: 0.06 },
        bloom: { guc: 0.8, esik: 0.85 }, poz: 1.0,
      },
      basla(c) { S.isik('lamba', 'lamba', 0, 0.012); this.sarsT = -1; c.aramaT = c.adim >= 1 ? 99 : 0; },
      her: (c) => this.fenerGuncelle(c),
    };
    this.cekimler.B = {
      setler: ['bilardo'], gruplar: ['lamba'], yakin: 0.02, uzak: 30, fov: 30, aralik: 0.18, bokeh: 3.2,
      gecis: { renk: 0x000000, sure: 0.5, ac: 0.6 },
      kamera: (c, k, h, o) => {
        const x = sstep(0, 9, c.t);
        k.copy(B([C[0] + 0.85 - 0.2 * x, C[1] - 0.62 + 0.1 * x, m.z + 0.2 - 0.04 * x]));
        h.copy(B([C[0] + 0.12 + 0.1 * x, C[1] + 0.06, m.z + 0.02]));
        o.odak = this.beyaz.position.clone().lerp(this.gizli.position, sstep(1.0, 1.6, this.simT ?? 0));
      },
      mood: {
        sis: { renk: [0.01, 0.012, 0.01], sac: [0.6, 0.5, 0.32], yon: B([0, 0, 1]), yog: 0.05, max: 14, us: 4 },
        grade: { lift: [0.004, 0.006, 0.004], gain: [1.04, 1.0, 0.9], doyma: 0.95, kontrast: 1.1, vinyet: 0.62, gren: 0.05 },
        bloom: { guc: 0.9, esik: 0.85 }, poz: 1.0,
      },
      basla(c) { this.lambaX = c.yon < 0 ? 1 : 0; this.simT = c.yon < 0 ? 4 : -0.8; S.isik('lamba', 'lamba', 0, 0.012); },
      her: (c, dt) => this.bilardoGuncelle(c, dt),
    };
    this.adimCekim = ['A', 'A', 'B'];
    this.cikisGecisi = { renk: 0x000000, sure: 0.5, ac: 1.2 };
  }

  fenerGuncelle(c) {
    // adım 0: huzme karanlıkta arar (yavaş tarama), ~3,5 sn'de topu bulur; bulduğu an top sarsılır
    const a = c.adim >= 1 ? 1 : sstep(2.2, 4.0, c.t);
    const t = this.zaman;
    const tarama = B([2.8 + Math.sin(t * 0.55) * 1.1, 2.6 + Math.cos(t * 0.37) * 0.9, 0.85]);
    const nokta = tarama.lerp(this.hedef, a);
    const yon = nokta.clone().sub(this.fenerKonum).normalize();
    this.fHuzme.quaternion.setFromUnitVectors(V3(0, -1, 0), yon);
    this.fToz.userData.u.uYon.value.copy(yon);
    this.spot.target.position.copy(nokta); this.spot.target.updateMatrixWorld();
    const ac = sstep(0, 0.8, c.t);
    this.spot.intensity = 70 * ac; this.fHuzme.userData.u.uGuc.value = 0.45 * ac; this.fenerParilti.material.opacity = ac;
    if (a >= 0.999 && this.sarsT < 0) this.sarsT = this.zaman;
    // sarsıntı: çarpma anında küçük itme ve sönümlü salınım
    const s = this.sarsT >= 0 ? this.zaman - this.sarsT : -1;
    const d = s >= 0 ? Math.exp(-s * 2.6) * Math.sin(s * 15) * 0.0035 : 0;
    const itme = s >= 0 ? 0.004 * (1 - Math.exp(-s * 5)) : 0;
    this.kirmizi.position.copy(this.hedef).add(yon.clone().setY(0).normalize().multiplyScalar(itme + d));
    this.kirmizi.rotation.z = -(itme + d) / R;
  }

  bilardoGuncelle(c, dt) {
    const S = this.S.bilardo;
    this.lambaX = Math.min(1, this.lambaX + dt / 0.6);
    S.isik('lamba', 'lamba', 0, 0.012 + 0.988 * this.lambaX * this.lambaX);
    // zaman eğrisi: çarpışma çevresinde ağır çekim
    const tc = (this.hx - 2 * R - this.bx0) / this.v0;             // çarpışma anı (sim)
    const yak = Math.abs(this.simT - tc);
    const hiz = c.t < 0.6 ? 0 : (yak < 0.35 ? 0.14 : (this.simT > tc ? 0.45 : 1));
    this.simT += dt * hiz;
    const s = this.simT;
    let bx, hx, gor = 0, flas = 0;
    if (s < tc) { bx = this.bx0 + this.v0 * Math.max(0, s); hx = this.hx; }
    else {
      const u = s - tc;                                               // eşit kütle, kafa kafaya: beyaz durur, hedef kaçar (sürtünmeyle yavaşlar)
      bx = this.hx - 2 * R + 0.02 * (1 - Math.exp(-u * 4));
      hx = this.hx + 0.72 * (1 - Math.exp(-u * 1.55));
      gor = clamp(u / 0.05); flas = Math.exp(-u * 6);
    }
    const Z = this.Z;
    this.beyaz.position.copy(B([bx, this.hy, Z])); this.beyaz.rotation.z = -(bx - this.bx0) / R;
    this.gizli.position.copy(B([hx, this.hy, Z])); this.gizli.rotation.z = -(hx - this.hx) / R;
    this.gizli.material.opacity = gor; this.gizli.visible = gor > 0.001;
    this.golgeB.position.set(this.beyaz.position.x, Z - R + 0.0008, this.beyaz.position.z);
    this.golgeG.position.set(this.gizli.position.x, Z - R + 0.0008, this.gizli.position.z); this.golgeG.material.opacity = 0.7 * gor;
    this.flas.position.copy(B([this.hx - R, this.hy, Z])); this.flas.material.opacity = flas;
    this.flas.scale.setScalar(0.05 + 0.25 * flas);
  }
  canli() { for (const g of Object.values(this.gruplar)) if (g.visible) hepsiniGuncelle(g, this.zaman, this.motor.renderer, this.motor.kamera); }
}
