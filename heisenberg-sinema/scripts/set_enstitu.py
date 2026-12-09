"""Kopenhag'da enstitü çalışma odası (temsili): kış günü pencereden ışık, ahşap masa, masaya dönük olmayan boş
sandalye, kitaplık, kara tahta. Bölüm 6b (dönen madeni para, canlı) ve 6c (geri çekilme, akşam alacası).
Çalıştır: blender -b --factory-startup -P scripts/set_enstitu.py -- [--hizli]
"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(__file__))
from set_ortak import *  # noqa

s = Set('enstitu')
W, D, H = 5.4, 5.0, 3.3
PEN = (1.4, 3.6, 0.85, 2.75)                     # kuzey duvarı (x0, x1, z0, z1)
M_DUVAR = pbr('Duvar', 'painted_plaster_wall', 0.7, renk=(0.86, 0.84, 0.76))
M_ZEMIN = pbr('Zemin', 'old_wood_floor', 0.6, renk=(0.8, 0.68, 0.55))
M_MASA = pbr('Masa', 'wood_table_worn', 0.8, renk=(0.95, 0.82, 0.66))
M_KOYU = pbr('Koyu', 'dark_wood', 1.0, renk=(0.6, 0.5, 0.42))
M_KITAP = [duz('Kitap%d' % i, c, 0.65) for i, c in enumerate([(0.32, 0.1, 0.06), (0.1, 0.16, 0.12), (0.3, 0.24, 0.14), (0.12, 0.12, 0.2), (0.4, 0.34, 0.26)])]
M_CAM = duz('Cam', (0.95, 0.97, 1.0), 0.02, alfa=0.1)
M_KAGIT = resimli('Kagit', 'mektup.png', 0.85)
r = random.Random(1930)
s.oda(W, D, H, M_DUVAR, M_ZEMIN, delikler=[('n', PEN[0], PEN[1], PEN[2], PEN[3])])
x0, x1, z0, z1 = PEN; xm = (x0 + x1) / 2
for (a) in ((x0, D + 0.04, z0, x0 + 0.06, D + 0.1, z1), (x1 - 0.06, D + 0.04, z0, x1, D + 0.1, z1), (x0, D + 0.04, z1 - 0.06, x1, D + 0.1, z1), (xm - 0.03, D + 0.05, z0, xm + 0.03, D + 0.09, z1)):
    s.kutu('Kasa', *a, M_KOYU)
for zz in (z0 + 0.63, z0 + 1.27): s.kutu('KayitY', x0, D + 0.05, zz - 0.02, x1, D + 0.09, zz + 0.02, M_KOYU)
s.kutu('Denizlik', x0 - 0.08, D - 0.1, z0 - 0.05, x1 + 0.08, D + 0.04, z0, M_KOYU)
s.duzlem('PencereCam', (xm, D + 0.07, (z0 + z1) / 2), x1 - x0, z1 - z0, M_CAM, 'y-', statik=False)
s.kutu('Radyator', x0 + 0.3, D - 0.18, 0.15, x1 - 0.3, D - 0.08, 0.7, duz('Radyator', (0.75, 0.73, 0.68), 0.5))
# masa (pencereye dik, odanın ortasında), üstte kâğıtlar ve kalem
MZ = 0.76; MX0, MX1, MY0, MY1 = 1.6, 3.4, 2.4, 3.4
s.kutu('MasaUst', MX0, MY0, MZ - 0.045, MX1, MY1, MZ, M_MASA, 0.9, egim=0.006)
for (x, y) in ((MX0 + 0.06, MY0 + 0.06), (MX1 - 0.06, MY0 + 0.06), (MX0 + 0.06, MY1 - 0.06), (MX1 - 0.06, MY1 - 0.06)):
    s.kutu('MasaAyak', x - 0.03, y - 0.03, 0, x + 0.03, y + 0.03, MZ - 0.045, M_KOYU)
for i in range(4):
    a = r.uniform(-20, 20)
    s.kutu('Kagit', -0.105, -0.148, 0, 0.105, 0.148, 0.001, M_KAGIT, matris=Matrix.Translation((2.0 + i * 0.12 + r.uniform(-.05, .05), 3.05 + r.uniform(-.1, .1), MZ + 0.0005 + i * 0.0012)) @ Matrix.Rotation(math.radians(a), 4, 'Z'))
PARA = Vector((2.75, 2.78, MZ))
# sandalye: masaya dönük değil (sırtı masaya, pencereye bakar)
SX, SY = 2.5, 2.0
s.kutu('SandOtur', SX - 0.22, SY - 0.22, 0.45, SX + 0.22, SY + 0.22, 0.49, M_KOYU)
for (dx, dy) in ((-0.19, -0.19), (0.19, -0.19), (-0.19, 0.19), (0.19, 0.19)):
    s.kutu('SandAyak', SX + dx - 0.018, SY + dy - 0.018, 0, SX + dx + 0.018, SY + dy + 0.018, 0.45, M_KOYU)
s.kutu('SandSirt', SX - 0.22, SY - 0.24, 0.49, SX + 0.22, SY - 0.19, 0.98, M_KOYU)
s.kutu('SandSirtUst', SX - 0.23, SY - 0.25, 0.9, SX + 0.23, SY - 0.18, 0.98, M_KOYU)
# kitaplık (batı duvarı), kara tahta (doğu)
s.kutu('RafArka', 0, 0.8, 0, 0.03, 2.6, 2.4, M_KOYU)
for zr in (0.05, 0.5, 0.95, 1.4, 1.85, 2.35):
    s.kutu('Raf', 0, 0.8, zr - 0.03, 0.34, 2.6, zr, M_KOYU)
    if zr > 2.3: continue
    y = 0.82
    while y < 2.55:
        g = r.uniform(0.025, 0.06); hh = r.uniform(0.24, 0.38); d = r.uniform(0.18, 0.28)
        if y + g > 2.58: break
        s.kutu('Kitap', 0.03, y, zr, 0.03 + d, y + g, zr + hh, M_KITAP[r.randrange(5)]); y += g + 0.002
s.duzlem('Tahta', (W - 0.02, 2.5, 1.7), 2.2, 1.2, resimli('TahtaMalz', 'tahta.png', 0.92), 'x-')
s.kutu('TahtaCerceve', W - 0.03, 1.36, 1.06, W, 3.64, 2.34, M_KOYU)
s.dunya(hdri='kloofendal_overcast_puresky', guc=0.8)
s.isik('Gok', 'AREA', (xm, D + 0.4, (z0 + z1) / 2), 260.0, (0.82, 0.88, 1.0), boyut=(x1 - x0, z1 - z0), yon=(0, -1, -0.15))
s.birlestir()
s.pisir('gun', {'Gok'}, boyut=2048, ornek=256, lmax=8.0)
s.nokta('para', PARA); s.nokta('sandalye', (SX, SY, 0.7)); s.nokta('pencere', (xm, D + 0.07, (z0 + z1) / 2))
s.disa(oda=[W, D, H], pencere=list(PEN))
