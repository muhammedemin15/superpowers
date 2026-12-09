// Anlatım katmanı: metinler kelime kelime belirir; klavye, tık, tekerlek, dokunma/kaydırma ile gezinme.
// Metinler assets/data/metinler.json'dan aynen alınır; hiçbir metin burada yazılmaz.

const $ = (s) => document.querySelector(s);

/** Bir metni kelime kelime span'lere böler; textContent birebir korunur (boşluklar metin düğümü). */
function kelimeler(el, metin, gecikme0 = 0, aralik = 60) {
  el.textContent = '';
  const parca = metin.split(' ');
  parca.forEach((k, i) => {
    const s = document.createElement('span');
    s.className = 'k'; s.textContent = k; s.style.transitionDelay = `${gecikme0 + i * aralik}ms`;
    el.appendChild(s);
    if (i < parca.length - 1) el.appendChild(document.createTextNode(' '));
  });
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('acik')));
  return gecikme0 + parca.length * aralik;
}

export class Anlatim {
  constructor(veri, { degisti }) {
    this.v = veri; this.degisti = degisti;
    this.adimlar = [];
    veri.slides.forEach((s, b) => { for (let a = 0; a <= s.lines.length; a++) this.adimlar.push({ b, a }); });
    this.i = -1;
    this.el = { ust: $('#ust'), baslik: $('#baslik'), satirlar: $('#satirlar'), ipucu: $('#ipucu'), son: $('#son'), cubuk: $('#cubuk i'), kaynak: $('#kaynaklar') };
    this.kaynaklariKur();
    this.girdiKur();
  }

  get konum() { return this.adimlar[this.i]; }

  git(i, yon = 1) {
    i = Math.max(0, Math.min(this.adimlar.length - 1, i));
    if (i === this.i) return;
    const onceki = this.konum; this.i = i;
    const k = this.konum, s = this.v.slides[k.b];
    const bolumDegisti = !onceki || onceki.b !== k.b;
    document.body.dataset.bolum = k.b;
    document.body.classList.toggle('kapanis', !!s.close);
    if (bolumDegisti || k.a === 0) this.baslikGoster(s, k.a === 0);
    else this.el.baslik.parentElement.classList.add('kucuk');
    this.satirGoster(s, k.a);
    this.el.ipucu.classList.toggle('acik', k.b === 0 && k.a === 0);
    this.el.son.classList.toggle('acik', !!s.close && k.a === s.lines.length);
    this.el.cubuk.style.transform = `scaleX(${(this.i + 1) / this.adimlar.length})`;
    $('#geriBtn').disabled = this.i === 0; $('#ileriBtn').disabled = this.i === this.adimlar.length - 1;
    document.querySelectorAll('#noktalar button').forEach((b, j) => b.setAttribute('aria-current', String(j === k.b)));
    history.replaceState(null, '', `#s${k.b + 1}`);
    this.degisti(k, onceki, yon);
  }
  ileri() { this.git(this.i + 1, 1); }
  geri() { this.git(this.i - 1, -1); }

  baslikGoster(s, buyuk) {
    const kap = this.el.baslik.parentElement;
    kap.classList.toggle('kucuk', !buyuk);
    for (const e of [this.el.ust, this.el.baslik]) e.classList.remove('acik');
    const sure = kelimeler(this.el.ust, s.eb, 150, 40);
    kelimeler(this.el.baslik, s.ti, sure + 150, 85);
    if (s.hint) { this.el.ipucu.textContent = s.hint; }
  }

  satirGoster(s, a) {
    const kap = this.el.satirlar;
    for (const p of kap.querySelectorAll('p.satir')) { p.classList.add('gidiyor'); setTimeout(() => p.remove(), 700); }
    if (a === 0) return;
    const p = document.createElement('p'); p.className = 'satir'; p.dataset.satir = a - 1;
    kap.appendChild(p);
    kelimeler(p, s.lines[a - 1], 380, 62);
  }

