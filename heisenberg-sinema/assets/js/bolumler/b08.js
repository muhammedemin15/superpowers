// Bölüm 8 — Karanlık yıllar. A: aynı sokak, savaş yılları, yağmurlu gece: rüzgârın sürüklediği okunaksız bir gazete sayfası
// su birikintisine düşüp ıslanır (alçaktan takip, desatüre çelik mavisi). B: kaya mahzeninde reaktör: zincirlere asılı yüzlerce
// küçük küp; aralarında yavaş dikey iniş; kazanın içinde bir ışık titreşir... ve söner. C: boş mahzen; tavandan toz süzülür,
// zincirler hafifçe sallanır; kamera mağara ağzından karanlığa geri çekilir.
import * as THREE from 'three';
import { Bolum, B, V3 } from '../bolum.js';
import { KameraYolu, sstep, clamp, dokuYukle } from '../yardimci.js';
import { yagis, toz, parilti, yansima, ortam, temasGolgesi, hepsiniGuncelle } from '../canli.js';

/** Rüzgârda kıvrılan kâğıt: yerel düzlemde dalgalanan ince yüzey */
function kagit(doku, gen, yuk) {
  const u = { uZaman: { value: 0 }, uKivrim: { value: 1 }, uIslak: { value: 0 }, uMap: { value: doku }, uIsik: { value: new THREE.Color(0.5, 0.52, 0.6) } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide,
    vertexShader: `uniform float uZaman, uKivrim; varying vec2 vUv; varying float vG;
      void main(){ vUv = uv; vec3 p = position;
        float k = uKivrim * (sin(p.x * 7.0 + uZaman * 5.0) * 0.03 + sin(p.y * 5.0 + uZaman * 3.3) * 0.025 + p.x * p.x * 0.25 * sin(uZaman * 1.7));
        p.z += k; vG = 0.75 + 4.0 * k;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uIslak; uniform vec3 uIsik; varying vec2 vUv; varying float vG;
      void main(){ vec3 c = texture2D(uMap, vUv).rgb; c = mix(c, c * vec3(0.35, 0.36, 0.4), uIslak);
        gl_FragColor = vec4(c * uIsik * clamp(vG, 0.3, 1.3), 1.0); }`,
  });
  const ms = new THREE.Mesh(new THREE.PlaneGeometry(gen, yuk, 24, 32), m); ms.userData.u = u;
  ms.guncelle = (t) => { u.uZaman.value = t; };
  return ms;
}

