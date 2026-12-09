// ara/ içindeki Blender çıktılarını web için optimize eder -> assets/
// GLB: dedup + weld + (lo: simplify) + WebP dokular + meshopt sıkıştırma. Diğer dokular: WebP/JPEG.
// Kullanım: node scripts/glb_optimize.mjs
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
fs.mkdirSync(A('assets/models'), { recursive: true }); fs.mkdirSync(A('assets/tex'), { recursive: true }); fs.mkdirSync(A('assets/data'), { recursive: true });

const GLB = [
  ['ara/helgoland/ada.glb', 'assets/models/ada_hi.glb', 4096, 1],
  ['ara/helgoland/ada.glb', 'assets/models/ada_lo.glb', 2048, 0.45],
  ['ara/helgoland/oda.glb', 'assets/models/oda_hi.glb', 1024, 1],
  ['ara/helgoland/oda.glb', 'assets/models/oda_lo.glb', 512, 1],
  ['ara/helgoland/siluet.glb', 'assets/models/siluet.glb', 256, 1],
];
for (const [gir, cik, doku, oran] of GLB) {
  const doc = await io.read(A(gir));
  const adimlar = [dedup(), weld()];
  if (oran < 1) adimlar.push(simplify({ simplifier: MeshoptSimplifier, ratio: oran, error: 0.0004 }));
  adimlar.push(textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 84, resize: [doku, doku] }), prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await doc.transform(...adimlar);
  await io.write(A(cik), doc);
  console.log(cik, (fs.statSync(A(cik)).size / 1e6).toFixed(2), 'MB');
}

const DOKU = [
  ['ara/helgoland/kiyi.png', 'assets/tex/kiyi.webp', 1024, { lossless: true }],
  ['ara/helgoland/oda_lightmap.png', 'assets/tex/oda_lightmap_hi.webp', 2048, { quality: 92 }],
  ['ara/helgoland/oda_lightmap.png', 'assets/tex/oda_lightmap_lo.webp', 1024, { quality: 90 }],
  ['ara/dokular/deniz_normal.png', 'assets/tex/deniz_normal.webp', 512, { quality: 92 }],
  ['ara/dokular/defter_yorunge.png', 'assets/tex/defter_yorunge.webp', 1024, { quality: 90, alphaQuality: 100 }],
  ['kaynak/cc0/sparse_grass/diff.jpg', 'assets/tex/cim_detay.webp', 1024, { quality: 82 }],
  ['ara/gok/alacakaranlik_4k.jpg', 'assets/tex/gok_alacakaranlik_hi.jpg', 4096, null],
  ['ara/gok/alacakaranlik_2k.jpg', 'assets/tex/gok_alacakaranlik_lo.jpg', 2048, null],
  ['ara/gok/safak_4k.jpg', 'assets/tex/gok_safak_hi.jpg', 4096, null],
  ['ara/gok/safak_2k.jpg', 'assets/tex/gok_safak_lo.jpg', 2048, null],
];
for (const [gir, cik, boy, ops] of DOKU) {
  if (!fs.existsSync(A(gir))) { console.warn('yok:', gir); continue; }
  const s = sharp(A(gir)).resize(boy, boy, { fit: 'inside', withoutEnlargement: true });
  await (ops ? s.webp(ops) : s.jpeg({ quality: 86, mozjpeg: true })).toFile(A(cik));
  console.log(cik, (fs.statSync(A(cik)).size / 1e3).toFixed(0), 'KB');
}
for (const f of ['ara/helgoland/ada_meta.json', 'ara/helgoland/oda_meta.json', 'ara/gok/gok_meta.json', 'metinler.json'])
  fs.copyFileSync(A(f), A('assets/data', path.basename(f)));
if (fs.existsSync(A('ara/helgoland/zemin_siluet.bin'))) fs.copyFileSync(A('ara/helgoland/zemin_siluet.bin'), A('assets/data/zemin_siluet.bin'));
console.log('tamam');
