// Bölüm 1–12 için ortak taban: set yükleme (önbellekli, lightmap'li), çekim akışı (adım -> çekim),
// kamera yolları, ruh hali (sis + renk derecelendirmesi), geçişler. Her bölüm bu sınıfı genişletir.
import * as THREE from 'three';
import { glbYukle, dokuYukle, jsonYukle, asimptot, b2t, clamp, lerp, kosinusYumusak as kosinus } from './yardimci.js';

export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const B = (a) => b2t(a, new THREE.Vector3());          // Blender koordinatı -> three
const DERECE = Math.PI / 180;

// ---------------- set önbelleği ----------------
const SETLER = new Map();
/** İki lightmap arasında yumuşak geçiş için malzeme yaması (ör. lamba yanarken). */
function lmYamasi(mt, ortak) {
  mt.onBeforeCompile = (sh) => {
    sh.uniforms.uLightMap2 = ortak.lm2; sh.uniforms.uLmKaris = ortak.karis;
    sh.fragmentShader = 'uniform sampler2D uLightMap2;\nuniform float uLmKaris;\n' + sh.fragmentShader.replace('#include <lights_fragment_maps>',
      THREE.ShaderChunk.lights_fragment_maps.replace('vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );',
        'vec4 lightMapTexel = mix( texture2D( lightMap, vLightMapUv ), texture2D( uLightMap2, vLightMapUv ), uLmKaris );'));
  };
  mt.customProgramCacheKey = () => 'lm2';
}

export function setYukle(ad, seti) {
  if (SETLER.has(ad)) return SETLER.get(ad);
  const p = (async () => {
    const meta = await jsonYukle(`assets/data/setler/${ad}_meta.json`);
    const [gltf, ...lmler] = await Promise.all([
      glbYukle(`assets/models/setler/${ad}_${seti}.glb`),
      ...Object.keys(meta.lightmap).map((v) => dokuYukle(`assets/tex/setler/${ad}_lm_${v}_${seti}.webp`)),
    ]);
    const lm = {}; Object.keys(meta.lightmap).forEach((v, i) => { const t = lmler[i]; t.flipY = false; t.channel = 1; lm[v] = t; });
    const ilk = Object.keys(lm)[0];
    const ortak = { lm2: { value: lm[ilk] }, karis: { value: 0 } };
    const nes = {}, malz = [];
    gltf.scene.traverse((o) => {
      if (o.name) nes[o.name] = o;
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const mt of mats) {
        if (mt.transparent || mt.opacity < 1 || /Cam/.test(mt.name)) { mt.transparent = true; mt.depthWrite = false; mt.envMapIntensity = 0; }
        if (o.geometry.attributes.uv1 && (o.name === 'Set' || o.parent?.name === 'Set')) {
          mt.lightMap = lm[ilk]; mt.lightMapIntensity = meta.lightmap[ilk].lmax * Math.PI * 0.85; lmYamasi(mt, ortak); malz.push(mt);
        }
      }
    });
    const s = {
      ad, meta, kok: gltf.scene, lm, nes, malz, ortak,
      nokta: (n) => B(meta.nokta[n]),
      /** a'dan b'ye x oranında karışık lightmap; parlaklık çarpanı g */
      isik(a, b = a, x = 0, g = 1) {
        const ga = meta.lightmap[a].lmax * Math.PI * 0.85 * g;
        for (const m of malz) { if (m.lightMap !== lm[a]) { m.lightMap = lm[a]; } m.lightMapIntensity = ga; }
        ortak.lm2.value = lm[b]; ortak.karis.value = x;
      },
    };
    return s;
  })();
  SETLER.set(ad, p);
  return p;
}

/** Seti GPU'dan ve önbellekten bırakır (geometri, malzeme, doku, lightmap). */
export async function setBirak(ad) {
  const p = SETLER.get(ad); if (!p) return;
  SETLER.delete(ad);
  const s = await p.catch(() => null); if (!s) return;
  s.kok.removeFromParent();
  s.kok.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap']) m[k]?.dispose?.();
      m.dispose();
    }
  });
  for (const t of Object.values(s.lm)) t.dispose();
}
/** Bölümün kendi canlı öğelerini bırakır (set dışı geometri ve malzemeler). */
export function sahneBirak(sahne) {
  sahne.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) for (const m of [].concat(o.material)) m.dispose?.(); });
}

