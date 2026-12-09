// ara/setler/<set>/ çıktılarını web için optimize eder (bölüm 1–12 setleri).
//   <set>.glb           -> assets/models/setler/<set>_hi.glb (doku ≤1024), _lo.glb (doku ≤512, hafif sadeleştirme)
//   <set>_lm_<v>.png    -> assets/tex/setler/<set>_lm_<v>_hi.webp (≤2048), _lo.webp (≤1024)
//   <set>_meta.json     -> assets/data/setler/<set>_meta.json
// Canlı öğelerin dokuları (ara/dokular, kaynak/cc0) -> assets/tex/ekstra/
// Kullanım: node scripts/set_optimize.mjs [set ...]
import fs from 'node:fs'; import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, textureCompress, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const K = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const A = (...p) => path.join(K, ...p);
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
for (const d of ['assets/models/setler', 'assets/tex/setler', 'assets/data/setler', 'assets/tex/ekstra']) fs.mkdirSync(A(d), { recursive: true });

const secili = process.argv.slice(2);
const setler = fs.readdirSync(A('ara/setler')).filter((s) => !secili.length || secili.includes(s));
for (const s of setler) {
  const kok = A('ara/setler', s);
  if (!fs.existsSync(path.join(kok, `${s}.glb`))) continue;
  for (const [ek, doku, oran] of [['hi', 1024, 1], ['lo', 512, 0.7]]) {
    const doc = await io.read(path.join(kok, `${s}.glb`));
    const ad = [dedup(), weld()];
    if (oran < 1) ad.push(simplify({ simplifier: MeshoptSimplifier, ratio: oran, error: 0.0002, lockBorder: true }));
    ad.push(textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 82, resize: [doku, doku] }), prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
    await doc.transform(...ad);
    const cik = A('assets/models/setler', `${s}_${ek}.glb`); await io.write(cik, doc);
    console.log(path.relative(K, cik), (fs.statSync(cik).size / 1e6).toFixed(2), 'MB');
  }
  for (const f of fs.readdirSync(kok).filter((f) => /_lm_.*\.png$/.test(f))) {
    const b = f.replace(/\.png$/, '');
    for (const [ek, boy] of [['hi', 2048], ['lo', 1024]]) {
      const cik = A('assets/tex/setler', `${b}_${ek}.webp`);
      await sharp(path.join(kok, f)).resize(boy, boy, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 90 }).toFile(cik);
      console.log(path.relative(K, cik), (fs.statSync(cik).size / 1e3).toFixed(0), 'KB');
    }
  }
  fs.copyFileSync(path.join(kok, `${s}_meta.json`), A('assets/data/setler', `${s}_meta.json`));
}

// canlı öğe dokuları
const EKSTRA = [
  ['ara/dokular/gazete.png', 'gazete.webp', 1024, {}], ['ara/dokular/cip.png', 'cip.webp', 2048, {}],
  ['ara/dokular/cip_isik.png', 'cip_isik.webp', 2048, {}], ['ara/dokular/para_dalga.png', 'para_dalga.webp', 512, {}],
  ['ara/dokular/para_nokta.png', 'para_nokta.webp', 512, {}], ['ara/dokular/madalya.png', 'madalya.webp', 1024, {}],
  ['ara/dokular/ayakizi.png', 'ayakizi.webp', 256, { alphaQuality: 100 }],
  ['kaynak/cc0/snow_02/diff.jpg', 'kar_diff.webp', 1024, {}], ['kaynak/cc0/snow_02/nor.jpg', 'kar_nor.webp', 1024, {}],
  ['kaynak/cc0/forest_leaves_02/diff.jpg', 'yaprak_diff.webp', 1024, {}], ['kaynak/cc0/forest_leaves_02/nor.jpg', 'yaprak_nor.webp', 1024, {}],
  ['kaynak/cc0/cobblestone_floor_04/nor.jpg', 'tas_nor.webp', 1024, {}],
];
if (!secili.length || secili.includes('ekstra')) for (const [gir, cik, boy, ops] of EKSTRA) {
  if (!fs.existsSync(A(gir))) { console.warn('yok:', gir); continue; }
  await sharp(A(gir)).resize(boy, boy, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 86, ...ops }).toFile(A('assets/tex/ekstra', cik));
  console.log('assets/tex/ekstra/' + cik);
}
console.log('tamam');
