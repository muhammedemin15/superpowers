// Pencere dışı manzara kartları (gece şehir çatıları, kar, ay; gündüz kış çatıları). Uzak düzlem, sis yok.
import * as THREE from 'three';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const FS = /* glsl */`
uniform float uZaman, uKar, uGun, uIsik, uAy; uniform vec3 uGokUst, uGokAlt, uCatiRenk; varying vec2 vUv;
float h11(float x){ return fract(sin(x * 127.1) * 43758.5453); }
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  vec2 uv = vUv;
  vec3 gok = mix(uGokAlt, uGokUst, smoothstep(0.25, 1.0, uv.y));
  // yıldızlar (gece)
  vec2 g = floor(uv * vec2(220.0, 130.0)); float y = step(0.993, h21(g)) * (1.0 - uGun) * smoothstep(0.45, 0.8, uv.y);
  gok += y * vec3(0.7, 0.75, 0.9) * (0.6 + 0.4 * sin(uZaman * 2.0 + h21(g) * 40.0));
  // ay
  float ay = smoothstep(0.035, 0.03, distance(uv * vec2(1.6, 1.0), vec2(0.62 * 1.6, 0.78)));
  gok += uAy * (ay * vec3(1.6, 1.6, 1.5) + vec3(0.12, 0.14, 0.2) * exp(-distance(uv * vec2(1.6, 1.0), vec2(0.99, 0.78)) * 6.0));
  // çatı silüetleri: iki katman (uzak açık, yakın koyu), bacalar ve pencereler
  vec3 c = gok;
  for (int k = 0; k < 2; k++) {
    float fk = float(k); float olc = mix(34.0, 18.0, fk); float taban = mix(0.3, 0.22, fk);
    float x = uv.x * olc + fk * 3.7; float i = floor(x); float f = fract(x);
    float yk = taban + h11(i + fk * 10.0) * 0.12;
    float cati = yk + (h11(i * 3.1) > 0.5 ? (0.5 - abs(f - 0.5)) * 0.12 : 0.0);
    float baca = step(0.7, h11(i * 7.7)) * step(abs(f - 0.3), 0.05) * 0.05;
    float ust = cati + baca;
    if (uv.y < ust) {
      vec3 bina = uCatiRenk * mix(0.55, 1.0, fk);
      // karlı çatı kenarı
      bina = mix(bina, vec3(0.65, 0.7, 0.8) * (0.25 + 0.75 * uGun), uKar * smoothstep(ust - 0.012, ust - 0.002, uv.y));
      vec2 p = vec2(x * 7.0, uv.y * olc * 5.5); vec2 pi = floor(p);
      float pen = step(0.25, fract(p.x)) * step(fract(p.x), 0.75) * step(0.3, fract(p.y)) * step(fract(p.y), 0.8) * step(uv.y, yk - 0.02);
      float yan = step(0.86, h21(pi + fk * 31.0)) * uIsik * (0.5 + 0.5 * h21(pi * 1.7));
      bina += pen * yan * vec3(1.0, 0.62, 0.28) * 0.9;
      c = bina;
    }
  }
  gl_FragColor = vec4(c, 1.0);
}`;

/** Pencere arkasına konan geniş kart. tur: 'gece' | 'kis_gunduz' | 'kis_gece' */
export function manzara(tur = 'gece', gen = 14, yuk = 8) {
  const u = {
    uZaman: { value: 0 }, uKar: { value: tur.startsWith('kis') ? 1 : 0 }, uGun: { value: tur === 'kis_gunduz' ? 1 : 0 },
    uIsik: { value: 1 }, uAy: { value: tur === 'gece' ? 1 : 0.35 },
    uGokUst: { value: new THREE.Color(...(tur === 'kis_gunduz' ? [0.55, 0.62, 0.72] : [0.004, 0.006, 0.016])) },
    uGokAlt: { value: new THREE.Color(...(tur === 'kis_gunduz' ? [0.85, 0.86, 0.88] : [0.02, 0.03, 0.06])) },
    uCatiRenk: { value: new THREE.Color(...(tur === 'kis_gunduz' ? [0.18, 0.17, 0.17] : [0.006, 0.007, 0.012])) },
  };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(gen, yuk), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS }));
  m.userData.u = u; m.guncelle = (t) => { u.uZaman.value = t; };
  return m;
}