// ---------------- ruh hali (sis + derecelendirme + bloom) ----------------
export function mood(M, m = {}) {
  const s = M.sis.uniforms, G = M.grade.uniforms, sis = m.sis || {}, g = m.grade || {};
  s.get('uSisRenk').value.setRGB(...(sis.renk || [0.02, 0.02, 0.025]));
  s.get('uSacilimRenk').value.setRGB(...(sis.sac || [0, 0, 0]));
  if (sis.yon) s.get('uGunesYon').value.copy(sis.yon).normalize();
  s.get('uYogunluk').value = sis.yog ?? 0; s.get('uDusme').value = sis.dus ?? 0.0001; s.get('uTaban').value = sis.taban ?? 0;
  s.get('uMaxMesafe').value = sis.max ?? 200; s.get('uSacilimUs').value = sis.us ?? 8; s.get('uGokSis').value = sis.gok ?? 0;
  s.get('uBaslangic').value = sis.bas ?? 0;
  G.get('uLift').value.set(...(g.lift || [0.008, 0.008, 0.01])); G.get('uGamma').value.set(...(g.gamma || [1, 1, 1]));
  G.get('uGain').value.set(...(g.gain || [1, 1, 1])); G.get('uTon').value.set(...(g.ton || [1, 1, 1]));
  G.get('uDoyma').value = g.doyma ?? 1; G.get('uKontrast').value = g.kontrast ?? 1.05; G.get('uVinyet').value = g.vinyet ?? 0.5;
  G.get('uGren').value = g.gren ?? 0.04;
  M.bloom.intensity = m.bloom?.guc ?? 0.8; M.bloom.luminanceMaterial.threshold = m.bloom?.esik ?? 0.85;
  M.pozlama = m.poz ?? 1;
}

// ---------------- taban sınıf ----------------
export class Bolum {
  constructor(motor, sira) {
    this.motor = motor; this.sira = sira;
    this.sahne = new THREE.Scene(); this.sahne.background = new THREE.Color(0, 0, 0);
    this.token = 0; this.cekim = null; this.hazir = false; this.zaman = 0;
    this.kam = V3(); this.hed = V3();
    this.cekimler = {}; this.adimCekim = [];
    this.gruplar = {};                          // çekime göre görünür kılınan gruplar
  }
  /** Bu bölümün kullandığı setler */
  setAdlari() { return []; }
  async ekYukle() {}
  kur() {}
  yukle() {
    if (!this._yuk) this._yuk = (async () => {
      const seti = this.motor.varlikSeti;
      this.S = {};
      const adlar = this.setAdlari();
      const ss = await Promise.all(adlar.map((a) => setYukle(a, seti)));
      adlar.forEach((a, i) => { this.S[a] = ss[i]; });
      await this.ekYukle();
      this.kur();
      this.hazir = true;
    })();
    return this._yuk;
  }

  /** Paylaşılan set kökünü bu bölümün sahnesine taşı (setler bölümler arasında paylaşılır). */
  setAl(ad) { const s = this.S[ad]; if (s.kok.parent !== this.sahne) this.sahne.add(s.kok); return s; }
  grup(ad) { if (!this.gruplar[ad]) { const g = new THREE.Group(); g.name = ad; g.visible = false; this.sahne.add(g); this.gruplar[ad] = g; } return this.gruplar[ad]; }

  giris(adim, yon, gecis) { this._girisGecis = gecis; this.cekimSec(adim, yon, true); }
  sahipMi(s) { return s === this.sahne; }
  adim(k, yon) { if (this.hazir && this.cekim) this.cekimSec(k, yon, false); }   // yüklenirken gelen adımı giris karşılar
  cikis(yon) { this.token++; if (yon > 0) this.cikisAnim?.(); }

  async cekimSec(k, yon, ilk) {
    const t = ++this.token, M = this.motor;
    const ad = this.adimCekim[clamp(k, 0, this.adimCekim.length - 1)], C = this.cekimler[ad];
    if (!ilk && this.cekim?.ad === ad) {
      const c = this.cekim; c.adim = k;
      if (C.yollar) { c.gk = this.kam.clone(); c.gh = this.hed.clone(); c.adimT = c.t; }   // yeni adım yoluna yumuşak geçiş
      C.adim?.call(this, c, k, yon); return;
    }
    const onceki = this.cekim?.ad;
    let g = ilk ? { renk: this._girisGecis?.renk ?? 0x000000, sure: 0.5, ac: this._girisGecis?.ac ?? 1.4 } : (yon > 0 ? C.gecis : this.cekimler[onceki]?.gecis) || { renk: 0x000000, sure: 0.6, ac: 1.0 };
    if (!ilk && yon > 0 && onceki && this.cekimler[onceki].cikis) await this.cekimler[onceki].cikis.call(this, this.cekim, () => t !== this.token);
    if (t !== this.token) return;
    await M.kapat(g.renk ?? 0, g.sure ?? 0.6);
    if (t !== this.token) return;
    if (!this.hazir) await this.yukle();
    if (t !== this.token) return;
    this.cekimBaslat(ad, k, yon);
    M.ac(g.ac ?? 1.0);
  }

