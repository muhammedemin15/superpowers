"""Islak Arnavut kaldırımlı gece sokağı (temsili, 1920'ler–40'lar), gaz lambaları ve bir otomobil.
Bölüm 5b (fotoğraf benzetmesi), 5c (ölçek dalışının başı), 8a (yağmur ve gazete).
Otomobil canlı nesnedir ('Araba', Three.js'te hareket eder). Çalıştır: blender -b --factory-startup -P scripts/set_sokak.py -- [--hizli]
"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(__file__))
from set_ortak import *  # noqa

s = Set('sokak')
L, YOL, KALDIRIM = 64.0, 7.0, 2.2               # sokak boyu (y), yol genişliği (x), kaldırım
X0, X1 = -YOL / 2 - KALDIRIM, YOL / 2 + KALDIRIM
M_TAS = pbr('ArnavutTas', 'cobblestone_floor_04', 0.4, renk=(0.62, 0.6, 0.58), puruz=0.35)
M_KALDIRIM = pbr('Kaldirim', 'brushed_concrete', 0.5, renk=(0.55, 0.53, 0.5))
M_SIVA = [pbr('Siva%d' % i, 'plastered_wall', 0.6, renk=c) for i, c in enumerate([(0.62, 0.55, 0.45), (0.5, 0.48, 0.44), (0.58, 0.5, 0.42)])]
M_TUGLA = pbr('Tugla', 'red_brick', 0.5, renk=(0.7, 0.6, 0.55))
M_KOYU = pbr('Koyu', 'dark_wood', 1.0, renk=(0.35, 0.3, 0.28))
M_DEMIR = duz('Demir', (0.03, 0.03, 0.03), 0.45, metal=0.8)
M_CAMK = duz('PencereKaranlik', (0.01, 0.012, 0.016), 0.08)
M_CAMI = duz('PencereIsik', (0.6, 0.38, 0.18), 0.3, isima=(1.0, 0.6, 0.28), isima_guc=1.6)
M_FENER = duz('FenerCam', (1.0, 0.8, 0.5), 0.2, isima=(1.0, 0.72, 0.4), isima_guc=6.0)
r = random.Random(1927)

s.kutu('Yol', -YOL / 2, 0, -0.05, YOL / 2, L, 0, M_TAS, 0.5)
for sx in (-1, 1):
    xa, xb = (X0, -YOL / 2) if sx < 0 else (YOL / 2, X1)
    s.kutu('Kaldirim', xa, 0, 0, xb, L, 0.14, M_KALDIRIM, 0.5)
    s.kutu('Bordur', (xa if sx > 0 else xb - 0.18), 0, 0, (xa + 0.18 if sx > 0 else xb), L, 0.15, M_KALDIRIM)
    # cepheler: farklı genişlik/yükseklikte bitişik binalar
    y = 0.0
    while y < L:
        g = r.uniform(7, 12); h = r.uniform(11, 17); kat = 3.4
        x_on = X0 if sx < 0 else X1; x_arka = x_on + sx * -0.0 + (-6 if sx < 0 else 6)
        malz = M_TUGLA if r.random() < 0.3 else M_SIVA[r.randrange(3)]
        xa_, xb_ = (x_on - 6, x_on) if sx < 0 else (x_on, x_on + 6)
        s.kutu('Bina', xa_, y, 0, xb_, y + g - 0.05, h, malz, 0.5)
        s.kutu('Korniş', xa_ - (0 if sx < 0 else 0.25), y, h - 0.4, xb_ + (0.25 if sx < 0 else 0), y + g - 0.05, h - 0.2, M_SIVA[1])
        s.kutu('Sokel', (xb_ if sx < 0 else xa_) - (0.12 if sx < 0 else 0.0), y, 0.14, (xb_ if sx < 0 else xa_) + (0.0 if sx < 0 else 0.12), y + g - 0.05, 0.9, M_KALDIRIM)
        n = max(2, int(g / 2.4)); ara = g / n
        for k in range(int(h / kat)):
            for j in range(n):
                yc = y + ara * (j + 0.5); zc = 1.7 + k * kat if k else 1.6
                xf = x_on                                     # cephe düzlemi
                gen, yuk = (1.0, 1.7) if k else (1.6, 2.2)
                isik = r.random() < (0.18 if k else 0.35)
                derin = 0.18 * (-sx)
                s.kutu('PenGirinti', xf + (0 if sx < 0 else -0.0) + (-0.02 if sx < 0 else 0.0) - (0.0), yc - gen / 2, zc - yuk / 2, xf + (0.02 if sx > 0 else 0.0), yc + gen / 2, zc + yuk / 2,
                       M_CAMI if isik else M_CAMK)
                s.kutu('Denizlik', xf - 0.08 * (1 if sx < 0 else 0) - (0 if sx < 0 else -0.0), yc - gen / 2 - 0.06, zc - yuk / 2 - 0.08, xf + 0.08 * (1 if sx > 0 else 0) + (0.0), yc + gen / 2 + 0.06, zc - yuk / 2, M_SIVA[1])
        y += g
# gaz lambaları (iki yanda, şaşırtmalı)
LAMBALAR = []
for i, y in enumerate([6, 18, 30, 42, 54]):
    for sx in (-1, 1):
        if (i + (sx > 0)) % 2: continue
        x = sx * (YOL / 2 + 0.45)
        P = Vector((x, y, 0.14))
        s.torna('LambaKaide', [(0.14, 0), (0.12, 0.35), (0.07, 0.45), (0.05, 0.6)], 12, P, M_DEMIR)
        s.silindir('LambaDirek', P + Vector((0, 0, 0.6)), P + Vector((0, 0, 3.4)), 0.045, M_DEMIR, seg=10)
        F = P + Vector((0, 0, 3.6))
        s.torna('FenerCati', [(0.22, 0.25), (0.12, 0.4), (0.0, 0.45)], 4, F, M_DEMIR)
        s.torna('FenerCam', [(0.12, -0.15), (0.2, 0.25)], 4, F, M_FENER, kapak=False)
        s.torna('FenerTaban', [(0.13, -0.2), (0.12, -0.15), (0.0, -0.15)], 4, F, M_DEMIR)
        LAMBALAR.append(F + Vector((0, 0, 0.05)))
# otomobil (1920'ler, temsili): tek canlı nesne 'Araba' (+z yukarı, +y ileri), tekerlekler ayrı
M_BOYA = duz('ArabaBoya', (0.02, 0.025, 0.03), 0.18, metal=0.3)
M_KROM = duz('Krom', (0.8, 0.8, 0.8), 0.15, metal=1.0)
M_LASTIK = duz('Lastik', (0.02, 0.02, 0.02), 0.85)
M_FAR = duz('Far', (1.0, 0.95, 0.85), 0.1, isima=(1.0, 0.9, 0.7), isima_guc=4.0)
M_STOP = duz('Stop', (0.6, 0.02, 0.01), 0.2, isima=(1.0, 0.05, 0.02), isima_guc=4.0)
A = Vector((0, 0, 0))
parca = []
parca.append(s.kutu('Kaput', -0.42, 0.95, 0.62, 0.42, 2.05, 1.15, M_BOYA, statik=False, egim=0.05))
parca.append(s.kutu('Kabin', -0.72, -0.9, 0.55, 0.72, 0.95, 1.4, M_BOYA, statik=False, egim=0.06))
parca.append(s.kutu('Tavan', -0.74, -1.0, 1.4, 0.74, 0.85, 1.85, M_BOYA, statik=False, egim=0.08))
parca.append(s.kutu('CamOn', -0.62, 0.84, 1.42, 0.62, 0.87, 1.78, M_CAMK, statik=False))
for sx in (-1, 1):
    parca.append(s.kutu('YanCam', sx * 0.745 - 0.005, -0.6, 1.42, sx * 0.745 + 0.005, 0.7, 1.75, M_CAMK, statik=False))
    parca.append(s.kutu('Basamak', sx * 0.72 - (0.2 if sx > 0 else 0) * -1 - (0.0), -1.4, 0.38, sx * 0.92, 1.6, 0.42, M_BOYA, statik=False))
    for (y0, y1) in ((1.25, 2.15), (-1.95, -1.05)):          # çamurluklar
        parca.append(s.kutu('Camurluk', sx * 0.62 - 0.14, y0, 0.62, sx * 0.62 + 0.14, y1, 0.82, M_BOYA, statik=False, egim=0.06))
    parca.append(s.torna('Far', [(0.0, 0.0), (0.11, 0.02), (0.12, 0.09), (0.0, 0.1)], 16, (sx * 0.38, 2.1, 1.05), M_FAR, statik=False, matris=Matrix.Rotation(math.radians(-90), 4, 'X')))
    parca.append(s.kutu('StopLamba', sx * 0.6 - 0.05, -1.98, 0.78, sx * 0.6 + 0.05, -1.95, 0.86, M_STOP, statik=False))
parca.append(s.kutu('Panjur', -0.36, 2.04, 0.62, 0.36, 2.09, 1.1, M_KROM, statik=False))
parca.append(s.kutu('Tampon', -0.82, 2.25, 0.4, 0.82, 2.33, 0.48, M_KROM, statik=False))
parca.append(s.kutu('Bagaj', -0.6, -1.95, 0.5, 0.6, -1.0, 1.15, M_BOYA, statik=False, egim=0.06))
for (x, y) in ((-0.62, 1.7), (0.62, 1.7), (-0.62, -1.5), (0.62, -1.5)):
    parca.append(s.torna('Teker', [(0.18, -0.08), (0.36, -0.08), (0.38, 0.0), (0.36, 0.08), (0.18, 0.08)], 24, (x, y, 0.38), M_LASTIK, statik=False, matris=Matrix.Rotation(math.radians(90), 4, 'Y')))
    parca.append(s.torna('Jant', [(0.0, -0.085), (0.18, -0.085), (0.18, 0.085), (0.0, 0.085)], 16, (x, y, 0.38), M_KROM, statik=False, matris=Matrix.Rotation(math.radians(90), 4, 'Y')))
s.canli = [o for o in s.canli if o not in parca]
aktif(parca[0], *parca[1:]); bpy.ops.object.join(); araba = bpy.context.active_object; araba.name = 'Araba'
s.canli.append(araba)
# ışık: gece gökyüzü (çok sönük) + gaz lambaları + aydınlık pencerelerin ışıması
s.dunya(hdri='qwantani_night_puresky', guc=0.5)
for i, F in enumerate(LAMBALAR):
    s.isik(f'Lamba{i}', 'POINT', F, 120.0, (1.0, 0.68, 0.36), yaricap=0.12)
s.birlestir(aci=70)
s.pisir('gece', {f'Lamba{i}' for i in range(len(LAMBALAR))}, boyut=2048, ornek=192, lmax=6.0)
s.disa(sokak=dict(L=L, yol=YOL, kaldirim=KALDIRIM), lambalar=[v3(f) for f in LAMBALAR])
