// Bölümler arasında paylaşılan canlı öğeler: hacimsel ışık huzmesi, huzmede toz, kar, yağmur, alev,
// ıslak zemin yansıması, nokta ışık parıltısı. Hepsi tek bir 'guncelle(t)' ile zamanlanır.
import * as THREE from 'three';
import { noktaDokusu } from './yardimci.js';

let _nd = null;
export const nokta = () => (_nd ||= noktaDokusu());
const olcek = (r) => innerHeight * r.getPixelRatio();

/** Koni şeklinde yumuşak ışık huzmesi. tepe: ışık kaynağı, yon: aşağı doğru eksen. */
export function huzme({ tepe, yon, uzunluk = 4, yaricap = 1, renk = [1, 0.9, 0.75], guc = 0.25, kok = 0.02, gurultu = 1 }) {
  const g = new THREE.CylinderGeometry(kok, yaricap, uzunluk, 48, 24, true);
  g.translate(0, -uzunluk / 2, 0);
  const u = { uRenk: { value: new THREE.Color(...renk) }, uGuc: { value: guc }, uZaman: { value: 0 }, uUz: { value: uzunluk }, uGurultu: { value: gurultu } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vN, vV, vP; varying float vY; uniform float uUz;
      void main(){ vY = -position.y / uUz; vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uRenk; uniform float uGuc, uZaman, uGurultu; varying vec3 vN, vV, vP; varying float vY;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(mix(h(i), h(i+vec3(1,0,0)), f.x), mix(h(i+vec3(0,1,0)), h(i+vec3(1,1,0)), f.x), f.y),
                   mix(mix(h(i+vec3(0,0,1)), h(i+vec3(1,0,1)), f.x), mix(h(i+vec3(0,1,1)), h(i+vec3(1,1,1)), f.x), f.y), f.z); }
      void main(){ float kenar = pow(abs(dot(normalize(vN), normalize(vV))), 2.2);
        float boy = smoothstep(0.0, 0.08, vY) * pow(1.0 - vY, 1.4);
        float s = mix(1.0, 0.55 + 0.9 * n3(vP * 2.2 + vec3(0.0, uZaman * 0.15, uZaman * 0.07)), uGurultu);
        gl_FragColor = vec4(uRenk * uGuc * kenar * boy * s, 1.0); }`,
  });
  const ms = new THREE.Mesh(g, m); ms.frustumCulled = false; ms.renderOrder = 5;
  ms.position.copy(tepe);
  ms.quaternion.setFromUnitVectors(V(0, -1, 0), yon.clone().normalize());
  ms.userData.u = u;
  ms.guncelle = (t) => { u.uZaman.value = t; };
  return ms;
}

/** Bir kutu hacminde süzülen toz; isteğe bağlı huzme içindeyken parlar (tepe, yon, yaricap/uzunluk). */
export function toz({ merkez, boyut = [2, 2, 2], sayi = 900, renk = [1, 0.85, 0.65], parlak = 0.6, huzme: hz = null, kaynak = null, boyutCarp = 1 }) {
  const pos = new Float32Array(sayi * 3), tohum = new Float32Array(sayi);
  for (let i = 0; i < sayi; i++) {
    pos[i * 3] = merkez.x + (Math.random() - 0.5) * boyut[0]; pos[i * 3 + 1] = merkez.y + (Math.random() - 0.5) * boyut[1]; pos[i * 3 + 2] = merkez.z + (Math.random() - 0.5) * boyut[2];
    tohum[i] = Math.random();
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('tohum', new THREE.BufferAttribute(tohum, 1));
  const u = {
    uZaman: { value: 0 }, uHarita: { value: nokta() }, uOlcek: { value: innerHeight }, uRenk: { value: new THREE.Color(...renk) }, uParlak: { value: parlak },
    uTepe: { value: hz ? hz.tepe.clone() : V() }, uYon: { value: hz ? hz.yon.clone().normalize() : V(0, -1, 0) }, uTan: { value: hz ? hz.yaricap / hz.uzunluk : 0 }, uHuzme: { value: hz ? 1 : 0 },
    uKaynak: { value: kaynak ? kaynak.clone() : V() }, uKaynakVar: { value: kaynak ? 1 : 0 }, uBoyut: { value: boyutCarp },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uZaman, uOlcek, uTan, uHuzme, uKaynakVar, uBoyut; uniform vec3 uTepe, uYon, uKaynak; attribute float tohum; varying float vP;
      void main(){ vec3 p = position; float t = uZaman * (0.02 + tohum * 0.03);
        p += vec3(sin(t * 6.0 + tohum * 40.0) * 0.12, sin(t * 4.0 + tohum * 17.0) * 0.08 - fract(t * 0.05 + tohum) * 0.3, cos(t * 5.0 + tohum * 23.0) * 0.12);
        float g = 0.35;
        if (uHuzme > 0.5) { vec3 r = p - uTepe; float a = dot(r, uYon); float yr = max(a, 0.0) * uTan + 0.02; float d = length(r - uYon * a);
          g = smoothstep(yr, yr * 0.45, d) * step(0.0, a) * 1.6 + 0.03; }
        if (uKaynakVar > 0.5) { float d = distance(p, uKaynak); g += 0.12 / (0.04 + d * d); }
        vP = g * (0.45 + 0.55 * sin(uZaman * 0.7 + tohum * 30.0) * sin(uZaman * 0.7 + tohum * 30.0));
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = (0.004 + tohum * 0.006) * uBoyut * uOlcek / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uHarita; uniform vec3 uRenk; uniform float uParlak; varying float vP;
      void main(){ vec4 t = texture2D(uHarita, gl_PointCoord); gl_FragColor = vec4(uRenk * vP * t.a * uParlak, 1.0); }`,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 6;
  p.userData.u = u;
  p.guncelle = (t, r) => { u.uZaman.value = t; u.uOlcek.value = olcek(r); };
  return p;
}

