// node_modules'tan çalışma zamanı dosyalarını assets/vendor ve assets/fonts altına kopyalar (tekrar çalıştırılabilir).
import fs from 'node:fs'; import path from 'node:path';
const K = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const kopya = (a, b) => { const h = path.join(K, b); fs.mkdirSync(path.dirname(h), { recursive: true }); fs.copyFileSync(path.join(K, 'node_modules', a), h); };
const T = 'three/examples/jsm/';
[
  ['three/build/three.module.js', 'assets/vendor/three/three.module.js'],
  ['three/build/three.core.js', 'assets/vendor/three/three.core.js'],
  [T + 'loaders/GLTFLoader.js', 'assets/vendor/three/addons/loaders/GLTFLoader.js'],
  [T + 'utils/BufferGeometryUtils.js', 'assets/vendor/three/addons/utils/BufferGeometryUtils.js'],
  [T + 'utils/SkeletonUtils.js', 'assets/vendor/three/addons/utils/SkeletonUtils.js'],
  [T + 'libs/meshopt_decoder.module.js', 'assets/vendor/three/addons/libs/meshopt_decoder.module.js'],
  ['three/LICENSE', 'assets/vendor/three/LICENSE'],
  ['postprocessing/build/index.js', 'assets/vendor/postprocessing/postprocessing.js'],
  ['postprocessing/LICENSE.md', 'assets/vendor/postprocessing/LICENSE.md'],
].forEach(([a, b]) => kopya(a, b));
for (const [p, ad] of [['eb-garamond', 'eb-garamond'], ['inter', 'inter']]) {
  const d = path.join(K, 'node_modules/@fontsource', p, 'files');
  for (const f of fs.readdirSync(d)) if (/-(latin|latin-ext)-(400|500|600)-(normal|italic)\.woff2$/.test(f) && !(ad === 'inter' && f.includes('italic'))) kopya(`@fontsource/${p}/files/${f}`, `assets/fonts/${f}`);
  kopya(`@fontsource/${p}/LICENSE`, `assets/fonts/${ad}-LICENSE.txt`);
}
console.log('vendor kopyalandı');
