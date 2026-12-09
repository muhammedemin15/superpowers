"""İngiliz kır malikânesi, gece (temsili, Georgian tarzı kırmızı tuğla): simetrik pencere düzeni, sütunlu giriş,
bacalar, çim ve çakıl yol. Pencerelerin bir kısmı içeriden aydınlık. Bölüm 10a. Çalıştır: blender -b ... set_malikane.py
"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(__file__))
from set_ortak import *  # noqa

s = Set('malikane')
r = random.Random(1945)
W, D, H = 26.0, 13.0, 10.5                       # gövde: x genişlik, y derinlik, saçak yüksekliği
M_TUGLA = pbr('Tugla', 'red_brick', 0.55, renk=(0.8, 0.62, 0.55))
M_TAS = pbr('Tas', 'white_sandstone_blocks_02' if False else 'brushed_concrete', 0.8, renk=(0.85, 0.82, 0.75))
M_CATI = pbr('Cati', 'clay_roof_tiles', 0.4, renk=(0.35, 0.33, 0.35))
M_CIM = pbr('Cim', 'sparse_grass', 0.25, renk=(0.5, 0.55, 0.45))
M_CAKIL = pbr('Cakil', 'brushed_concrete', 0.4, renk=(0.6, 0.58, 0.55))
M_KOYU = duz('PencereKaranlik', (0.012, 0.014, 0.02), 0.08)
M_ISIK = duz('PencereIsik', (0.7, 0.45, 0.2), 0.3, isima=(1.0, 0.62, 0.3), isima_guc=2.2)
M_KASA = duz('Kasa', (0.85, 0.84, 0.8), 0.5)
s.kutu('Cim', -40, -40, -0.1, 40 + W, 30, 0.0, M_CIM, 0.25)
s.kutu('Cakil', -6, -40, 0.0, W + 6, -0.5, 0.02, M_CAKIL, 0.5)
s.kutu('Govde', 0, 0, 0, W, D, H, M_TUGLA, 0.55)
s.kutu('Kaide', -0.1, -0.1, 0, W + 0.1, D + 0.1, 0.8, M_TAS)
s.kutu('Silme', -0.15, -0.15, H - 0.5, W + 0.15, D + 0.15, H, M_TAS)
# kırma çatı (dört eğimli)
cv = [(-0.4, -0.4, H), (W + 0.4, -0.4, H), (W + 0.4, D + 0.4, H), (-0.4, D + 0.4, H), (5, D / 2, H + 4.2), (W - 5, D / 2, H + 4.2)]
s.mesh('Cati', cv, [[0, 1, 5, 4], [1, 2, 5], [2, 3, 4, 5], [3, 0, 4]], M_CATI, duz=True, uv_olcek=0.4)
for x in (4.5, W - 4.5):
    s.kutu('Baca', x - 0.7, D / 2 - 1.6, H + 1.5, x + 0.7, D / 2 + 1.6, H + 6.0, M_TUGLA, 0.55)
    for k in range(3): s.torna('BacaKapak', [(0.18, 0), (0.18, 0.5)], 10, (x, D / 2 - 1.0 + k, H + 6.0), M_TUGLA)
# pencereler: 9 sütun x 3 kat (ön cephe y=0); ortada sütunlu giriş
SUT = 9; ara = W / SUT; ISIKLI = []
for k, (zc, hh) in enumerate(((2.4, 2.4), (5.6, 2.4), (8.5, 1.4))):
    for j in range(SUT):
        xc = ara * (j + 0.5)
        if k == 0 and j == SUT // 2: continue
        isik = r.random() < (0.38 if k < 2 else 0.15)
        s.kutu('PenKasa', xc - 0.62, -0.06, zc - hh / 2 - 0.06, xc + 0.62, 0.02, zc + hh / 2 + 0.06, M_KASA)
        s.kutu('Pen', xc - 0.55, -0.08, zc - hh / 2, xc + 0.55, -0.05, zc + hh / 2, M_ISIK if isik else M_KOYU)
        for t in (-0.18, 0.18): s.kutu('Kayit', xc + t * 0 - 0.015 + (t if False else 0), -0.09, zc - hh / 2, xc + 0.015, -0.08, zc + hh / 2, M_KASA) if t < 0 else None
        for zz in np.linspace(zc - hh / 2, zc + hh / 2, 4)[1:-1]: s.kutu('KayitY', xc - 0.55, -0.09, zz - 0.012, xc + 0.55, -0.08, zz + 0.012, M_KASA)
        s.kutu('Lento', xc - 0.75, -0.12, zc + hh / 2 + 0.06, xc + 0.75, 0.0, zc + hh / 2 + 0.32, M_TAS)
        if isik: ISIKLI.append(v3((xc, -0.3, zc)))
X = W / 2
s.kutu('Kapi', X - 0.8, -0.08, 0.8, X + 0.8, -0.04, 3.6, duz('Kapi', (0.04, 0.06, 0.05), 0.4))
s.kutu('Portik', X - 2.6, -2.6, 4.2, X + 2.6, 0, 4.7, M_TAS)
s.mesh('Alinlik', [(X - 2.7, -2.7, 4.7), (X + 2.7, -2.7, 4.7), (X, -2.7, 6.0), (X - 2.7, 0, 4.7), (X + 2.7, 0, 4.7), (X, 0, 6.0)],
       [[0, 1, 2], [3, 5, 4], [0, 3, 4, 1], [1, 4, 5, 2], [2, 5, 3, 0]], M_TAS, duz=True)
for dx in (-2.2, -0.9, 0.9, 2.2): s.torna('Sutun', [(0.28, 0), (0.24, 0.3), (0.22, 3.6), (0.3, 3.9)], 16, (X + dx, -2.3, 0.3), M_TAS)
s.kutu('Basamak', X - 3, -3.4, 0, X + 3, 0, 0.3, M_TAS)
# kara ağaç silüetleri (arka plan)
for i in range(14):
    x = r.uniform(-25, W + 25); y = r.uniform(D + 6, D + 22); hh = r.uniform(10, 18)
    s.torna('Agac', [(0.5, 0), (r.uniform(3, 5), hh * 0.35), (r.uniform(2.5, 4.5), hh * 0.75), (0.0, hh)], 10, (x, y, 0), duz('AgacKoyu', (0.02, 0.025, 0.02), 0.9))
s.dunya(hdri='qwantani_night_puresky', guc=0.55)
s.isik('Ay', 'SUN', (0, -30, 30), 0.08, (0.6, 0.7, 1.0), yaricap=0.02, yon=(0.3, 0.8, -0.5))
for i, p in enumerate(ISIKLI): s.isik(f'Ic{i}', 'POINT', Vector(p) + Vector((0, 0.6, 0)), 30.0, (1.0, 0.6, 0.3), yaricap=0.4)
s.birlestir(aci=70)
s.pisir('gece', set(s.isiklar), boyut=2048, ornek=160, lmax=4.0)
s.disa(govde=[W, D, H], isikli=ISIKLI)
