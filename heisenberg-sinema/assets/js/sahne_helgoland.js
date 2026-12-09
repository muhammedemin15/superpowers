// Bölüm 3 — Helgoland, Haziran 1925.
// Çekimler: A alacakaranlıkta denizden adaya yaklaşma (adım 0-1), B pansiyon odası (adım 2), C şafak, uçurumda silüet (adım 3).
import * as THREE from 'three';
import {
  b2t, clamp, sstep, kosinusYumusak, asimptot, lerp, damp, glbYukle, dokuYukle, jsonYukle, binYukle,
  GOK_UNIFORM, GOK_GLSL, noktaDokusu, KameraYolu,
} from './yardimci.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const DERECE = Math.PI / 180;
const yonVektor = (az, el) => V3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));

// ---------------- deniz ----------------
const DENIZ_VS = /* glsl */`
uniform float uZaman, uDalga;
uniform vec3 uMerkez;
varying vec3 vWP; varying vec3 vN; varying float vTepe;
const int NW = 4;
void main() {
  vec3 p = position + vec3(uMerkez.x, 0.0, uMerkez.z);
  float mes = length(p.xz - cameraPosition.xz);
  float f = uDalga * (1.0 - smoothstep(500.0, 2600.0, mes));
  vec2 D[4]; D[0] = normalize(vec2(1.0, 0.35)); D[1] = normalize(vec2(0.7, -0.6)); D[2] = normalize(vec2(-0.2, 1.0)); D[3] = normalize(vec2(0.95, 0.15));
  float L[4]; L[0] = 74.0; L[1] = 41.0; L[2] = 23.0; L[3] = 13.0;
  float A[4]; A[0] = 0.55; A[1] = 0.30; A[2] = 0.15; A[3] = 0.06;
  vec3 o = vec3(0.0); vec3 T = vec3(1.0, 0.0, 0.0); vec3 B = vec3(0.0, 0.0, 1.0); float tepe = 0.0;
  for (int i = 0; i < NW; i++) {
    float k = 6.2831853 / L[i]; float c = sqrt(9.8 / k); float a = A[i] * f; float Q = 0.55 / (k * a * 4.0 + 1e-3);
    Q = min(Q, 0.8);
    float ph = k * (dot(D[i], p.xz) - c * uZaman);
    float s = sin(ph), co = cos(ph);
    o += vec3(Q * a * D[i].x * co, a * s, Q * a * D[i].y * co);
    T += vec3(-Q * D[i].x * D[i].x * a * k * s, D[i].x * a * k * co, -Q * D[i].x * D[i].y * a * k * s);
    B += vec3(-Q * D[i].x * D[i].y * a * k * s, D[i].y * a * k * co, -Q * D[i].y * D[i].y * a * k * s);
    tepe += s * A[i];
  }
  p += o;
  vN = normalize(cross(B, T)); vWP = p; vTepe = tepe;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const DENIZ_FS = /* glsl */`