/** Kamerayı izleyen kar ya da yağmur alanı. tur: 'kar' | 'yagmur' */
export function yagis({ tur = 'kar', sayi = 4000, alan = 14, alanZ = alan, gorus = alan * 0.5, yukseklik = 10, renk = [0.9, 0.93, 1], parlak = 0.8, hiz = null, ruzgar = [0.3, 0, 0.1] }) {
  const pos = new Float32Array(sayi * 3), tohum = new Float32Array(sayi);
  for (let i = 0; i < sayi; i++) { pos[i * 3] = Math.random(); pos[i * 3 + 1] = Math.random(); pos[i * 3 + 2] = Math.random(); tohum[i] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('tohum', new THREE.BufferAttribute(tohum, 1));
  const yag = tur === 'yagmur';
  const u = {
    uZaman: { value: 0 }, uMerkez: { value: V() }, uAlan: { value: alan }, uAlanZ: { value: alanZ }, uGorus: { value: gorus }, uYuk: { value: yukseklik }, uOlcek: { value: innerHeight }, uHarita: { value: nokta() },
    uRenk: { value: new THREE.Color(...renk) }, uParlak: { value: parlak }, uHiz: { value: hiz ?? (yag ? 7.5 : 0.7) }, uRuzgar: { value: V(...ruzgar) }, uGuc: { value: 1 },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uZaman, uAlan, uAlanZ, uGorus, uYuk, uOlcek, uHiz; uniform vec3 uMerkez, uRuzgar; attribute float tohum; varying float vT; varying float vUz;
      void main(){ vec3 q = position; float d = uZaman * uHiz * (0.8 + tohum * 0.4) / uYuk;
        q.y = fract(q.y - d);
        vec3 s = uRuzgar * uZaman * (0.5 + tohum);
        ${yag ? '' : 's.x += sin(uZaman * 0.8 + tohum * 30.0) * 0.4; s.z += cos(uZaman * 0.6 + tohum * 20.0) * 0.4;'}
        vec3 p = vec3(fract(q.x + (s.x - uMerkez.x) / uAlan) - 0.5, q.y - 0.5, fract(q.z + (s.z - uMerkez.z) / uAlanZ) - 0.5) * vec3(uAlan, uYuk, uAlanZ) + uMerkez;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float uzak = -mv.z; vT = tohum; vUz = smoothstep(0.2, 1.2, uzak) * (1.0 - smoothstep(uGorus * 0.7, uGorus, uzak));
        gl_PointSize = ${yag ? '(0.03 + tohum * 0.02)' : '(0.02 + tohum * 0.035)'} * uOlcek / uzak; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uHarita; uniform vec3 uRenk; uniform float uParlak, uGuc; varying float vT; varying float vUz;
      void main(){ vec2 c = gl_PointCoord - 0.5;
        ${yag ? 'float a = smoothstep(0.06, 0.0, abs(c.x + c.y * 0.08)) * smoothstep(0.5, 0.1, abs(c.y));' : 'float a = texture2D(uHarita, gl_PointCoord).a;'}
        gl_FragColor = vec4(uRenk * a * uParlak * uGuc * vUz * (0.5 + 0.5 * vT), 1.0); }`,
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 7;
  p.userData.u = u;
  p.guncelle = (t, r, kam) => { u.uZaman.value = t; u.uOlcek.value = olcek(r); if (kam) u.uMerkez.value.copy(kam.position); };
  return p;
}

/** Alev (gaz lambası, mum): iki sprite; titreşim guncelle içinde. */
export function alev(konum, { boy = 0.05, renk = [6, 3.2, 1.2], hale = 0.4, haleRenk = [1.2, 0.6, 0.25] } = {}) {
  const g = new THREE.Group(); g.position.copy(konum);
  const a = new THREE.Sprite(new THREE.SpriteMaterial({ map: nokta(), color: new THREE.Color(...renk), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  a.scale.set(boy * 0.45, boy, 1);
  const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: nokta(), color: new THREE.Color(...haleRenk), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6 }));
  h.scale.setScalar(hale);
  g.add(a, h); g.renderOrder = 8;
  const tohum = Math.random() * 100;
  g.guc = 1;
  g.guncelle = (t) => {
    const tit = 1 + 0.06 * Math.sin(t * 11.3 + tohum) * Math.sin(t * 7.1 + tohum) + 0.03 * Math.sin(t * 23 + tohum);
    a.scale.set(boy * 0.45 * tit, boy * (2 - tit), 1); a.material.opacity = g.guc; h.material.opacity = 0.6 * g.guc * tit;
    return tit;
  };
  return g;
}

/** Islak zeminde ışık yansıması: kaynağın altında dikey uzanan yumuşak çizgi (film hilesi; düşük maliyet). */
export function yansima(kaynak, zeminY, { renk = [1, 0.7, 0.4], guc = 1, gen = 0.35 } = {}) {
  const boy = Math.max(0.5, (kaynak.y - zeminY) * 1.6);
  const m = new THREE.ShaderMaterial({
    uniforms: { uRenk: { value: new THREE.Color(...renk) }, uGuc: { value: guc }, uZaman: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec2 o = position.xy; mv.xy += o; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform vec3 uRenk; uniform float uGuc, uZaman; varying vec2 vUv;
      void main(){ float x = abs(vUv.x - 0.5) * 2.0; float y = vUv.y; float dal = 0.75 + 0.25 * sin(y * 40.0 + uZaman * 3.0) * sin(y * 17.0 - uZaman * 2.0);
        float a = exp(-x * x * 6.0) * pow(y, 1.6) * dal; gl_FragColor = vec4(uRenk * uGuc * a, 1.0); }`,
  });
  const g = new THREE.PlaneGeometry(gen, boy); g.translate(0, -boy / 2, 0);
  const ms = new THREE.Mesh(g, m); ms.position.set(kaynak.x, zeminY + 0.002, kaynak.z); ms.frustumCulled = false; ms.renderOrder = 4;
  ms.guncelle = (t) => { m.uniforms.uZaman.value = t; };
  return ms;
}

/** Işık noktası parıltısı (sokak lambası, pencere, far). */
export function parilti(konum, { renk = [1, 0.75, 0.45], boy = 0.6, guc = 1 } = {}) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: nokta(), color: new THREE.Color(...renk).multiplyScalar(guc), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.position.copy(konum); s.scale.setScalar(boy); s.renderOrder = 8;
  return s;
}

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Bir gruptaki tüm 'guncelle' fonksiyonlarını çağırır. */
export function hepsiniGuncelle(kok, t, r, kam) { kok.traverse((o) => { if (o.visible !== false && o.guncelle) o.guncelle(t, r, kam); }); }

