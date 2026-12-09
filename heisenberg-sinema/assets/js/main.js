// Giriş noktası: motor, bölümler ve anlatım katmanını bağlar; ana döngü.
import { Motor } from './motor.js';
import { Anlatim } from './metin.js';
import { HelgolandBolumu } from './sahne_helgoland.js';
import { GeciciBolum } from './sahne_bos.js';
import { jsonYukle, ilerleme } from './yardimci.js';

const yukCubuk = document.querySelector('#yukleme i');
ilerleme.dinle = (p) => { yukCubuk.style.transform = `scaleX(${p.toplam ? p.biten / p.toplam : 0})`; };

function webglVar() {
  try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch { return false; }
}

const veri = await jsonYukle('assets/data/metinler.json');
let motor = null, bolumler = [];
if (webglVar()) {
  motor = new Motor(document.getElementById('gl'));
  bolumler = veri.slides.map((_, i) => (i === 2 ? new HelgolandBolumu(motor) : new GeciciBolum(motor, i)));
  try { await bolumler[2].yukle(); } catch (e) { console.error('Helgoland varlıkları yüklenemedi', e); }
} else document.body.classList.add('metin-modu');

let aktif = null;
const anlatim = new Anlatim(veri, {
  degisti(k, onceki, yon) {
    if (!motor) return;
    const b = bolumler[k.b];
    if (b === bolumler[2] && !b.hazir) return;
    if (aktif !== b) { aktif?.cikis(); aktif = b; b.giris(k.a, yon); } else b.adim(k.a, yon);
  },
});
const m = /^#s(\d+)$/.exec(location.hash);
if (m) anlatim.bolumeGit(Math.min(veri.slides.length, Math.max(1, +m[1])) - 1); else anlatim.git(0);
document.body.classList.add('hazir');

const prm = new URLSearchParams(location.search);
const debug = prm.has('debug');
const DT_MAX = prm.has('gercekzaman') ? 1 : 0.1;   // test: yavaş yazılım GL'de zaman çizelgesi gerçek saate uysun
const dbg = debug ? Object.assign(document.body.appendChild(document.createElement('div')), { id: 'debug' }) : null;
let son = performance.now();
function dongu(t) {
  const dt = Math.min((t - son) / 1000, DT_MAX); son = t;
  if (motor) { aktif?.guncelle(dt); motor.ciz(dt); }
  if (dbg) dbg.textContent = `${motor?.fps.ort.toFixed(0)} fps · ${motor?.k.ad} · ${motor?.varlikSeti}`;
  requestAnimationFrame(dongu);
}
requestAnimationFrame(dongu);
window.__sunum = { anlatim, motor, bolumler, veri };
