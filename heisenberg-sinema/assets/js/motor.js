// Oluşturucu, son işlem zinciri ve otomatik kalite kademeleri.
import * as THREE from 'three';
import {
  EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode,
  DepthOfFieldEffect, GodRaysEffect, KernelSize,
} from 'postprocessing';
import { SisEfekti, DerecelendirmeEfekti } from './efektler.js';

export const KADEMELER = [
  { ad: 'dusuk', dpr: 0.75, dof: false, isin: false, golge: false, cim: 2500, toz: 250, martı: 6 },
  { ad: 'orta', dpr: 1.0, dof: true, isin: true, golge: false, cim: 7000, toz: 500, martı: 10 },
  { ad: 'yuksek', dpr: 1.5, dof: true, isin: true, golge: true, cim: 16000, toz: 900, martı: 14 },
  { ad: 'ultra', dpr: 2.0, dof: true, isin: true, golge: true, cim: 26000, toz: 1400, martı: 18 },
];

const prm = new URLSearchParams(location.search);

export class Motor {
  constructor(tuval) {
    this.tuval = tuval;
    const mobil = matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 900;
    this.mobil = mobil;
    const zorla = KADEMELER.findIndex((k) => k.ad === prm.get('kalite'));
    this.otomatik = zorla < 0;
    this.kademe = zorla >= 0 ? zorla : (mobil ? 1 : 2);
    this.varlikSeti = this.kademe >= 2 ? 'hi' : 'lo';

    const r = this.renderer = new THREE.WebGLRenderer({ canvas: tuval, powerPreference: 'high-performance', antialias: false, stencil: false, depth: false });
    r.toneMapping = THREE.NoToneMapping;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = true;

    this.kamera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.5, 30000);
    this.bosSahne = new THREE.Scene();
    this.sahne = this.bosSahne;

    const c = this.composer = new EffectComposer(r, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
    this.renderPass = new RenderPass(this.sahne, this.kamera);
    this.sis = new SisEfekti(this.kamera);
    this.gunesMesh = new THREE.Mesh(new THREE.SphereGeometry(120, 16, 8), new THREE.MeshBasicMaterial({ color: 0xfff0d0, fog: false }));
    this.gunesMesh.frustumCulled = false;
    this.isin = new GodRaysEffect(this.kamera, this.gunesMesh, { samples: 48, density: 0.97, decay: 0.93, weight: 0.45, exposure: 0.42, clampMax: 1, resolutionScale: 0.5, kernelSize: KernelSize.SMALL, blur: true });
    this.dof = new DepthOfFieldEffect(this.kamera, { focusDistance: 10, focusRange: 6, bokehScale: 3, resolutionScale: 0.5 });
    this.dof.target = new THREE.Vector3();
    this.bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 0.9, luminanceSmoothing: 0.25, intensity: 0.85, radius: 0.72 });
    this.ton = new ToneMappingEffect({ mode: ToneMappingMode.AGX });
    this.grade = new DerecelendirmeEfekti();
    this.pSis = new EffectPass(this.kamera, this.sis);
    this.pIsin = new EffectPass(this.kamera, this.isin);
    this.pDof = new EffectPass(this.kamera, this.dof);
    this.pSon = new EffectPass(this.kamera, this.bloom, this.ton, this.grade);
    for (const p of [this.renderPass, this.pSis, this.pIsin, this.pDof, this.pSon]) c.addPass(p);
    this.isinAcik = false; this.dofAcik = true;

    this.pozlama = 1;
    this.solma = { deger: 1, hedef: 0, hiz: 1.5, renk: new THREE.Color(0, 0, 0) };
    this.fps = { ort: 60, sure: 0, sayac: 0, iyi: 0, kilit: 0 };
    this.dinleyiciler = new Set();   // kademe değişimi
    this.boyutla();
    addEventListener('resize', () => this.boyutla());
    this.kademeUygula();
  }

  get k() { return KADEMELER[this.kademe]; }

  sahneAyarla(sahne, near, far) {
    this.sahne = sahne; this.renderPass.mainScene = sahne;
    this.renderPass.scene = sahne;
    this.kamera.near = near; this.kamera.far = far; this.kamera.updateProjectionMatrix();
  }

  boyutla() {
    const k = this.k;
    const dpr = Math.min(window.devicePixelRatio || 1, k.dpr);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.composer.setSize(innerWidth, innerHeight);
    this.kamera.aspect = innerWidth / innerHeight; this.kamera.updateProjectionMatrix();
  }

  kademeUygula() {
    const k = this.k;
    this.boyutla();
    this.pDof.enabled = k.dof && this.dofAcik;
    this.pIsin.enabled = k.isin && this.isinAcik;
    this.isin.godRaysMaterial.samples = this.kademe >= 3 ? 60 : this.kademe >= 2 ? 48 : 32;
    this.renderer.shadowMap.enabled = k.golge;
    this.bloom.mipmapBlurPass.levels = this.kademe >= 2 ? 8 : 6;
    for (const f of this.dinleyiciler) f(k, this.kademe);
    document.documentElement.dataset.kademe = k.ad;
  }

  efektler({ dof, isin }) {
    if (dof !== undefined) { this.dofAcik = dof; this.pDof.enabled = dof && this.k.dof; }
    if (isin !== undefined) { this.isinAcik = isin; this.pIsin.enabled = isin && this.k.isin; }
  }

  /** Ekranı renge kapat; söz, kapanınca çözülür. */
  kapat(renk = 0x000000, sure = 0.8) {
    this.solma.renk.set(renk); this.solma.hedef = 1; this.solma.hiz = 1 / Math.max(sure, 0.01);
    return new Promise((ok) => { this._kapandi = ok; if (this.solma.deger >= 1) ok(); });
  }
  ac(sure = 1.2) { this.solma.hedef = 0; this.solma.hiz = 1 / Math.max(sure, 0.01); }

  fpsOlc(dt) {
    if (!this.otomatik) return;
    const f = this.fps;
    f.sure += dt; f.sayac++;
    if (f.kilit > 0) { f.kilit -= dt; f.sure = 0; f.sayac = 0; return; }
    if (f.sure < 1.5) return;
    const fps = f.sayac / f.sure; f.sure = 0; f.sayac = 0; f.ort = fps;
    if (document.hidden) return;
    if (fps < 36 && this.kademe > 0) { this.kademe--; f.kilit = 3; f.iyi = -20; this.kademeUygula(); }
    else if (fps > 57) {
      f.iyi += 1.5;
      const tavan = this.mobil ? 2 : 3;
      if (f.iyi > 8 && this.kademe < tavan) { this.kademe++; f.iyi = 0; f.kilit = 2; this.kademeUygula(); }
    } else f.iyi = Math.min(f.iyi, 0);
  }

  /** Sahne değişince ölçümü yeniden ısındır. */
  isit(sure = 2) { this.fps.kilit = Math.max(this.fps.kilit, sure); }

  ciz(dt) {
    const s = this.solma;
    if (s.deger !== s.hedef) {
      s.deger += Math.sign(s.hedef - s.deger) * Math.min(Math.abs(s.hedef - s.deger), s.hiz * dt);
      if (s.deger >= 1 && this._kapandi) { const f = this._kapandi; this._kapandi = null; f(); }
    }
    const g = this.grade.uniforms;
    g.get('uSolma').value = s.deger * s.deger * (3 - 2 * s.deger);
    g.get('uSolmaRenk').value.copy(s.renk);
    this.sis.uniforms.get('uPozlama').value = this.pozlama;
    this.composer.render(dt);
    this.fpsOlc(dt);
  }
}