/** Dantel perde: ince, yarı saydam, desenli; arkadan gelen güneşle parlar. */
export function dantel(gen, yuk, { renk = [1, 0.97, 0.9], parlak = 1.2 } = {}) {
  const u = { uZaman: { value: 0 }, uRenk: { value: new THREE.Color(...renk) }, uParlak: { value: parlak } };
  const g = new THREE.PlaneGeometry(gen, yuk, 24, 24);
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `uniform float uZaman; varying vec2 vUv; void main(){ vUv = uv; vec3 p = position;
      p.z += sin(p.x * 9.0 + uZaman * 0.6) * 0.025 * (1.0 - uv.y) + sin(uZaman * 0.4 + p.y * 2.0) * 0.015 * (1.0 - uv.y);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform vec3 uRenk; uniform float uParlak; varying vec2 vUv;
      void main(){ vec2 p = vUv * vec2(36.0, 60.0); vec2 f = fract(p) - 0.5; float d = length(f);
        float halka = smoothstep(0.08, 0.0, abs(d - 0.32)); float cicek = smoothstep(0.12, 0.0, d);
        vec2 q = vUv * vec2(9.0, 15.0); float buyuk = smoothstep(0.06, 0.0, abs(length(fract(q) - 0.5) - 0.38));
        float kat = (vUv.x * 30.0 - floor(vUv.x * 30.0)); float kivrim = 0.75 + 0.25 * sin(vUv.x * 188.0);
        float a = clamp(0.18 + halka * 0.5 + cicek * 0.4 + buyuk * 0.5, 0.0, 0.9) * kivrim;
        gl_FragColor = vec4(uRenk * uParlak * a, a); }`,
  });
  const ms = new THREE.Mesh(g, m); ms.renderOrder = 3; ms.guncelle = (t) => { u.uZaman.value = t; };
  return ms;
}

