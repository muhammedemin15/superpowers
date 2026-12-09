// Ortak yardımcılar: koordinat dönüşümü, yumuşatma, yükleyiciler, gökyüzü GLSL parçası.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

/** Blender (x doğu, y kuzey, z yukarı) -> three (x, z, -y) */
export const b2t = (a, h = new THREE.Vector3()) => h.set(a[0], a[2], -a[1]);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const kosinusYumusak = (t) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(t));
/** Sınırsız yavaşlayan ilerleme: t saniyede ~%63, asla durmaz */
export const asimptot = (t, tau) => 1 - Math.exp(-t / tau);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, hiz, dt) => lerp(a, b, 1 - Math.exp(-hiz * dt));

// Tek dosya sürümünde (dist/) varlıklar sayfaya gömülüdür: yollar blob adreslerine çevrilir.
if (globalThis.__varlik) THREE.DefaultLoadingManager.setURLModifier((u) => globalThis.__varlik[u] ?? u);
const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const dokuY = new THREE.TextureLoader();
export const ilerleme = { toplam: 0, biten: 0, dinle: null };
function izle(p) {
  ilerleme.toplam++; ilerleme.dinle?.(ilerleme);
  return p.finally(() => { ilerleme.biten++; ilerleme.dinle?.(ilerleme); });
}
export const glbYukle = (url) => izle(gltf.loadAsync(url));
export const dokuYukle = (url, { srgb = true, tekrar = false, mip = true } = {}) => izle(dokuY.loadAsync(url)).then((t) => {
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (tekrar) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (!mip) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  t.anisotropy = 4;
  return t;
});
export const jsonYukle = (url) => izle(fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.json(); }));
export const binYukle = (url) => izle(fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); }));

/** Gökyüzü: üst yarı eşdikdörtgen doku + HDR güneş diski ve halesi. */
export const GOK_UNIFORM = () => ({
  uGok: { value: null }, uGokRot: { value: 0 }, uGokAlt: { value: 10 }, uGokParlak: { value: 1 },
  uGunesYon: { value: new THREE.Vector3(0, 0.05, -1).normalize() }, uGunesRenk: { value: new THREE.Color(1, 0.8, 0.6) },
  uGunesDisk: { value: 0 }, uGunesHale: { value: 0 }, uUfukAlti: { value: new THREE.Color(0.02, 0.03, 0.04) },
});
export const GOK_GLSL = /* glsl */`
uniform sampler2D uGok;
uniform float uGokRot, uGokAlt, uGokParlak, uGunesDisk, uGunesHale;
uniform vec3 uGunesYon, uGunesRenk, uUfukAlti;
vec3 gokRenk(vec3 d) {
  float az = atan(d.x, -d.z);
  float el = asin(clamp(d.y, -1.0, 1.0));
  float u = fract((az - uGokRot) / 6.28318530718 + 0.5);
  float v = 1.0 - (1.5707963 - el) / (3.14159265 * (90.0 + uGokAlt) / 180.0);
  vec3 c = texture2D(uGok, vec2(u, clamp(v, 0.002, 0.998))).rgb * uGokParlak;
  c = mix(uUfukAlti, c, smoothstep(-uGokAlt * 0.0174533, -uGokAlt * 0.0174533 * 0.4, el));
  float g = max(dot(d, uGunesYon), 0.0);
  c += uGunesRenk * (uGunesDisk * smoothstep(0.99996, 0.99999, g) + uGunesHale * (pow(g, 900.0) * 6.0 + pow(g, 60.0) * 0.6 + pow(g, 8.0) * 0.12));
  return c;
}`;

/** Yumuşak yuvarlak nokta dokusu (parçacıklar için) */
export function noktaDokusu() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Katmull-Rom üzerinde kamera yolu: konum ve hedef eğrileri, 0..1 */
export class KameraYolu {
  constructor(konumlar, hedefler) {
    this.k = new THREE.CatmullRomCurve3(konumlar, false, 'centripetal');
    this.h = new THREE.CatmullRomCurve3(hedefler, false, 'centripetal');
  }
  al(t, kam, hed) { this.k.getPointAt(clamp(t), kam); this.h.getPointAt(clamp(t), hed); }
}