  kaynaklariKur() {
    const ol = $('#kaynakListe');
    for (const k of this.v.sources) {
      const li = document.createElement('li');
      li.append(`${k.title} · `);
      const a = document.createElement('a'); a.href = k.url; a.rel = 'noopener noreferrer'; a.target = '_blank'; a.textContent = k.url;
      const em = document.createElement('em'); em.textContent = `· Erişim: ${k.access}`;
      li.append(a, ' ', em); ol.appendChild(li);
    }
    $('#kaynakNot').textContent = this.v.sourcesNote;
    $('#kaynakBaslik').textContent = this.v.sourcesHeading;
    const [b1, b2] = this.v.closeButtons;
    $('#basaDon').textContent = b1; $('#kaynakAc').textContent = b2;
    $('#basaDon').addEventListener('click', (e) => { e.stopPropagation(); this.git(0, -1); });
    $('#kaynakAc').addEventListener('click', (e) => { e.stopPropagation(); this.kaynakPanel(true); });
    this.el.kaynak.addEventListener('click', (e) => { if (e.target === this.el.kaynak) this.kaynakPanel(false); });
    $('#kaynakKapat').addEventListener('click', (e) => { e.stopPropagation(); this.kaynakPanel(false); });
  }

  kaynakPanel(ac) {
    this.el.kaynak.classList.toggle('acik', ac); this.el.kaynak.setAttribute('aria-hidden', String(!ac));
    if (ac) $('#kaynakKapat').focus();
  }

  girdiKur() {
    const panelAcik = () => this.el.kaynak.classList.contains('acik');
    // görünür ileri / geri düğmeleri ve bölüm noktaları
    $('#geriBtn').addEventListener('click', (e) => { e.stopPropagation(); this.geri(); });
    $('#ileriBtn').addEventListener('click', (e) => { e.stopPropagation(); this.ileri(); });
    const nk = $('#noktalar');
    this.v.slides.forEach((s, b) => {
      const d = document.createElement('button'); d.type = 'button'; d.setAttribute('aria-label', `${b + 1}. bölüm: ${s.ti}`); d.title = s.ti;
      d.addEventListener('click', (e) => { e.stopPropagation(); this.bolumeGit(b); }); nk.appendChild(d);
    });
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { this.kaynakPanel(false); return; }
      if (panelAcik() || e.altKey || e.ctrlKey || e.metaKey) return;
      if ([' ', 'Enter'].includes(e.key) && e.target.closest?.('button')) return;   // odaktaki düğme kendi tıklamasını yapar
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); this.ileri(); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); this.geri(); }
      else if (e.key === 'Home') this.git(0, -1);
      else if (e.key === 'End') this.git(this.adimlar.length - 1, 1);
    });
    // tekerlek / dokunmatik yüzey kaydırması: biriktir, eşik ve bekleme
    let birikim = 0, kilit = 0;
    const panel = this.el.kaynak.querySelector('.panel');
    addEventListener('wheel', (e) => {
      if (panelAcik()) {                                  // panel açıkken arka plandaki tekerlek de listeyi kaydırır
        if (!panel.contains(e.target)) { e.preventDefault(); panel.scrollTop += e.deltaY; }
        return;
      }
      e.preventDefault();
      const now = performance.now();
      if (now < kilit) return;
      birikim += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(birikim) > 55) { birikim > 0 ? this.ileri() : this.geri(); birikim = 0; kilit = now + 650; }
    }, { passive: false });
    // dokunma: kısa dokunuş = ileri; kaydırma sola/yukarı = ileri, sağa/aşağı = geri
    let p0 = null;
    addEventListener('pointerdown', (e) => { if (e.target.closest('button,a,#kaynaklar,nav')) return; p0 = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    addEventListener('pointerup', (e) => {
      if (!p0 || panelAcik()) { p0 = null; return; }
      const dx = e.clientX - p0.x, dy = e.clientY - p0.y, d = Math.hypot(dx, dy); p0 = null;
      if (d < 12) { this.ileri(); return; }
      if (d > 45) { (Math.abs(dx) > Math.abs(dy) ? dx < 0 : dy < 0) ? this.ileri() : this.geri(); }
    });
    addEventListener('touchmove', (e) => { if (!panelAcik()) e.preventDefault(); }, { passive: false });
    addEventListener('hashchange', () => { const m = /^#s(\d+)$/.exec(location.hash); if (m) this.bolumeGit(+m[1] - 1); });
  }

  bolumeGit(b) { const i = this.adimlar.findIndex((x) => x.b === b); if (i >= 0) this.git(i, i > this.i ? 1 : -1); }
}
