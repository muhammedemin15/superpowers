// Giriş noktası: motor, bölümler ve anlatım katmanını bağlar; ana döngü.
import { Motor } from './motor.js';
import { Anlatim } from './metin.js';
import { HelgolandBolumu } from './sahne_helgoland.js';
import { GeciciBolum } from './sahne_bos.js';
import { SINIFLAR as _S } from './bolumler/hepsi.js';
const SINIFLAR = Object.assign([], _S, { 2: HelgolandBolumu });
import { jsonYukle, ilerleme } from './yardimci.js';
import { setBirak, sahneBirak } from './bolum.js';

const yukCubuk = document.querySelector('#yukleme i');
ilerleme.dinle = (p) => { yukCubuk.style.transform = `scaleX(${p.toplam ? p.biten / p.toplam : 0})`; };

function webglVar() {
  try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch { return false; }
}

const veri = await jsonYukle('assets/data/metinler.json');
let motor = null, bolumler = [];
if (webglVar()) {
  motor = new Motor(document.getElementById('gl'));
  bolumler = veri.slides.map((_, i) => new (SINIFLAR[i] || GeciciBolum)(motor, i));
} else document.body.classList.add('metin-modu');

// Uzak bölümleri bellekten bırak (telefonlarda GPU belleği sınırlı): yalnızca k-1..k+1 bölümlerin setleri kalır.
function bosalt(k) {
  if (!motor || aktif !== bolumler[k]) return;
  const yakin = new Set(), uzak = [];
  bolumler.forEach((b, j) => {
    if (!b.setAdlari) return;
    if (Math.abs(j - k) <= 1) b.setAdlari().forEach((a) => yakin.add(a));
    else if (b._yuk && b !== gecen?.b) uzak.push(j);
  });
  for (const j of uzak) {
    const b = bolumler[j];
    for (const a of b.setAdlari()) if (!yakin.has(a)) { setBirak(a); for (const x of bolumler) if (x !== b && x._yuk && x.setAdlari?.().includes(a)) x.setKayip = true; }
    yenile(j);
  }
  // bırakılan bir seti paylaşan, yüklü kalmış bölümler de yeniden kurulmalı
  bolumler.forEach((b, j) => { if (b.setKayip && b !== aktif) yenile(j); });
}
function yenile(j) {
  const b = bolumler[j]; b.token++;
  for (const s of Object.values(b.S || {})) if (s.kok.parent === b.sahne) b.sahne.remove(s.kok);   // paylaşılan setler bırakılmaz
  sahneBirak(b.sahne);
  bolumler[j] = new (SINIFLAR[j] || GeciciBolum)(motor, j);
}

// Bölümler tembel yüklenir; girilen bölüm beklenir, bir sonraki arkada hazırlanır.
let aktif = null, sira = 0, gecen = null;
function onYukle(i) { const b = bolumler[i]; if (b && !b.hazir) b.yukle().catch((e) => console.error('bölüm yüklenemedi', i + 1, e)); }
const anlatim = new Anlatim(veri, {
  degisti(k, onceki, yon) {
    if (!motor) return;
    const b = bolumler[k.b];
    if (aktif === b) { b.adim(k.a, yon); return; }
    const eski = aktif, gecis = yon > 0 ? eski?.cikisGecisi : null;
    eski?.cikis(yon); aktif = b; const s = ++sira; gecen = eski ? { b: eski, t: 3 } : null;
    const gir = () => { if (s === sira) { document.body.classList.remove('yukleniyor'); b.giris(anlatim.konum.a, yon, gecis); } };   // yüklenirken atılan adımlar da sayılır
    if (b.hazir) gir();
    else {
      document.body.classList.add('yukleniyor'); motor.kapat(gecis?.renk ?? 0x000000, gecis?.sure ?? 0.5);
      b.yukle().then(gir, (e) => { console.error('bölüm yüklenemedi', k.b + 1, e); document.body.classList.remove('yukleniyor'); });
    }
    onYukle(k.b + 1);
    setTimeout(() => bosalt(k.b), 4000);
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
  if (motor) {
    if (gecen && gecen.t > 0 && gecen.b.sahipMi?.(motor.sahne)) { gecen.t -= dt; gecen.b.guncelle(dt); } // çıkış animasyonu sürerken eski sahne canlı kalsın
    else aktif?.guncelle(dt);
    motor.ciz(dt);
  }
  if (dbg) dbg.textContent = `${motor?.fps.ort.toFixed(0)} fps · ${motor?.k.ad} · ${motor?.varlikSeti}`;
  requestAnimationFrame(dongu);
}
requestAnimationFrame(dongu);
window.__sunum = { anlatim, motor, bolumler, veri };