${GOK_GLSL}
uniform sampler2D uNormal, uKiyi;
uniform vec4 uKiyiAlan;
uniform vec3 uDerin, uSacil, uKopukRenk, uIsik, uIsikYon;
uniform float uZaman, uParlama;
varying vec3 vWP; varying vec3 vN; varying float vTepe;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gur(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec3 Vr = cameraPosition - vWP; float mes = length(Vr); vec3 V = Vr / mes;
  vec3 n1 = texture2D(uNormal, vWP.xz / 31.0 + vec2(uZaman * 0.011, uZaman * 0.006)).xyz * 2.0 - 1.0;
  vec3 n2 = texture2D(uNormal, vWP.xz / 9.0 + vec2(-uZaman * 0.017, uZaman * 0.013)).xyz * 2.0 - 1.0;
  vec3 n3 = texture2D(uNormal, vWP.xz / 140.0 + vec2(uZaman * 0.004, -uZaman * 0.003)).xyz * 2.0 - 1.0;
  float uz = 1.0 - smoothstep(60.0, 2200.0, mes);
  vec2 dn = (n1.xy * 0.6 + n2.xy * 0.45 * (1.0 - smoothstep(20.0, 400.0, mes)) + n3.xy * 0.5) * (0.35 + 0.65 * uz);
  vec3 N = normalize(vN + vec3(dn.x, 0.0, dn.y) * 0.9);
  float nv = max(dot(N, V), 0.0);
  float F = 0.02 + 0.98 * pow(1.0 - nv, 5.0);
  vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.002;
  vec3 yans = gokRenk(normalize(R));
  vec3 su = uDerin + uSacil * (0.35 + 0.9 * clamp(vTepe + 0.4, 0.0, 1.2)) * (0.5 + 0.5 * max(dot(-V, uIsikYon), 0.0));
  vec3 H = normalize(uIsikYon + V);
  float nh = max(dot(N, H), 0.0);
  float sp = pow(nh, 900.0) * 90.0 + pow(nh, 120.0) * 2.5 + pow(nh, 18.0) * 0.08;
  vec3 c = mix(su, yans, F) + uIsik * sp * uParlama * mix(0.6, 1.0, uz);
  vec2 kuv = vec2((vWP.x - uKiyiAlan.x) / (uKiyiAlan.y - uKiyiAlan.x), (-vWP.z - uKiyiAlan.z) / (uKiyiAlan.w - uKiyiAlan.z));
  float sdf = texture2D(uKiyi, kuv).r * 140.0 - 120.0;
  float sig = smoothstep(-80.0, -2.0, sdf);
  c = mix(c, c * 0.75 + uSacil * 1.4, sig * 0.45);
  float dalgaK = sin(sdf * 0.9 + uZaman * 1.3 + gur(vWP.xz * 0.05) * 6.0) * 0.5 + 0.5;
  float kop = smoothstep(-12.0, -2.0, sdf) * (1.0 - smoothstep(-0.6, 0.8, sdf));
  kop *= smoothstep(0.42, 0.85, gur(vWP.xz * 0.35 + uZaman * 0.15) * 0.6 + gur(vWP.xz * 1.3 - uZaman * 0.3) * 0.4 + dalgaK * 0.35 - 0.1);
  kop += smoothstep(0.62, 0.95, vTepe) * 0.25 * gur(vWP.xz * 0.6 + uZaman * 0.2) * uz;
  c = mix(c, uKopukRenk, clamp(kop, 0.0, 1.0) * 0.8);
  gl_FragColor = vec4(c, 1.0);
}`;

function denizGeometrisi(halka, dilim, rMax = 16000, r0 = 2.0) {
  const k = Math.log(rMax / r0 + 1) / halka;
  const pos = [0, 0, 0], idx = [];
  for (let i = 1; i <= halka; i++) {
    const r = r0 * (Math.exp(i * k) - 1);
    for (let j = 0; j < dilim; j++) { const a = (j / dilim) * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); }
  }
  for (let j = 0; j < dilim; j++) idx.push(0, 1 + ((j + 1) % dilim), 1 + j);
  for (let i = 1; i < halka; i++) {
    const a0 = 1 + (i - 1) * dilim, a1 = 1 + i * dilim;
    for (let j = 0; j < dilim; j++) {
      const j1 = (j + 1) % dilim;
      idx.push(a0 + j, a0 + j1, a1 + j, a0 + j1, a1 + j1, a1 + j);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(V3(), rMax * 2);
  return g;
}

// ---------------- çimen ----------------
const CIM_VS = /* glsl */`
uniform float uZaman, uRuzgar;
varying float vY; varying vec3 vWP; varying vec3 vRenk; varying vec3 vNor;
float h11(float x) { return fract(sin(x * 91.7) * 43758.5453); }
void main() {
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  float id = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 1.13;
  float y = position.y; vY = y;
  float hh = length(vec3(instanceMatrix[1].xyz));
  float r = sin(uZaman * 1.7 + wp.x * 0.35 + wp.z * 0.21) * 0.6 + sin(uZaman * 3.1 + id) * 0.25 + 0.5;
  wp.x += (r * 0.18 + 0.12) * uRuzgar * y * y * hh;
  wp.z += (r * 0.07) * uRuzgar * y * y * hh;
  float t = h11(id);
  vRenk = mix(vec3(0.10, 0.17, 0.04), vec3(0.24, 0.30, 0.08), t);
  if (t > 0.965) vRenk = vec3(0.75, 0.22, 0.42);           // deniz pembesi (Armeria) ucu
  vNor = normalize((modelMatrix * instanceMatrix * vec4(0.0, 0.25, 1.0, 0.0)).xyz);
  vWP = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const CIM_FS = /* glsl */`
uniform vec3 uIsikYon, uIsikRenk, uGokRenk, uYerRenk;
varying float vY; varying vec3 vWP; varying vec3 vRenk; varying vec3 vNor;
void main() {
  vec3 V = normalize(cameraPosition - vWP);
  vec3 taban = mix(vRenk * 0.35, vRenk * (vRenk.r > 0.5 ? 1.0 : 1.6) + vec3(0.04, 0.05, 0.0), vY);
  float dif = 0.5 + 0.5 * dot(normalize(vNor), uIsikYon);
  float arka = pow(max(dot(-V, uIsikYon), 0.0), 5.0) * vY * 2.2;
  vec3 c = taban * (mix(uYerRenk, uGokRenk, vY) * 0.9 + uIsikRenk * dif * 0.45) + taban * uIsikRenk * arka;
  gl_FragColor = vec4(c, 1.0);
}`;

function bicakGeometrisi() {
  const g = new THREE.BufferGeometry();
  const p = [], ix = [];
  const N = 4;
  for (let i = 0; i <= N; i++) {
    const y = i / N, w = 0.035 * (1 - y * 0.85), bük = y * y * 0.12;
    p.push(-w, y, bük, w, y, bük);
  }
  for (let i = 0; i < N; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  return g;
}

// ---------------- deniz feneri huzmesi ----------------
const HUZME_VS = /* glsl */`
varying float vU; varying vec3 vN; varying vec3 vWP;
void main() { vU = uv.y; vN = normalize(normalMatrix * normal); vec4 w = modelMatrix * vec4(position, 1.0); vWP = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w; }`;
const HUZME_FS = /* glsl */`
uniform vec3 uRenk; uniform float uGuc;
varying float vU; varying vec3 vN; varying vec3 vWP;
void main() {
  vec3 V = normalize((viewMatrix * vec4(cameraPosition - vWP, 0.0)).xyz);
  float kenar = pow(abs(dot(normalize(vN), V)), 1.6);
  float boy = pow(vU, 2.2);
  gl_FragColor = vec4(uRenk * uGuc * kenar * boy, 1.0);
}`;

// ---------------- pencere dışı (gece) ----------------
const GECE_FS = /* glsl */`
uniform float uZaman; varying vec2 vUv;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  float ufuk = 0.42;
  vec3 gok = mix(vec3(0.035, 0.05, 0.11), vec3(0.008, 0.012, 0.035), smoothstep(ufuk, 1.0, vUv.y));
  gok += vec3(0.08, 0.06, 0.09) * exp(-abs(vUv.y - ufuk) * 18.0);
  float y = step(0.997, h21(floor(vUv * vec2(400.0, 250.0)))) * smoothstep(ufuk + 0.05, 0.9, vUv.y);
  gok += y * 0.5;
  vec3 deniz = vec3(0.01, 0.016, 0.03);
  float pir = smoothstep(0.08, 0.0, abs(vUv.x - 0.62)) * step(vUv.y, ufuk);
  pir *= step(0.6, h21(floor(vec2(vUv.x * 90.0, vUv.y * 140.0 + uZaman * 2.0))));
  deniz += pir * vec3(0.25, 0.28, 0.35) * (1.0 - (ufuk - vUv.y) * 2.0);
  gl_FragColor = vec4(vUv.y > ufuk ? gok : deniz, 1.0);
}`;

// ---------------- tayf çizgileri (prizmadan duvara) ----------------
const TAYF_FS = /* glsl */`
uniform float uGuc, uZaman; varying vec2 vUv;
vec3 cizgi(float x, float m, float w, vec3 c) { return c * exp(-pow((x - m) / w, 2.0)); }
void main() {
  float x = vUv.x;
  vec3 c = cizgi(x, 0.86, 0.018, vec3(1.0, 0.08, 0.04)) * 1.2
         + cizgi(x, 0.44, 0.015, vec3(0.05, 0.75, 1.0))
         + cizgi(x, 0.27, 0.014, vec3(0.25, 0.2, 1.0)) * 0.9
         + cizgi(x, 0.17, 0.012, vec3(0.45, 0.05, 1.0)) * 0.6;
  c += vec3(0.5, 0.35, 0.25) * 0.05 * exp(-pow((x - 0.5) / 0.45, 2.0));
  float dik = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
  float titre = 0.92 + 0.08 * sin(uZaman * 9.0) * sin(uZaman * 13.7);
  gl_FragColor = vec4(c * dik * uGuc * titre * 2.2, 1.0);
}`;
const BASIT_VS = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

export class HelgolandBolumu {
  constructor(motor) {
    this.motor = motor;
    this.cikisGecisi = { renk: 0xfff3dc, sure: 1.2, ac: 1.6 };   // şafaktan beyaza açılma
    this.ada = new THREE.Scene();
    this.oda = new THREE.Scene();
    this.zaman = 0;
    this.cekim = null;
    this.kam = V3(); this.hed = V3(); this.odak = V3();
    this.token = 0;
    this.hazir = false;
  }

  async yukle() {
    const set = this.motor.varlikSeti;
    const [ada, oda, sil, meta, odaMeta, gokMeta, gokA, gokS, kiyi, denizN, lm, yorunge, cimD, zemin] = await Promise.all([
      glbYukle(`assets/models/ada_${set}.glb`), glbYukle(`assets/models/oda_${set}.glb`), glbYukle('assets/models/siluet.glb'),
      jsonYukle('assets/data/ada_meta.json'), jsonYukle('assets/data/oda_meta.json'), jsonYukle('assets/data/gok_meta.json'),
      dokuYukle(`assets/tex/gok_alacakaranlik_${set}.jpg`, { mip: false }), dokuYukle(`assets/tex/gok_safak_${set}.jpg`, { mip: false }),
      dokuYukle('assets/tex/kiyi.webp', { srgb: false }), dokuYukle('assets/tex/deniz_normal.webp', { srgb: false, tekrar: true }),
      dokuYukle(`assets/tex/oda_lightmap_${set}.webp`), dokuYukle('assets/tex/defter_yorunge.webp'),
      dokuYukle('assets/tex/cim_detay.webp', { tekrar: true }), binYukle('assets/data/zemin_siluet.bin'),
    ]);
    this.meta = meta; this.odaMeta = odaMeta; this.gokMeta = gokMeta;
    this.gokDoku = { alacakaranlik: gokA, safak: gokS };
    this.zemin = new Float32Array(zemin);
    this.adaKur(ada.scene, kiyi, denizN, cimD);
    this.siluetKur(sil.scene);
    this.odaKur(oda.scene, lm, yorunge);
    this.cekimleriKur();
    this.motor.dinleyiciler.add((k) => this.kademeDegisti(k));
    this.kademeDegisti(this.motor.k);
    this.hazir = true;
  }

  // ---------- ada dünyası ----------
  adaKur(gltf, kiyi, denizN, cimD) {
    const S = this.ada;
    // gökyüzü
    this.gokU = GOK_UNIFORM();
    const gok = new THREE.Mesh(new THREE.SphereGeometry(24000, 64, 32), new THREE.ShaderMaterial({
      uniforms: this.gokU, side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p; }',
      fragmentShader: `${GOK_GLSL}\nvarying vec3 vD; void main(){ gl_FragColor = vec4(gokRenk(normalize(vD)), 1.0); }`,
    }));
    gok.renderOrder = -10; gok.frustumCulled = false; this.gok = gok; S.add(gok);
    // deniz
    const m = this.meta.kiyi;
    this.denizU = {
      ...this.gokU, uZaman: { value: 0 }, uDalga: { value: 1 }, uMerkez: { value: V3() }, uNormal: { value: denizN }, uKiyi: { value: kiyi },
      uKiyiAlan: { value: new THREE.Vector4(m.x0, m.x1, m.y0, m.y1) }, uDerin: { value: new THREE.Color() }, uSacil: { value: new THREE.Color() },
      uKopukRenk: { value: new THREE.Color() }, uIsik: { value: new THREE.Color() }, uIsikYon: { value: V3(0, 0.1, -1) }, uParlama: { value: 1 },
    };
    this.denizMat = new THREE.ShaderMaterial({ uniforms: this.denizU, vertexShader: DENIZ_VS, fragmentShader: DENIZ_FS });
    this.deniz = new THREE.Mesh(denizGeometrisi(this.motor.kademe >= 2 ? 190 : 130, this.motor.kademe >= 2 ? 320 : 200), this.denizMat);
    this.deniz.frustumCulled = false; S.add(this.deniz);
    // ada
    this.cimD = cimD;
    gltf.traverse((o) => {
      if (!o.isMesh) return;
      const mt = o.material;
      if (o.name === 'AdaUst' || o.name === 'AdaYamac') {
        mt.roughness = 0.95; mt.metalness = 0; mt.aoMapIntensity = 1.0; mt.normalScale?.set(1, 1);
        o.receiveShadow = true;
        if (o.name === 'AdaUst') this.detayEkle(mt);
      }
      if (o.name === 'Evler') { this.evMat = mt; mt.emissive = new THREE.Color(1, 0.72, 0.42); o.receiveShadow = true; }
      if (o.name === 'FenerCam') { this.fenerMat = mt; }
    });
    S.add(gltf);
    this.adaGltf = gltf;
    // ışıklar
    this.hemi = new THREE.HemisphereLight(0xaab4d0, 0x101418, 1); S.add(this.hemi);
    this.gunes = new THREE.DirectionalLight(0xffffff, 1);
    this.gunes.shadow.mapSize.set(2048, 2048); this.gunes.shadow.bias = -0.0004; this.gunes.shadow.normalBias = 0.04;
    const sc = this.gunes.shadow.camera; sc.left = -18; sc.right = 18; sc.top = 18; sc.bottom = -18; sc.near = 1; sc.far = 300;
    S.add(this.gunes, this.gunes.target);
    // deniz feneri huzmesi ve parıltı
    const fp = b2t(this.meta.fener);
    const kon = new THREE.ConeGeometry(34, 1100, 32, 1, true);
    kon.translate(0, -550, 0); kon.rotateX(Math.PI / 2);   // tepe noktası orijinde, +z boyunca
    this.huzmeU = { uRenk: { value: new THREE.Color(1.0, 0.85, 0.6) }, uGuc: { value: 0.35 } };
    const hm = new THREE.ShaderMaterial({ uniforms: this.huzmeU, vertexShader: HUZME_VS, fragmentShader: HUZME_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const uvs = kon.attributes.uv; // uv.y: 1 tepe .. 0 taban -> tepeye yakın parlak
    this.huzme = new THREE.Group(); this.huzme.position.copy(fp);
    const h1 = new THREE.Mesh(kon, hm), h2 = new THREE.Mesh(kon, hm); h2.rotation.y = Math.PI;
    this.huzme.add(h1, h2); S.add(this.huzme);
    this.parilti = new THREE.Sprite(new THREE.SpriteMaterial({ map: noktaDokusu(), color: new THREE.Color(4, 3.1, 2), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    this.parilti.position.copy(fp); this.parilti.scale.setScalar(22); S.add(this.parilti);
    // martılar
    this.martiKur();
  }

  detayEkle(mt) {
    const u = { uCim: { value: this.cimD } };
    mt.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = 'varying vec3 vDWP;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvDWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform sampler2D uCim;\nvarying vec3 vDWP;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float dMes = distance(cameraPosition, vDWP);
        vec3 dt = texture2D(uCim, vDWP.xz / 1.7).rgb * texture2D(uCim, vDWP.xz / 7.3 + 0.37).rgb * 4.0;
        diffuseColor.rgb *= mix(vec3(1.0), dt, (1.0 - smoothstep(15.0, 90.0, dMes)) * 0.75);`);
    };
    mt.customProgramCacheKey = () => 'ada-detay';
  }

  martiKur() {
    const g = new THREE.BufferGeometry();
    // gövde + iki kanat (m)
    const p = [0, 0, -0.25, 0.06, 0, 0.2, -0.06, 0, 0.2, 0, 0.02, -0.1, 0.55, 0.05, 0.0, 0, 0.02, 0.12, 0, 0.02, -0.1, -0.55, 0.05, 0.0, 0, 0.02, 0.12,
      0.55, 0.05, 0.0, 0.85, -0.04, 0.1, 0.4, 0.04, 0.12, -0.55, 0.05, 0.0, -0.85, -0.04, 0.1, -0.4, 0.04, 0.12];
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
    const mt = new THREE.MeshLambertMaterial({ color: 0xd8d8d0, side: THREE.DoubleSide });
    this.martiU = { uZaman: { value: 0 } };
    mt.onBeforeCompile = (sh) => {
      sh.uniforms.uZaman = this.martiU.uZaman;
      sh.vertexShader = 'uniform float uZaman;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float ph = uZaman * 7.0 + float(gl_InstanceID) * 1.7;
        float kan = sin(ph) * 0.5 + sin(ph * 0.5) * 0.15;
        transformed.y += kan * abs(transformed.x) * 0.9;`);
    };
    const n = 20;
    this.martilar = new THREE.InstancedMesh(g, mt, n);
    this.martilar.frustumCulled = false;
    this.martiVeri = Array.from({ length: n }, (_, i) => ({ r: 30 + Math.random() * 90, h: 25 + Math.random() * 45, w: (0.08 + Math.random() * 0.07) * (Math.random() < 0.5 ? -1 : 1), a: Math.random() * 6.28, s: 1.6 + Math.random() * 0.5 }));
    this.ada.add(this.martilar);
  }

  siluetKur(sil) {
    const m = this.meta.siluet;
    this.S = b2t(m.konum);
    this.bakis = V3(m.bakis[0], 0, -m.bakis[1]).normalize();
    this.sag = V3(-this.bakis.z, 0, this.bakis.x);
    sil.position.copy(this.S).add(V3(0, -0.05, 0));
    sil.rotation.y = Math.atan2(-this.bakis.x, -this.bakis.z);
    sil.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material.roughness = 1; o.material.color.setRGB(0.012, 0.011, 0.01); } });
    this.siluet = sil; this.ada.add(sil);
    // çimen: silüetin çevresinde, kameranın önünde
    const geo = bicakGeometrisi();
    this.cimU = { uZaman: { value: 0 }, uRuzgar: { value: 1 }, uIsikYon: { value: V3(0, 0.1, -1) }, uIsikRenk: { value: new THREE.Color() }, uGokRenk: { value: new THREE.Color() }, uYerRenk: { value: new THREE.Color() } };
    const mt = new THREE.ShaderMaterial({ uniforms: this.cimU, vertexShader: CIM_VS, fragmentShader: CIM_FS, side: THREE.DoubleSide });
    const max = 26000;
    this.cim = new THREE.InstancedMesh(geo, mt, max); this.cim.frustumCulled = false;
    const z = this.meta.zemin; const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = V3(), ps = V3();
    const merkez = this.S.clone().addScaledVector(this.bakis, -3);
    let i = 0, deneme = 0;
    while (i < max && deneme < max * 6) {
      deneme++;
      const r = Math.pow(Math.random(), 0.75) * 20, a = Math.random() * Math.PI * 2;
      const x = merkez.x + Math.cos(a) * r, zt = merkez.z + Math.sin(a) * r;
      const by = -zt;   // blender y
      const h = this.zeminH(x, by), hx = this.zeminH(x + 0.5, by), hy = this.zeminH(x, by + 0.5);
      if (h === null || hx === null || hy === null) continue;
      if (Math.hypot(hx - h, hy - h) / 0.5 > 0.45) continue;            // uçurum yüzü değil
      if (h < this.S.y - 2.5) continue;
      q.setFromEuler(new THREE.Euler((Math.random() - 0.5) * 0.4, Math.random() * Math.PI, (Math.random() - 0.5) * 0.4));
      const boy = 0.16 + Math.random() * Math.random() * 0.42;
      sc.set(1 + Math.random() * 0.6, boy, 1);
      ps.set(x, h - 0.03, zt);
      mat.compose(ps, q, sc); this.cim.setMatrixAt(i++, mat);
    }
    this.cimSayi = i; this.cim.count = i;
    this.ada.add(this.cim);
  }

  zeminH(bx, by) {
    const z = this.meta.zemin;
    const fx = (bx - z.x0) / z.adim, fy = (by - z.y0) / z.adim;
    if (fx < 0 || fy < 0 || fx >= z.n - 1 || fy >= z.n - 1) return null;
    const ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, n = z.n, H = this.zemin;
    const a = H[iy * n + ix], b = H[iy * n + ix + 1], c = H[(iy + 1) * n + ix], d = H[(iy + 1) * n + ix + 1];
    return lerp(lerp(a, b, tx), lerp(c, d, tx), ty);
  }

  // ---------- oda ----------
  odaKur(gltf, lm, yorunge) {
    const M = this.odaMeta;
    lm.flipY = false; lm.channel = 1; lm.colorSpace = THREE.SRGBColorSpace;
    this.lmGuc = M.lightmap.lmax * Math.PI * 0.85;   // three: ışınım × albedo/π
    this.odaMatler = [];
    gltf.traverse((o) => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const mt of mats) {
        if (/Cam|Prizma/.test(mt.name)) { mt.transparent = true; mt.depthWrite = false; mt.roughness = 0.05; mt.envMapIntensity = 0; mt.opacity = /Prizma/.test(mt.name) ? 0.35 : 0.14; continue; }
        if (/Pirinc/.test(mt.name)) { mt.metalness = 0.1; mt.roughness = 0.4; mt.emissive?.setRGB(0.2, 0.1, 0.035); }
        mt.lightMap = lm; mt.lightMapIntensity = this.lmGuc; this.odaMatler.push(mt);
      }
      if (o.name === 'DefterSag') this.sagSayfa = o;
    });
    this.oda.add(gltf);
    // yörünge katmanı
    this.yorungeMat = new THREE.MeshStandardMaterial({ map: yorunge, transparent: true, lightMap: lm, lightMapIntensity: this.lmGuc, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false, roughness: 0.6 });
    if (this.sagSayfa) { const k = new THREE.Mesh(this.sagSayfa.geometry, this.yorungeMat); k.position.copy(this.sagSayfa.position); k.quaternion.copy(this.sagSayfa.quaternion); k.scale.copy(this.sagSayfa.scale); this.sagSayfa.parent.add(k); this.odaMatler.push(this.yorungeMat); }
    // alev ve hale
    const nd = noktaDokusu();
    this.alev = new THREE.Sprite(new THREE.SpriteMaterial({ map: nd, color: new THREE.Color(6, 3.2, 1.2), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    this.alev.position.copy(b2t(M.alev)).add(V3(0, -0.03, 0)); this.alev.scale.set(0.028, 0.06, 1);
    this.hale = new THREE.Sprite(new THREE.SpriteMaterial({ map: nd, color: new THREE.Color(1.2, 0.6, 0.25), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6 }));
    this.hale.position.copy(this.alev.position); this.hale.scale.setScalar(0.5);
    this.oda.add(this.alev, this.hale);
    // pencere dışı
    this.geceU = { uZaman: { value: 0 } };
    const p = M.pencere; const gece = new THREE.Mesh(new THREE.PlaneGeometry(9, 5.5), new THREE.ShaderMaterial({ uniforms: this.geceU, vertexShader: BASIT_VS, fragmentShader: GECE_FS }));
    gece.position.copy(b2t([(p.x0 + p.x1) / 2, p.y + 3.5, 1.55])); this.oda.add(gece);
    // tayf
    this.tayfU = { uGuc: { value: 0 }, uZaman: { value: 0 } };
    const td = M.tayf_duvar;
    const tayf = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.2), new THREE.ShaderMaterial({ uniforms: this.tayfU, vertexShader: BASIT_VS, fragmentShader: TAYF_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    tayf.position.copy(b2t(td.merkez)); tayf.rotation.y = -Math.PI / 2; this.oda.add(tayf);
    this.tayfMerkez = tayf.position.clone();
    // toz
    this.tozKur();
  }

  tozKur() {
    const n = 1400, pos = new Float32Array(n * 3), tohum = new Float32Array(n);
    const merkez = b2t([3.05, 3.2, 1.15]);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = merkez.x + (Math.random() - 0.5) * 1.6; pos[i * 3 + 1] = merkez.y + (Math.random() - 0.5) * 1.0; pos[i * 3 + 2] = merkez.z + (Math.random() - 0.5) * 1.6;
      tohum[i] = Math.random();
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('tohum', new THREE.BufferAttribute(tohum, 1));
    this.tozU = { uZaman: { value: 0 }, uAlev: { value: this.alev.position.clone() }, uHarita: { value: noktaDokusu() }, uOlcek: { value: innerHeight } };
    const mt = new THREE.ShaderMaterial({
      uniforms: this.tozU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `uniform float uZaman, uOlcek; uniform vec3 uAlev; attribute float tohum; varying float vP;
        void main(){ vec3 p = position; float t = uZaman * (0.02 + tohum * 0.03);
          p += vec3(sin(t * 6.0 + tohum * 40.0) * 0.12, sin(t * 4.0 + tohum * 17.0) * 0.08 + t * 0.15 - floor(t * 0.15 + tohum) , cos(t * 5.0 + tohum * 23.0) * 0.12);
          float d = distance(p, uAlev); vP = 0.25 / (0.05 + d * d) * (0.5 + 0.5 * sin(uZaman * 0.7 + tohum * 30.0));
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = (0.0035 + tohum * 0.004) * uOlcek / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D uHarita; varying float vP; void main(){ vec4 t = texture2D(uHarita, gl_PointCoord); gl_FragColor = vec4(vec3(1.0, 0.72, 0.45) * vP * t.a * 0.5, 1.0); }`,
    });
    this.toz = new THREE.Points(g, mt); this.toz.frustumCulled = false; this.oda.add(this.toz);
  }

  // ---------- çekimler ----------
  cekimleriKur() {
    const B = (a) => b2t(a);
    this.yolA = new KameraYolu(
      [B([-1500, -260, 13]), B([-1180, -215, 15]), B([-880, -175, 19]), B([-640, -150, 23]), B([-480, -150, 27])],
      [B([-120, 250, 30]), B([-140, 170, 34]), B([-180, 80, 38]), B([-215, -20, 42]), B([-230, -110, 46])],
    );
    const pm = this.meta.pencere;
    this.pencere = B(pm.konum); this.pencereN = V3(pm.normal[0], 0, -pm.normal[1]).normalize();
    const om = this.odaMeta;
    this.defter = B([om.defter.merkez[0] + 0.05, om.defter.merkez[1] - 0.02, om.defter.merkez[2] + 0.02]);
    this.yolB = new KameraYolu([B([2.5, 2.66, 1.2]), B([2.57, 2.71, 1.15]), B([2.64, 2.76, 1.11])], [this.defter.clone(), this.defter.clone().add(V3(0.02, 0.01, 0)), this.defter.clone().add(V3(0.05, 0.02, 0))]);
    // şafak: silüetin arkasından vinç
    const S = this.S, b = this.bakis, r = this.sag;
    const yer = (v) => { const h = this.zeminH(v.x, -v.z); return h === null ? S.y : h; };
    const k0 = S.clone().addScaledVector(b, -3.6).addScaledVector(r, -0.95); k0.y = yer(k0) + 1.05;
    const k1 = S.clone().addScaledVector(b, -4.8).addScaledVector(r, -1.2); k1.y = yer(k1) + 1.8;
    const k2 = S.clone().addScaledVector(b, -6.2).addScaledVector(r, -1.45); k2.y = yer(k2) + 2.6;
    const h0 = S.clone().addScaledVector(b, 60).add(V3(0, 2.6, 0)), h1 = S.clone().addScaledVector(b, 60).add(V3(0, 0.8, 0)), h2 = S.clone().addScaledVector(b, 60).add(V3(0, -0.6, 0));
    this.yolC = new KameraYolu([k0, k1, k2], [h0, h1, h2]);
  }

  fovAyarla(dikey) {
    const a = this.motor.kamera.aspect;
    const yatayMin = 2 * Math.atan(Math.tan(dikey * DERECE / 2) * Math.max(a, 1.25)) / DERECE;   // dar ekranda yatay açıyı koru
    const f = a < 1.25 ? 2 * Math.atan(Math.tan(yatayMin * DERECE / 2) / a) / DERECE : dikey;
    return Math.min(f, 75);
  }

  moodUygula(ad) {
    this.mood = ad;
    const g = this.gokMeta[ad], u = this.gokU, M = this.motor;
    u.uGok.value = this.gokDoku[ad]; u.uGokAlt.value = g.alt_derece;
    const dusk = ad === 'alacakaranlik';
    // güneş azimutu (pusula, rad): alacakaranlıkta parıltı kadrajın solunda; şafakta silüetin önünde
    const bakisAz = Math.atan2(this.bakis.x, -this.bakis.z);
    const az = dusk ? -62 * DERECE : bakisAz - 7 * DERECE;   // alacakaranlık: kuzeybatıda batmış güneşin parıltısı
    u.uGokRot.value = az - g.gunes_azimut;
    const el = dusk ? 6 * DERECE : g.gunes_yukseklik;
    const sy = yonVektor(az, el); this.gunesYon = sy;
    u.uGunesYon.value.copy(sy);
    const gr = new THREE.Color(...g.gunes_rengi);
    u.uGunesRenk.value.copy(gr);
    u.uGokParlak.value = dusk ? 0.95 : 0.8;
    u.uGunesDisk.value = dusk ? 0 : 60; u.uGunesHale.value = dusk ? 0 : 1.4;
    u.uUfukAlti.value.setRGB(...(dusk ? [0.04, 0.045, 0.07] : [0.12, 0.11, 0.11]));
    const ufuk = new THREE.Color(...g.ufuk_rengi).multiplyScalar(u.uGokParlak.value);
    const tepe = new THREE.Color(...g.tepe_rengi).multiplyScalar(u.uGokParlak.value);
    // ışıklar
    this.hemi.color.copy(tepe).multiplyScalar(dusk ? 3.2 : 1.6); this.hemi.groundColor.setRGB(...(dusk ? [0.05, 0.05, 0.07] : [0.1, 0.08, 0.07]));
    this.hemi.intensity = dusk ? 1 : 0.55;
    this.gunes.color.copy(dusk ? new THREE.Color(1.0, 0.62, 0.66) : new THREE.Color(1.0, 0.72, 0.46)); this.gunes.intensity = dusk ? 1.5 : 3.4;
    this.gunes.castShadow = !dusk;
    this.gunes.position.copy(this.S).addScaledVector(sy, 120); this.gunes.target.position.copy(this.S);
    // deniz
    const D = this.denizU;
    D.uDerin.value.setRGB(...(dusk ? [0.006, 0.01, 0.02] : [0.01, 0.02, 0.028]));
    D.uSacil.value.setRGB(...(dusk ? [0.012, 0.02, 0.035] : [0.05, 0.06, 0.06]));
    D.uKopukRenk.value.copy(tepe).multiplyScalar(dusk ? 1.1 : 1.3);
    D.uIsik.value.copy(this.gunes.color).multiplyScalar(dusk ? 0.25 : 2.4); D.uIsikYon.value.copy(sy); D.uParlama.value = dusk ? 0.35 : 1.0;
    // yapılar
    if (this.evMat) this.evMat.emissiveIntensity = dusk ? 5 : 0.12;
    if (this.fenerMat) this.fenerMat.emissiveIntensity = dusk ? 9 : 1.2;
    this.huzme.visible = dusk; this.parilti.visible = dusk;
    this.siluet.visible = !dusk; this.cim.visible = !dusk;
    this.martilar.material.color.setRGB(...(dusk ? [0.22, 0.22, 0.25] : [0.95, 0.9, 0.85]));
    // çimen ışığı
    this.cimU.uIsikYon.value.copy(sy); this.cimU.uIsikRenk.value.copy(this.gunes.color).multiplyScalar(this.gunes.intensity * 0.55);
    this.cimU.uGokRenk.value.copy(tepe).multiplyScalar(1.3); this.cimU.uYerRenk.value.setRGB(0.09, 0.08, 0.06);
    // sis
    const s = M.sis.uniforms;
    s.get('uSisRenk').value.copy(ufuk).multiplyScalar(dusk ? 0.75 : 0.6);
    s.get('uSacilimRenk').value.copy(dusk ? new THREE.Color(0.06, 0.03, 0.04) : new THREE.Color(1.6, 0.85, 0.42));
    s.get('uGunesYon').value.copy(sy); s.get('uSacilimUs').value = dusk ? 6 : 7;
    s.get('uYogunluk').value = dusk ? 0.00042 : 0.00034; s.get('uDusme').value = dusk ? 0.012 : 0.014; s.get('uTaban').value = 0;
    s.get('uGokSis').value = dusk ? 0.3 : 0.18; s.get('uMaxMesafe').value = 9000; s.get('uBaslangic').value = 0;
    // derecelendirme
    const G = M.grade.uniforms;
    G.get('uLift').value.set(...(dusk ? [0.012, 0.014, 0.03] : [0.01, 0.006, 0.0]));
    G.get('uGamma').value.set(1, 1, 1);
    G.get('uGain').value.set(...(dusk ? [1.0, 0.97, 1.08] : [1.06, 0.98, 0.88]));
    G.get('uTon').value.set(1, 1, 1);
    G.get('uDoyma').value = dusk ? 1.12 : 1.08; G.get('uKontrast').value = dusk ? 1.06 : 1.13;
    G.get('uVinyet').value = 0.42; G.get('uGren').value = 0.03;
    M.bloom.intensity = dusk ? 0.9 : 0.75; M.bloom.luminanceMaterial.threshold = dusk ? 0.7 : 0.95;
    M.gunesMesh.position.copy(this.S).addScaledVector(sy, 15000);
  }

  odaModu() {
    const M = this.motor, s = M.sis.uniforms, G = M.grade.uniforms;
    s.get('uSisRenk').value.setRGB(0.05, 0.03, 0.018); s.get('uSacilimRenk').value.setRGB(0.35, 0.2, 0.08);
    s.get('uGunesYon').value.copy(this.alev.position).sub(b2t([2.3, 2.6, 1.2])).normalize();
    s.get('uSacilimUs').value = 8; s.get('uYogunluk').value = 0.05; s.get('uDusme').value = 0.0001; s.get('uTaban').value = 0;
    s.get('uGokSis').value = 0; s.get('uMaxMesafe').value = 30; s.get('uBaslangic').value = 0.3;
    G.get('uLift').value.set(0.01, 0.006, 0.004); G.get('uGamma').value.set(1, 1, 1); G.get('uGain').value.set(1.04, 0.99, 0.9);
    G.get('uTon').value.set(1, 1, 1); G.get('uDoyma').value = 0.95; G.get('uKontrast').value = 1.08; G.get('uVinyet').value = 0.55; G.get('uGren').value = 0.04;
    M.bloom.intensity = 0.8; M.bloom.luminanceMaterial.threshold = 0.85;
  }

  kademeDegisti(k) {
    if (this.cim) this.cim.count = Math.min(this.cimSayi, k.cim);
    if (this.martilar) this.martilar.count = k.martı;
    if (this.toz) this.toz.geometry.setDrawRange(0, k.toz);
  }

  // ---------- akış ----------
  /** Bölüme gir. yon: +1 ileri, -1 geri */
  async giris(adim, yon) { this.cekimSec(adim, yon, true); }

  adim(k, yon) { if (this.hazir) this.cekimSec(k, yon, false); }   // yüklenirken atılan adım: giriş güncel adımı kullanır

  async cekimSec(k, yon, ilk) {
    const t = ++this.token;
    const M = this.motor;
    const hedefCekim = k <= 1 ? 'A' : k === 2 ? 'B' : 'C';
    if (!ilk && hedefCekim === 'A' && this.cekim?.ad === 'A') return;   // A içinde adım: kamera akmaya devam eder
    if (!ilk && yon > 0 && hedefCekim === 'B' && this.cekim?.ad === 'A') {
      // pencereye uçuş, sıcak ışığa geçiş
      this.cekim = { ad: 'A2', t: 0, bas: this.kam.clone(), basH: this.hed.clone() };
      await new Promise((ok) => setTimeout(ok, 2700));
      if (t !== this.token) return;
      await M.kapat(0xffb060, 0.45);
      if (t !== this.token) return;
      this.cekimBaslat('B'); M.ac(1.1); return;
    }
    if (!ilk && yon > 0 && hedefCekim === 'C' && this.cekim?.ad === 'B') {
      await M.kapat(0xfff3dc, 0.9);
      if (t !== this.token) return;
      this.cekimBaslat('C'); M.ac(1.8); return;
    }
    if (ilk) { await M.kapat(0x000000, yon > 0 ? 0.01 : 0.01); }
    else { await M.kapat(0x000000, 0.35); }
    if (t !== this.token) return;
    this.cekimBaslat(hedefCekim, yon < 0 ? 6 : 0); M.ac(ilk ? 2.2 : 0.8);
  }

  cekimBaslat(ad, t0 = 0) {
    const M = this.motor;
    this.cekim = { ad, t: t0 };
    if (ad === 'A' || ad === 'C') {
      M.sahneAyarla(this.ada, 0.5, 30000);
      this.moodUygula(ad === 'A' ? 'alacakaranlik' : 'safak');
      M.efektler({ dof: true, isin: ad === 'C' });
    } else {
      M.sahneAyarla(this.oda, 0.03, 60);
      this.odaModu();
      M.efektler({ dof: true, isin: false });
      this.yorungeMat.opacity = 1; this.tayfU.uGuc.value = 0;
    }
    M.isit(2.5);
    this.guncelle(0, true);
  }

  cikis() { this.token++; }
  sahipMi(s) { return s === this.ada || s === this.oda; }

  guncelle(dt, ani = false) {
    if (!this.cekim) return;
    const M = this.motor, c = this.cekim, kam = M.kamera;
    this.zaman += dt; c.t += dt;
    const k = V3(), h = V3();
    let fov = 34, odak = null, aralik = 4000, bokeh = 2;
    if (c.ad === 'A') {
      this.yolA.al(asimptot(c.t, 26), k, h);
      fov = 33; odak = h; aralik = 5000; bokeh = 1.5;
      M.pozlama = lerp(0.85, 1.0, sstep(0, 6, c.t));
    } else if (c.ad === 'A2') {
      const p = kosinusYumusak(c.t / 3.0);
      const W = this.pencere, N = this.pencereN;
      const ara = W.clone().addScaledVector(N, 70).add(V3(0, 8, 0)), son = W.clone().addScaledVector(N, 1.2);
      const egri = new THREE.CatmullRomCurve3([c.bas, ara, W.clone().addScaledVector(N, 14).add(V3(0, 1.5, 0)), son]);
      egri.getPointAt(p, k); h.copy(c.basH).lerp(W, sstep(0, 0.7, p));
      fov = lerp(33, 30, p); odak = W; aralik = 400; bokeh = 2;
    } else if (c.ad === 'B') {
      this.yolB.al(asimptot(c.t, 11), k, h);
      const raf = sstep(9.4, 12.0, c.t);            // yörüngeler önce net görünür, sonra silinir; tayf ardından gelir
      h.lerp(this.tayfMerkez.clone().add(V3(0, -0.08, 0)), raf * 0.55);
      odak = this.defter.clone().lerp(this.tayfMerkez, raf);
      fov = 36; aralik = 0.3; bokeh = 3.2;
      this.yorungeMat.opacity = 1 - sstep(6.2, 9.0, c.t);
      this.tayfU.uGuc.value = sstep(8.2, 10.8, c.t);
      M.pozlama = 1.0;
      // alev titremesi
      const tit = 1 + 0.035 * Math.sin(this.zaman * 11.3) * Math.sin(this.zaman * 7.1) + 0.02 * Math.sin(this.zaman * 23.0);
      for (const m of this.odaMatler) m.lightMapIntensity = this.lmGuc * tit;
      this.alev.scale.set(0.028 * tit, 0.06 * (2 - tit), 1);
    } else if (c.ad === 'C') {
      this.yolC.al(asimptot(c.t, 15), k, h);
      // dikey ekran: figürü ortaya ve metnin üstüne al
      if (kam.aspect < 1) { const d = 1 - kam.aspect; k.addScaledVector(this.sag, 0.75 * d); h.addScaledVector(this.sag, 0.75 * d); h.y -= 24 * d; }
      odak = this.S.clone().add(V3(0, 1.4, 0)); fov = 38; aralik = 6; bokeh = 1.3;
      M.pozlama = lerp(0.5, 0.82, sstep(0, 8, c.t));
    }
    // el kamerası titreşimi (çok hafif)
    const tt = this.zaman;
    const sal = c.ad === 'B' ? 0.0025 : c.ad === 'C' ? 0.02 : 0.15;
    k.x += Math.sin(tt * 0.37) * sal + Math.sin(tt * 1.1) * sal * 0.3; k.y += Math.sin(tt * 0.29 + 1) * sal * 0.7;
    if (ani || c.ad !== 'A2') { this.kam.copy(k); this.hed.copy(h); }
    else { this.kam.copy(k); this.hed.copy(h); }
    kam.position.copy(this.kam); kam.lookAt(this.hed);
    kam.fov = this.fovAyarla(fov); kam.updateProjectionMatrix();
    if (odak) M.dof.target.copy(odak);
    M.dof.cocMaterial.focusRange = aralik; M.dof.bokehScale = bokeh;
    // canlı öğeler
    if (c.ad !== 'B') {
      this.denizU.uZaman.value = this.zaman; this.denizU.uMerkez.value.set(kam.position.x, 0, kam.position.z);
      this.huzme.rotation.y = -this.zaman * 0.42;
      this.martiU.uZaman.value = this.zaman;
      const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), p = V3(), s = V3(1, 1, 1);
      const merkez = this.mood === 'safak' ? this.S.clone().addScaledVector(this.bakis, 45) : b2t([-300, -120, 0]);
      for (let i = 0; i < this.martiVeri.length; i++) {
        const m = this.martiVeri[i]; const a = m.a + this.zaman * m.w;
        p.set(merkez.x + Math.cos(a) * m.r, (this.mood === 'safak' ? this.S.y - 18 : 0) + m.h + Math.sin(this.zaman * 0.3 + i) * 3, merkez.z + Math.sin(a) * m.r * 1.6);
        q.setFromEuler(new THREE.Euler(0, -a + (m.w > 0 ? Math.PI : 0), Math.sin(this.zaman + i) * 0.3));
        s.setScalar(m.s); mt.compose(p, q, s); this.martilar.setMatrixAt(i, mt);
      }
      this.martilar.instanceMatrix.needsUpdate = true;
      this.cimU.uZaman.value = this.zaman;
    } else {
      this.geceU.uZaman.value = this.zaman; this.tayfU.uZaman.value = this.zaman;
      this.tozU.uZaman.value = this.zaman; this.tozU.uOlcek.value = innerHeight * M.renderer.getPixelRatio();
    }
  }
}
