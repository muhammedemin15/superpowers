// Özel son işlem efektleri (postprocessing Effect): yükseklik sisi + güneş saçılımı, renk derecelendirme.
import { Effect, EffectAttribute, BlendFunction } from 'postprocessing';
import { Uniform, Vector3, Matrix4, Color } from 'three';

const SIS_FRAG = /* glsl */`
uniform mat4 uTersProj;
uniform mat4 uKameraDunya;
uniform vec3 uKameraPos;
uniform vec3 uSisRenk;
uniform vec3 uSacilimRenk;
uniform vec3 uGunesYon;
uniform float uYogunluk;
uniform float uDusme;
uniform float uTaban;
uniform float uMaxMesafe;
uniform float uSacilimUs;
uniform float uGokSis;
uniform float uBaslangic;
uniform float uPozlama;

void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  vec4 clip = vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  vec4 v = uTersProj * clip; v /= v.w;
  vec3 w = (uKameraDunya * vec4(v.xyz, 1.0)).xyz;
  vec3 r = w - uKameraPos;
  float d = length(r);
  vec3 dir = r / max(d, 1e-4);
  bool gok = depth >= 0.999999;
  d = gok ? uMaxMesafe : min(d, uMaxMesafe);
  d = max(d - uBaslangic, 0.0);
  float h0 = uKameraPos.y - uTaban;
  float k = uDusme * dir.y;
  float f = uYogunluk * exp(-uDusme * h0) * (abs(k) > 1e-5 ? (1.0 - exp(-k * d)) / k : d);
  float t = 1.0 - exp(-max(f, 0.0));
  if (gok) t *= uGokSis;
  float g = max(dot(dir, uGunesYon), 0.0);
  float sac = pow(g, uSacilimUs) * 0.8 + pow(g, 3.0) * 0.2;
  vec3 renk = uSisRenk + uSacilimRenk * sac;
  outputColor = vec4(mix(inputColor.rgb, renk, t) * uPozlama, inputColor.a);
}`;

export class SisEfekti extends Effect {
  constructor(kamera) {
    super('SisEfekti', SIS_FRAG, {
      attributes: EffectAttribute.DEPTH,
      uniforms: new Map([
        ['uTersProj', new Uniform(new Matrix4())], ['uKameraDunya', new Uniform(new Matrix4())], ['uKameraPos', new Uniform(new Vector3())],
        ['uSisRenk', new Uniform(new Color(0.3, 0.32, 0.4))], ['uSacilimRenk', new Uniform(new Color(0, 0, 0))],
        ['uGunesYon', new Uniform(new Vector3(0, 0.1, -1).normalize())],
        ['uYogunluk', new Uniform(0.0004)], ['uDusme', new Uniform(0.02)], ['uTaban', new Uniform(0)],
        ['uMaxMesafe', new Uniform(9000)], ['uSacilimUs', new Uniform(12)], ['uGokSis', new Uniform(0.6)], ['uBaslangic', new Uniform(0)], ['uPozlama', new Uniform(1)],
      ]),
    });
    this.kamera = kamera;
  }
  get u() { return this.uniforms; }
  update() {
    const c = this.kamera;
    this.uniforms.get('uTersProj').value.copy(c.projectionMatrixInverse);
    this.uniforms.get('uKameraDunya').value.copy(c.matrixWorld);
    this.uniforms.get('uKameraPos').value.setFromMatrixPosition(c.matrixWorld);
  }
}

const GRADE_FRAG = /* glsl */`
uniform vec3 uLift;
uniform vec3 uGamma;
uniform vec3 uGain;
uniform vec3 uTon;
uniform float uDoyma;
uniform float uKontrast;
uniform float uVinyet;
uniform float uGren;
uniform float uZaman;
uniform float uSolma;
uniform vec3 uSolmaRenk;

float rnd(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = clamp(inputColor.rgb, 0.0, 1.0);
  c = pow(c, vec3(1.0 / 2.2));
  c *= uTon;
  c = uGain * (c + uLift * (1.0 - c));
  c = pow(max(c, 0.0), 1.0 / uGamma);
  c = (c - 0.5) * uKontrast + 0.5;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uDoyma);
  vec2 q = uv - 0.5;
  c *= 1.0 - uVinyet * dot(q, q) * 2.0;
  float n = rnd(floor(gl_FragCoord.xy) + fract(uZaman * 13.7) * 91.0) + rnd(floor(gl_FragCoord.xy * 0.5) + fract(uZaman * 7.1) * 57.0) - 1.0;
  c += n * uGren * (0.6 - 0.4 * l);
  c = mix(c, uSolmaRenk, uSolma);
  outputColor = vec4(pow(max(c, 0.0), vec3(2.2)), inputColor.a);
}`;

export class DerecelendirmeEfekti extends Effect {
  constructor() {
    super('DerecelendirmeEfekti', GRADE_FRAG, {
      blendFunction: BlendFunction.SET,
      uniforms: new Map([
        ['uLift', new Uniform(new Vector3(0, 0, 0))], ['uGamma', new Uniform(new Vector3(1, 1, 1))], ['uGain', new Uniform(new Vector3(1, 1, 1))],
        ['uTon', new Uniform(new Vector3(1, 1, 1))], ['uDoyma', new Uniform(1)], ['uKontrast', new Uniform(1)],
        ['uVinyet', new Uniform(0.35)], ['uGren', new Uniform(0.035)], ['uZaman', new Uniform(0)],
        ['uSolma', new Uniform(1)], ['uSolmaRenk', new Uniform(new Color(0, 0, 0))],
      ]),
    });
  }
  update(r, b, dt) { this.uniforms.get('uZaman').value += dt || 0.016; }
}
