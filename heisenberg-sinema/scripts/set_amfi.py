"""Münih amfisi (temsili, 1920'ler): kara tahtada okunaksız formüller, kürsüde üç fincan, üç sandalye,
yükselen ahşap sıralar, yüksek pencerelerden soğuk gün ışığı. Bölüm 2b.
Çalıştır: blender -b --factory-startup -P scripts/set_amfi.py -- [--hizli]
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from set_ortak import *  # noqa

s = Set('amfi')
W, D, H = 11.0, 13.0, 6.5
PENLER = [(2.0, 3.4), (5.0, 6.4), (8.0, 9.4), (11.0, 12.4)]     # batı duvarı pencereleri (y aralıkları)
PZ = (3.3, 5.8)
M_DUVAR = pbr('Duvar', 'painted_plaster_wall', 0.8, renk=(0.82, 0.8, 0.72))
M_ZEMIN = pbr('Zemin', 'old_wood_floor', 0.6, renk=(0.75, 0.65, 0.55))
M_SIRA = pbr('Sira', 'wood_table_worn', 1.0, renk=(0.75, 0.6, 0.45))
M_KOYU = pbr('Koyu', 'dark_wood', 1.0, renk=(0.6, 0.48, 0.4))
M_TAHTA = resimli('Tahta', 'tahta.png', 0.92)
M_FINCAN = duz('Fincan', (0.9, 0.88, 0.82), 0.25)
M_CAM = duz('Cam', (0.95, 0.97, 1.0), 0.02, alfa=0.1)

s.oda(W, D, H, M_DUVAR, M_ZEMIN, delikler=[('w', a, b, PZ[0], PZ[1]) for (a, b) in PENLER])
for (a, b) in PENLER:
    m = (a + b) / 2
    s.kutu('KayitD', -0.09, m - 0.03, PZ[0], -0.05, m + 0.03, PZ[1], M_KOYU)
    for zz in (4.1, 4.9): s.kutu('KayitY', -0.09, a, zz - 0.025, -0.05, b, zz + 0.025, M_KOYU)
    s.duzlem('PencereCam', (-0.07, m, (PZ[0] + PZ[1]) / 2), b - a, PZ[1] - PZ[0], M_CAM, 'x+', statik=False)
s.kutu('Lambri', 0, 0, 0, W, 0.03, 1.0, M_KOYU)
# kara tahta (güney duvarı) iki parça + tebeşir rafı
for (x0, x1) in ((1.8, 5.4), (5.6, 9.2)):
    s.kutu('TahtaCerceve', x0 - 0.06, 0.0, 0.94, x1 + 0.06, 0.05, 2.66, M_KOYU)
    s.duzlem('Tahta', ((x0 + x1) / 2, 0.055, 1.8), x1 - x0, 1.6, M_TAHTA, 'y+')
    s.kutu('TebesirRaf', x0, 0.0, 0.9, x1, 0.12, 0.94, M_KOYU)
# kürsü masası, üç fincan, üç sandalye
KX0, KX1, KY0, KY1, KZ = 3.6, 7.4, 1.5, 2.3, 0.95
s.kutu('Kursu', KX0, KY0, KZ - 0.05, KX1, KY1, KZ, M_KOYU, egim=0.008)
s.kutu('KursuOn', KX0 + 0.03, KY1 - 0.04, 0.05, KX1 - 0.03, KY1 - 0.01, KZ - 0.05, M_KOYU)
s.kutu('KursuYan', KX0 + 0.03, KY0 + 0.03, 0.0, KX0 + 0.08, KY1 - 0.03, KZ - 0.05, M_KOYU); s.kutu('KursuYan', KX1 - 0.08, KY0 + 0.03, 0.0, KX1 - 0.03, KY1 - 0.03, KZ - 0.05, M_KOYU)
for i, x in enumerate((4.6, 5.5, 6.4)):
    F = Vector((x + (0.12 if i == 1 else 0), 1.85 + 0.05 * (i - 1), KZ))
    s.torna('Tabak', [(0.07, 0), (0.075, 0.008), (0.06, 0.006), (0.0, 0.004)], 28, F, M_FINCAN)
    s.torna('Fincan', [(0.028, 0.008), (0.03, 0.01), (0.041, 0.05), (0.043, 0.066), (0.039, 0.066), (0.037, 0.05), (0.025, 0.015), (0.0, 0.015)], 28, F, M_FINCAN)
    s.nokta(f'fincan{i}', F + Vector((0, 0, 0.04)))
    # sandalyeler masanın arkasında (tahta tarafında), sıralara dönük
    SX, SY = x, 1.05
    s.kutu('SandOtur', SX - 0.22, SY - 0.2, 0.45, SX + 0.22, SY + 0.2, 0.49, M_KOYU)
    for (dx, dy) in ((-0.19, -0.17), (0.19, -0.17), (-0.19, 0.17), (0.19, 0.17)):
        s.kutu('SandAyak', SX + dx - 0.018, SY + dy - 0.018, 0, SX + dx + 0.018, SY + dy + 0.018, 0.45, M_KOYU)
    s.kutu('SandSirt', SX - 0.22, SY - 0.22, 0.49, SX + 0.22, SY - 0.18, 0.95, M_KOYU)
# yükselen sıralar (kuzeye doğru): basamak + sıra masası + oturak
Y0, AD = 3.6, 1.05
for r in range(8):
    y = Y0 + r * AD; z = r * 0.36
    s.kutu('Basamak', 0.6, y, 0, W - 0.6, y + AD, z + 0.02, M_ZEMIN, 0.5)
    s.kutu('Oturak', 1.2, y + 0.55, z + 0.42, W - 1.2, y + 0.9, z + 0.46, M_SIRA)
    s.kutu('OturakSirt', 1.2, y + 0.9, z + 0.46, W - 1.2, y + 0.95, z + 0.86, M_SIRA)
    s.kutu('SiraMasa', 1.2, y + 0.05, z + 0.78, W - 1.2, y + 0.42, z + 0.82, M_SIRA)
    s.kutu('SiraOn', 1.2, y + 0.02, z + 0.02, W - 1.2, y + 0.07, z + 0.8, M_SIRA)
    for x in (1.25, W / 2, W - 1.25): s.kutu('SiraAyak', x - 0.03, y + 0.42, z, x + 0.03, y + 0.9, z + 0.42, M_KOYU)
s.dunya(hdri='kloofendal_overcast_puresky', guc=1.4)
s.isik('Gunes', 'SUN', (-5, 6, 9), 2.2, (0.86, 0.92, 1.0), yaricap=0.03, yon=(0.7, -0.22, -0.68))
s.birlestir()
s.pisir('gun', {'Gunes'}, boyut=2048, ornek=256, lmax=8.0)
s.nokta('tahta', (5.5, 0.06, 1.8)); s.nokta('kursu', (5.5, 1.9, KZ))
s.disa(oda=[W, D, H], sira=[Y0, AD])