  cekimBaslat(ad, k, yon) {
    const M = this.motor, C = this.cekimler[ad];
    this.cekim = { ad, t: yon < 0 ? (C.geriT ?? 3) : 0, adim: k, yon };
    for (const [n, g] of Object.entries(this.gruplar)) g.visible = (C.gruplar || []).includes(n);
    for (const n of C.setler || []) this.setAl(n);
    for (const s of Object.values(this.S || {})) s.kok.visible = (C.setler || []).includes(s.ad);
    M.sahneAyarla(this.sahne, C.yakin ?? 0.03, C.uzak ?? 200);
    M.efektler({ dof: C.dof ?? true, isin: !!C.isin });
    mood(M, typeof C.mood === 'function' ? C.mood.call(this) : C.mood);
    C.basla?.call(this, this.cekim);
    M.isit(2.5);
    this.guncelle(0, true);
  }

  /** Adım değişmeden bir sonraki çekime geç (ör. MR odasından masaya). */
  async otomatik({ cekim, renk = 0x000000, sure = 0.8, ac = 1.2 }) {
    const t = this.token, M = this.motor, adim = this.cekim.adim;
    await M.kapat(renk, sure);
    if (t !== this.token) return;
    this.cekimBaslat(cekim, adim, 1); M.ac(ac);
  }

  fovAyarla(dikey) {
    const a = this.motor.kamera.aspect;
    if (a >= 1.25) return dikey;
    const yatay = 2 * Math.atan(Math.tan(dikey * DERECE / 2) * 1.25);
    return Math.min(2 * Math.atan(Math.tan(yatay / 2) / a) / DERECE, 80);
  }

  guncelle(dt) {
    if (!this.cekim) return;
    const M = this.motor, c = this.cekim, C = this.cekimler[c.ad], kam = M.kamera;
    this.zaman += dt; c.t += dt;
    const k = V3(), h = V3();
    const o = { fov: C.fov ?? 40, odak: null, aralik: C.aralik ?? 2, bokeh: C.bokeh ?? 2.5 };
    if (C.kamera) C.kamera.call(this, c, k, h, o);
    else if (C.yollar) {
      const i = clamp(c.adim - (C.ilkAdim ?? 0), 0, C.yollar.length - 1), ts = c.t - (c.adimT ?? 0);
      C.yollar[i].al(asimptot(ts, C.tau ?? 12), k, h);
      if (c.gk) { const x = kosinus(clamp(ts / (C.gecisSure ?? 2.5))); k.lerpVectors(c.gk, k, x); h.lerpVectors(c.gh, h, x); if (x >= 1) c.gk = null; }
    } else C.yol.al(asimptot(c.t, C.tau ?? 12), k, h);
    // el kamerası (çok hafif)
    const sal = C.sal ?? 0.004, tt = this.zaman;
    k.x += Math.sin(tt * 0.37) * sal + Math.sin(tt * 1.1) * sal * 0.3; k.y += Math.sin(tt * 0.29 + 1) * sal * 0.7;
    this.kam.copy(k); this.hed.copy(h);
    kam.position.copy(k); kam.lookAt(h);
    if (o.yatik) kam.rotateZ(o.yatik);
    kam.fov = this.fovAyarla(o.fov); kam.updateProjectionMatrix();
    M.dof.target.copy(o.odak || (C.odak ? (typeof C.odak === 'function' ? C.odak.call(this, c) : C.odak) : null) || h);
    M.dof.cocMaterial.focusRange = o.aralik; M.dof.bokehScale = o.bokeh;
    C.her?.call(this, c, dt);
    if (C.sonra && !c.sonra && c.t > C.sonra.t) { c.sonra = true; this.otomatik(C.sonra); }
    this.canli?.(dt);
  }
}

export { asimptot, clamp, lerp };
