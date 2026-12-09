// Sunumu tek, kendi kendine yeten bir HTML dosyasına paketler: dist/heisenberg.html
// Kod esbuild ile birleştirilir; modeller, dokular, veriler ve yazı tipleri base64 olarak gömülür.
// Çift tıklayarak (file://) açılabilir; sunucu gerekmez.
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const A = (p) => path.join(KOK, p);
const V = A('assets/vendor');

// 1) JS paketi
const sonuc = await build({
  entryPoints: [A('assets/js/main.js')], bundle: true, format: 'esm', write: false, minify: true,
  target: 'es2022', legalComments: 'eof',
  alias: { three: path.join(V, 'three/three.module.js'), postprocessing: path.join(V, 'postprocessing/postprocessing.js') },
  plugins: [{ name: 'eklentiler', setup(b) { b.onResolve({ filter: /^three\/addons\// }, (a) => ({ path: path.join(V, 'three/addons', a.path.slice('three/addons/'.length)) })); } }],
});
const js = sonuc.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

// 2) CSS: yazı tipleri data adresine
let css = fs.readFileSync(A('assets/css/stil.css'), 'utf8').replace(/url\(\.\.\/fonts\/([^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(A('assets/fonts/' + f)).toString('base64')})`);

// 3) Varlıklar (alt klasörler dahil). Boyut için kalite kümesinden yalnızca biri gömülür (--set=hi|lo, varsayılan hi);
//    diğer kümenin adresleri gömülene yönlendirilir.
const SET = (process.argv.find((a) => a.startsWith('--set=')) || '--set=hi').slice(6), OBUR = SET === 'hi' ? 'lo' : 'hi';
const tur = { '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.json': 'application/json', '.bin': 'application/octet-stream' };
const varlik = {};
const gez = (d) => fs.readdirSync(A(d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? gez(`${d}/${e.name}`) : [`${d}/${e.name}`]));
for (const d of ['models', 'tex', 'data']) for (const yol of gez('assets/' + d)) {
  if (new RegExp(`_${OBUR}\\.(glb|webp)$`).test(yol)) continue;
  varlik[yol] = [tur[path.extname(yol)] || 'application/octet-stream', fs.readFileSync(A(yol)).toString('base64')];
}
const on = `<script>
(() => {
  const ham = JSON.parse(document.getElementById('varlik-veri').textContent), hazir = {};
  // ilk istendiğinde çözülür (bellek ve açılış süresi için)
  const al = (y) => {
    if (typeof y !== 'string') return undefined;
    if (!ham[y]) y = y.replace(/_${OBUR}\.(glb|webp)$/, '_${SET}.$1');
    if (!ham[y]) return undefined;
    if (!hazir[y]) { const [t, b] = ham[y], s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); hazir[y] = URL.createObjectURL(new Blob([u], { type: t })); }
    return hazir[y];
  };
  globalThis.__varlik = new Proxy({}, { get: (_, y) => al(y) });
  const f = globalThis.fetch.bind(globalThis);
  globalThis.fetch = (u, o) => f(al(u) || u, o);
})();
</script>`;

// 4) HTML
let html = fs.readFileSync(A('index.html'), 'utf8')
  .replace(/<link rel="preload"[^>]*>\n?/, '')
  .replace(/<link rel="stylesheet" href="assets\/css\/stil.css">/, () => `<style>${css}</style>`)
  .replace(/<script type="importmap">[\s\S]*?<\/script>\n?/, '')
  .replace(/<script type="module" src="assets\/js\/main.js"><\/script>/, () =>
    `<script type="application/json" id="varlik-veri">${JSON.stringify(varlik)}</script>\n${on}\n<script type="module">${js}</script>`);
fs.mkdirSync(A('dist'), { recursive: true });
fs.writeFileSync(A('dist/heisenberg.html'), html);
console.log('dist/heisenberg.html', (html.length / 1048576).toFixed(1), 'MB', 'küme:', SET);
