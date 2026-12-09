"""Stockholm konser salonu (temsili): avizeler, boş koltuk sıraları, yüksek pencereler, sahne. Bölüm 7b.
Çalıştır: blender -b --factory-startup -P scripts/set_konser.py -- [--hizli]
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from set_ortak import *  # noqa

s = Set('konser')
W, D, H = 26.0, 36.0, 15.0
PENLER = [(8 + i * 6.5, 10.5 + i * 6.5) for i in range(4)]
PZ = (7.0, 12.5)
M_DUVAR = pbr('Duvar', 'painted_plaster_wall', 0.35, renk=(0.92, 0.84, 0.68))
M_ZEMIN = pbr('Zemin', 'herringbone_parquet', 0.35, renk=(0.75, 0.6, 0.46))
M_KOLTUK = pbr('Koltuk', 'velour_velvet', 2.0, renk=(0.42, 0.06, 0.06))
M_AHSAP = pbr('Ahsap', 'black_walnut_veneer_01', 0.8)
M_ALTIN = duz('Altin', (0.85, 0.65, 0.3), 0.3, metal=1.0)
M_AMPUL = duz('Ampul', (1.0, 0.85, 0.6), 0.3, isima=(1.0, 0.8, 0.55), isima_guc=12.0)
M_CAM = duz('Cam', (0.95, 0.97, 1.0), 0.02, alfa=0.1)
M_SUTUN = pbr('Sutun', 'marble_01', 0.6, renk=(0.95, 0.92, 0.85))
delik = [(y, a, b, PZ[0], PZ[1]) for (a, b) in PENLER for y in ('w', 'e')]
s.oda(W, D, H, M_DUVAR, M_ZEMIN, delikler=delik)
for (a, b) in PENLER:
    for x, nm in ((-0.07, 'x+'), (W + 0.07, 'x-')):
        s.duzlem('PencereCam', (x, (a + b) / 2, (PZ[0] + PZ[1]) / 2), b - a, PZ[1] - PZ[0], M_CAM, nm, statik=False)
    for x in (0.0, W - 0.6):
        s.kutu('Pilaster', x, a - 1.2, 0, x + 0.6, a - 0.6, H - 0.8, M_SUTUN)
s.kutu('Korniş', 0, 0, H - 0.8, W, D, H - 0.5, M_DUVAR)
# sahne (güneyde) ve arka duvar paneli, org boruları gibi dikey çıtalar
s.kutu('Sahne', 0, 0, 0, W, 7.5, 1.2, M_AHSAP, 0.6)
s.kutu('SahneOn', 0, 7.45, 0, W, 7.6, 1.25, M_AHSAP)
for i in range(30):
    x = 5 + i * 0.55; hh = 6 + 2.5 * math.sin(i / 29 * math.pi)
    s.silindir('Boru', (x, 0.5, 4.0), (x, 0.5, 4.0 + hh), 0.16, M_ALTIN, seg=10)
# koltuk sıraları (orta blok + iki yan blok)
for r in range(16):
    y = 10.0 + r * 1.05; z = r * 0.12
    s.kutu('Basamak', 0.8, y - 0.1, 0, W - 0.8, y + 0.95, z, M_ZEMIN, 0.5)
    for (xa, xb) in ((2.0, 8.5), (9.7, 16.3), (17.5, 24.0)):
        n = int((xb - xa) / 0.58)
        for i in range(n):
            x = xa + i * 0.58
            s.kutu('KoltukOtur', x + 0.03, y + 0.15, z + 0.4, x + 0.55, y + 0.6, z + 0.5, M_KOLTUK)
            s.kutu('KoltukSirt', x + 0.03, y + 0.6, z + 0.45, x + 0.55, y + 0.72, z + 1.05, M_KOLTUK)
        s.kutu('KoltukKol', xa - 0.04, y + 0.1, z, xb + 0.04, y + 0.75, z + 0.62, M_AHSAP) if False else None
# avizeler (3 sıra) — kademeli halkalar + ampuller
AVIZE = []
for (x, y) in ((W / 2, 13.0), (W / 2, 21.0), (W / 2, 29.0)):
    C = Vector((x, y, H - 3.6))
    s.silindir('AvizeZincir', C + Vector((0, 0, 0.8)), (x, y, H), 0.03, M_ALTIN, seg=6)
    for k, (R, z) in enumerate(((1.4, 0.0), (1.0, 0.45), (0.6, 0.85))):
        s.torna('AvizeHalka', [(R, z - 0.04), (R + 0.06, z), (R, z + 0.04), (R - 0.06, z)], 32, C, M_ALTIN)
        n = 16 - k * 4
        for j in range(n):
            a = 2 * math.pi * j / n
            p = C + Vector((R * math.cos(a), R * math.sin(a), z + 0.1))
            s.torna('Ampul', [(0.0, 0.0), (0.045, 0.03), (0.045, 0.08), (0.0, 0.12)], 8, p, M_AMPUL)
    s.torna('AvizeGovde', [(0.0, -0.6), (0.25, -0.3), (0.18, 0.5), (0.08, 1.0)], 16, C, M_ALTIN)
    AVIZE.append(C)
s.dunya(hdri='qwantani_night_puresky', guc=0.25)
for i, C in enumerate(AVIZE):
    for k, (R, z) in enumerate(((1.4, 0.1), (0.9, 0.5))):
        s.isik(f'Avize{i}_{k}', 'POINT', C + Vector((0, 0, z)), 2600.0 if k == 0 else 1200.0, (1.0, 0.8, 0.55), yaricap=R)
s.birlestir(aci=70)
s.pisir('isik', set(s.isiklar), boyut=2048, ornek=192, lmax=8.0)
s.disa(oda=[W, D, H], avizeler=[v3(c) for c in AVIZE], pencereler=PENLER, pz=list(PZ))