/** Canlı nesneler için küçük ortam haritası (PMREM): set lightmap'ini bozmadan yalnızca bu malzemeleri aydınlatır.
 *  kaynaklar: [{yon:[x,y,z] (three), renk:[r,g,b] (HDR), boy}] · taban: [r,g,b] çevre */
const _ortamlar = new Map();
export function ortam(r, ad, kaynaklar, taban = [0.01, 0.01, 0.012]) {
  if (_ortamlar.has(ad)) return _ortamlar.get(ad);
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(...taban), side: THREE.BackSide })));
  for (const k of kaynaklar) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(k.boy ?? 2, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(...k.renk) }));
    m.position.copy(V(...k.yon).normalize().multiplyScalar(30)); s.add(m);
  }
  const pm = new THREE.PMREMGenerator(r); const t = pm.fromScene(s, 0.02).texture; pm.dispose();
  _ortamlar.set(ad, t); return t;
}
/** Zemine temas gölgesi (yumuşak koyu leke) */
let _gd = null;
function golgeDokusu() {
  if (_gd) return _gd;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64);
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, '#999'); gr.addColorStop(1, '#000');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (_gd = new THREE.CanvasTexture(c));
}
export function temasGolgesi(cap, opak = 0.65) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(cap, cap), new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: golgeDokusu(), transparent: true, opacity: opak, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 2; return m;
}

/** Kamerayı izleyen gök kubbesi: ufuktan tepeye renk geçişi, isteğe bağlı güneş/ay parıltısı. Renkler doğrusal HDR. */
export function gokKubbe({ ust = [0.2, 0.3, 0.5], ufuk = [0.7, 0.75, 0.8], alt = [0.3, 0.3, 0.32], gunes = null, gunesRenk = [3, 2.6, 2], yaricap = 400 } = {}) {
  const u = { uUst: { value: new THREE.Color(...ust) }, uUfuk: { value: new THREE.Color(...ufuk) }, uAlt: { value: new THREE.Color(...alt) },
    uGunes: { value: gunes ? gunes.clone().normalize() : V(0, -1, 0) }, uGunesRenk: { value: new THREE.Color(...gunesRenk) }, uGunesVar: { value: gunes ? 1 : 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(yaricap, 32, 16), new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vY; void main(){ vY = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 uUst, uUfuk, uAlt, uGunes, uGunesRenk; uniform float uGunesVar; varying vec3 vY;
      void main(){ vec3 d = normalize(vY); float y = d.y;
        vec3 c = y > 0.0 ? mix(uUfuk, uUst, pow(clamp(y, 0.0, 1.0), 0.55)) : mix(uUfuk, uAlt, clamp(-y * 6.0, 0.0, 1.0));
        float g = max(dot(d, uGunes), 0.0); c += uGunesVar * uGunesRenk * (pow(g, 900.0) * 8.0 + pow(g, 12.0) * 0.25);
        gl_FragColor = vec4(c, 1.0); }`,
  }));
  m.frustumCulled = false; m.renderOrder = -10; m.userData.u = u;
  m.guncelle = (t, r, kam) => { if (kam) m.position.copy(kam.position); };
  return m;
}

/** Gri kabartma maskesinden metal yüz dokuları: renk (alt..üst parlaklık) + kabartma (bump). img2 verilirse ikisi yarı yarıya karışır. */
export function kabartma(img, img2 = null, { alt = 150, ust = 255, boy = 512 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = boy; const x = c.getContext('2d');
  x.drawImage(img, 0, 0, boy, boy);
  if (img2) { x.globalAlpha = 0.5; x.drawImage(img2, 0, 0, boy, boy); x.globalAlpha = 1; }
  const kab = new THREE.CanvasTexture(c);
  const c2 = document.createElement('canvas'); c2.width = c2.height = boy; const x2 = c2.getContext('2d'); x2.drawImage(c, 0, 0);
  const d = x2.getImageData(0, 0, boy, boy);
  for (let i = 0; i < d.data.length; i += 4) { const k = alt + (ust - alt) * d.data[i] / 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = k; }
  x2.putImageData(d, 0, 0); const renk = new THREE.CanvasTexture(c2); renk.colorSpace = THREE.SRGBColorSpace;
  return { renk, kab };
}
