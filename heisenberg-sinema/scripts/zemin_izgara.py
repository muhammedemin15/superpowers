"""Silüet çevresindeki zemin yükseklik ızgarası (çim örnekleri için). helgoland_ada.py'nin yükseklik fonksiyonunu kullanır.
Çalıştır: blender -b --factory-startup -P scripts/zemin_izgara.py
Çıktı: ara/helgoland/zemin_siluet.bin (Float32, satır = kuzeyden güneye değil, y artan), meta ada_meta.json'a 'zemin' anahtarı eklenir."""
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
kod = open(os.path.join(os.path.dirname(__file__), 'helgoland_ada.py'), encoding='utf-8').read().split('# ---------------- 1)')[0]
sys.argv = [sys.argv[0], '--']
exec(compile(kod, 'helgoland_ada.py', 'exec'))
meta_yol = os.path.join(CIK, 'ada_meta.json')
meta = json.load(open(meta_yol))
cx, cy = meta['siluet']['konum'][:2]
N, ADIM = 201, 0.5
xs = cx - 50 + np.arange(N) * ADIM; ys = cy - 50 + np.arange(N) * ADIM
X, Y = np.meshgrid(xs, ys)
H = yukseklik(X, Y)[0].astype(np.float32)
H.tofile(os.path.join(CIK, 'zemin_siluet.bin'))
meta['zemin'] = dict(dosya='zemin_siluet.bin', x0=float(xs[0]), y0=float(ys[0]), adim=ADIM, n=N, duzen='satır = y (güneyden kuzeye), sütun = x')
json.dump(meta, open(meta_yol, 'w'), indent=1, ensure_ascii=False)
print('zemin ızgarası', H.min(), H.max())