export class Bolum08 extends Bolum {
  setAdlari() { return ['sokak', 'mahzen']; }
  async ekYukle() { this.dGazete = await dokuYukle('assets/tex/ekstra/gazete.webp'); }
  kur() {
    const S = this.S.sokak, Mz = this.S.mahzen, r = this.motor.renderer;
    // ---------------- A: yağmurlu sokak ----------------
    const gs = this.grup('yagmur');
    const lambalar = S.meta.lambalar.map((l) => B(l));
    for (const l of lambalar) { gs.add(parilti(l, { renk: [1, 0.72, 0.42], boy: 0.8, guc: 0.6 })); gs.add(yansima(l, 0.0, { renk: [1, 0.66, 0.36], guc: 1.1, gen: 0.6 })); }
    gs.add(yagis({ tur: 'yagmur', sayi: 9000, alan: 18, yukseklik: 12, renk: [0.7, 0.75, 0.85], parlak: 0.5, ruzgar: [0.6, 0, -0.2] }));
    const env = ortam(r, 'sokak_yagmur', [{ yon: [0.45, 0.9, -0.4], renk: [20, 11, 5], boy: 2.5 }, { yon: [-0.5, 0.8, 0.5], renk: [8, 4.5, 2], boy: 2 }, { yon: [0, 1, 0], renk: [0.05, 0.06, 0.09], boy: 20 }], [0.004, 0.005, 0.008]);
    this.birikinti = B([2.55, 15.4, 0.0]);
    const su = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ color: 0x020304, roughness: 0.04, metalness: 0.1, envMap: env, envMapIntensity: 2.5, transparent: true, opacity: 0.92 }));
    su.rotation.x = -Math.PI / 2; su.scale.set(1.25, 0.8, 1); su.position.copy(this.birikinti).add(V3(0, 0.004, 0)); su.renderOrder = 1; gs.add(su);
    this.dGazete.anisotropy = 8;
    this.gazete = kagit(this.dGazete, 0.42, 0.58); gs.add(this.gazete);
    this.gGolge = temasGolgesi(0.8, 0.5); gs.add(this.gGolge);
    // gazete yolu (Blender): kaldırım kenarından birikintiye savrulur
    this.gYol = new THREE.CatmullRomCurve3([B([-0.6, 6.5, 0.05]), B([0.3, 8.6, 0.55]), B([1.2, 11.0, 0.25]), B([1.9, 13.2, 0.45]), B([2.4, 15.0, 0.1]), B([2.55, 15.4, 0.008])]);

    // ---------------- B/C: mahzen ----------------
    const gm = this.grup('mahzen');
    const kaz = Mz.meta.kazan, kap = B(Mz.meta.kapak), C = B([kaz.merkez[0], kaz.merkez[1], 0]);
    const envM = ortam(r, 'mahzen', [{ yon: [-0.6, 0.4, 0.5], renk: [12, 9, 6], boy: 2 }, { yon: [0.7, 0.45, 0.1], renk: [12, 9, 6], boy: 2 }, { yon: [0, 1, 0], renk: [0.2, 0.18, 0.15], boy: 16 }], [0.02, 0.018, 0.015]);
    // zincirler: kapağın altından sarkan halkalar; her zincirde küpler
    const zincirler = [], kup = [];
    for (const [rr, n] of [[0.28, 8], [0.5, 14], [0.72, 20], [0.94, 26]]) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rr * 3;
        zincirler.push(V3(C.x + Math.cos(a) * rr, 0, C.z + Math.sin(a) * rr));
      }
    }
    const ust = kap.y - 0.02, ADIM = 0.19, N = 9;
    this.zKok = new THREE.Group(); gm.add(this.zKok);
    const kupG = new THREE.BoxGeometry(0.05, 0.05, 0.05);
    const kupM = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.2, 0.2, 0.19), metalness: 0.75, roughness: 0.45, envMap: envM, envMapIntensity: 1.2 });
    this.kuplar = new THREE.InstancedMesh(kupG, kupM, zincirler.length * N);
    const tel = [];
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    zincirler.forEach((z, i) => {
      for (let k = 0; k < N; k++) {
        e.set(0, Math.random() * 0.5, 0); q.setFromEuler(e);
        mtx.compose(V3(z.x, ust - 0.12 - k * ADIM, z.z), q, V3(1, 1, 1)); this.kuplar.setMatrixAt(i * N + k, mtx);
      }
      tel.push(z.x, ust, z.z, z.x, ust - 0.12 - (N - 1) * ADIM, z.z);
    });
    this.zKok.add(this.kuplar);
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tel, 3));
    this.zKok.add(new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ color: 0x4a4640 })));
    this.zKok.position.set(0, 0, 0);
    // kazanın içinde titreşen ışık
    const kazUst = B([kaz.merkez[0], kaz.merkez[1], kaz.ust]);
    this.icIsik = new THREE.PointLight(0xffd9a8, 0, 6, 2); this.icIsik.position.copy(kazUst).add(V3(0, 0.2, 0)); gm.add(this.icIsik);
    this.icParilti = parilti(kazUst.clone().add(V3(0, 0.05, 0)), { renk: [1, 0.85, 0.6], boy: 2.2, guc: 0.6 }); gm.add(this.icParilti);
    this.tozM = toz({ merkez: B([0, 0.5, 3.0]), boyut: [8, 5.5, 12], sayi: 2600, renk: [1, 0.86, 0.62], parlak: 0.45, boyutCarp: 1.4 }); gm.add(this.tozM);
    this.mahzenLm = 1;

    const g = this.gazete;
    this.cekimler.A = {
      setler: ['sokak'], gruplar: ['yagmur'], yakin: 0.03, uzak: 90, fov: 40, aralik: 0.8, bokeh: 2.6, sal: 0.004,
      kamera: (c, k, h, o) => {
        const u = sstep(0.4, 9.5, c.t + (c.adim >= 1 ? 2.5 : 0));
        const p = this.gYol.getPointAt(u);
        g.position.copy(p).add(V3(0, 0.02, 0));
        const ileri = this.gYol.getTangentAt(Math.min(0.999, u));
        const yer = sstep(0.9, 1, u);                                   // yere değdi: yatar, ıslanır
        g.rotation.set(-Math.PI / 2 * (0.35 + 0.65 * yer) + (1 - yer) * Math.sin(this.zaman * 2.1) * 0.6, Math.atan2(ileri.x, ileri.z) + (1 - yer) * this.zaman * 0.9, (1 - yer) * Math.sin(this.zaman * 1.3) * 0.8);
        g.userData.u.uKivrim.value = 1 - 0.9 * yer;
        g.userData.u.uIslak.value = sstep(0.95, 1, u) * clamp((c.t - 9) / 4);
        this.gGolge.position.set(p.x, 0.003, p.z); this.gGolge.material.opacity = 0.5 * (1 - clamp(p.y / 0.7));
        // kamera: alçaktan takip
        const kp = this.gYol.getPointAt(Math.max(0, u - 0.18));
        k.copy(kp).add(V3(-1.3, 0.35, 1.6)); k.y = Math.max(0.25, k.y);
        h.copy(p).add(V3(0, 0.05, 0)); o.odak = p;
      },
      mood: {
        sis: { renk: [0.012, 0.015, 0.02], sac: [0.35, 0.3, 0.25], yon: B([0, -1, -0.4]), yog: 0.04, max: 80, us: 4 },
        grade: { lift: [0.006, 0.008, 0.012], gain: [0.92, 0.98, 1.08], doyma: 0.45, kontrast: 1.12, vinyet: 0.62, gren: 0.06 },
        bloom: { guc: 1.0, esik: 0.8 }, poz: 1.25,
      },
      basla() { S.isik('gece', 'gece', 0, 0.8); S.nes.Araba.visible = false; },
    };
    const zMerkez = C.clone().setY(1.6);
    this.cekimler.B = {
      setler: ['mahzen'], gruplar: ['mahzen'], yakin: 0.02, uzak: 40, fov: 44, aralik: 0.7, bokeh: 2.2, sal: 0.004,
      gecis: { renk: 0x000000, sure: 0.9, ac: 1.4 },
      kamera: (c, k, h) => {
        const x = sstep(0, 13, c.t);
        k.set(C.x + 0.06, kap.y - 0.25 - 1.55 * x, C.z - 0.04); h.set(C.x + 0.9, kap.y - 0.55 - 1.7 * x, C.z + 0.55);
      },
      odak: (c) => zMerkez.clone().add(V3(0.5, 1.2 - 1.2 * sstep(0, 13, c.t), 0.3)),
      mood: {
        sis: { renk: [0.02, 0.018, 0.016], sac: [0.55, 0.45, 0.32], yon: B([0, 0, -1]), yog: 0.05, max: 30, us: 3 },
        grade: { lift: [0.008, 0.007, 0.006], gain: [1.02, 0.98, 0.9], doyma: 0.7, kontrast: 1.1, vinyet: 0.6, gren: 0.055 },
        bloom: { guc: 1.0, esik: 0.8 }, poz: 1.45,
      },
      basla() { this.zKok.visible = true; },
      her: (c) => {
        Mz.isik('isik', 'isik', 0, 0.75);
        // 3–9 sn: ışık titreşir, sonra söner
        const t = c.t, var_ = sstep(3, 5, t) * (1 - sstep(8, 10.5, t));
        const tit = var_ * (0.55 + 0.45 * Math.sin(t * 23) * Math.sin(t * 7.3 + 1) + 0.25 * Math.sin(t * 51));
        this.icIsik.intensity = 2.2 * Math.max(0, tit); this.icParilti.material.opacity = Math.max(0, tit);
        this.zKok.rotation.y = 0;
      },
    };
    this.cekimler.C = {
      setler: ['mahzen'], gruplar: ['mahzen'], yakin: 0.05, uzak: 40, fov: 42, aralik: 3, bokeh: 1.6, tau: 10, sal: 0.006,
      gecis: { renk: 0x000000, sure: 0.8, ac: 1.6 },
      yol: new KameraYolu([B([1.8, -1.6, 2.3]), B([0.8, -5.5, 2.5]), B([0.2, -11, 2.7])], [B([0, 1, 1.6]), B([0, 1, 1.5]), B([0, 1, 1.4])]),
      odak: () => zMerkez,
      mood: {
        sis: { renk: [0.01, 0.009, 0.008], sac: [0.3, 0.25, 0.2], yon: B([0, 0, -1]), yog: 0.06, max: 30, us: 3 },
        grade: { lift: [0.004, 0.004, 0.004], gain: [0.98, 0.96, 0.92], doyma: 0.55, kontrast: 1.12, vinyet: 0.7, gren: 0.06 },
        bloom: { guc: 0.8, esik: 0.85 }, poz: 1.05,
      },
      basla() { this.icIsik.intensity = 0; this.icParilti.material.opacity = 0; },
      her: (c) => {
        const x = sstep(0, 14, c.t);
        Mz.isik('isik', 'isik', 0, 0.55 * (1 - 0.88 * x));
        this.zKok.rotation.y = Math.sin(this.zaman * 0.6) * 0.012; this.zKok.rotation.z = Math.sin(this.zaman * 0.45) * 0.006;
        this.tozM.userData.u.uParlak.value = 0.45 * (1 - 0.6 * x);
      },
    };
    this.adimCekim = ['A', 'A', 'B', 'C'];
    this.cikisGecisi = { renk: 0x000000, sure: 1.2, ac: 1.6 };
  }
  canli() { for (const g of Object.values(this.gruplar)) if (g.visible) hepsiniGuncelle(g, this.zaman, this.motor.renderer, this.motor.kamera); }
}
