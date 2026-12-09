"""Modern, sakin MR odası (temsili): beyaz karo duvarlar, büyük halka biçimli tarayıcı, hasta masası, tavan panelleri.
Halkanın içindeki minik pusulalar canlıdır (Three.js). Bölüm 11c. Çalıştır: blender -b ... set_mr.py
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from set_ortak import *  # noqa

s = Set('mr')
W, D, H = 6.5, 7.0, 3.0
M_DUVAR = pbr('Duvar', 'long_white_tiles', 0.6, renk=(0.92, 0.94, 0.96))
M_ZEMIN = pbr('Zemin', 'marble_01', 0.5, renk=(0.85, 0.87, 0.9))
M_GOVDE = duz('Govde', (0.93, 0.94, 0.95), 0.3)
M_HALKA = duz('HalkaIc', (0.86, 0.88, 0.9), 0.25)
M_MAVI = duz('Serit', (0.1, 0.35, 0.65), 0.3)
M_PANEL = duz('Panel', (1.0, 1.0, 1.0), 0.3, isima=(0.9, 0.95, 1.0), isima_guc=6.0)
s.oda(W, D, H, M_DUVAR, M_ZEMIN, M_DUVAR)
# tarayıcı: kutu gövde + delik (halka); halka ekseni y
C = Vector((W / 2, 4.3, 1.15))
dis = 1.15; ic = 0.36
V, F = [], []
N = 64
for k, (rr, yy) in enumerate(((ic, -0.95), (ic, 0.95))):
    for j in range(N): a = 2 * math.pi * j / N; V.append((C.x + rr * math.cos(a), C.y + yy, C.z + rr * math.sin(a)))
for j in range(N): F.append([j, (j + 1) % N, N + (j + 1) % N, N + j])
s.mesh('Delik', V, F, M_HALKA)
# gövde: yuvarlatılmış kare ön/arka yüzler (delikli)
for yy, yon in ((-0.95, -1), (0.95, 1)):
    V, F = [], []
    for j in range(N):
        a = 2 * math.pi * j / N; ca, sa = math.cos(a), math.sin(a)
        m = max(abs(ca), abs(sa)); kx, kz = ca / m * dis, sa / m * dis * 1.02
        kx = 0.82 * kx + 0.18 * dis * ca; kz = 0.82 * kz + 0.18 * dis * sa
        V += [(C.x + ic * ca, C.y + yy, C.z + ic * sa), (C.x + kx, C.y + yy, C.z + kz)]
    for j in range(N):
        a, b = 2 * j, 2 * ((j + 1) % N); F.append([a, b, b + 1, a + 1] if yon < 0 else [a, a + 1, b + 1, b])
    s.mesh('GovdeYuz', V, F, M_GOVDE)
s.kutu('GovdeKabuk', C.x - dis, C.y - 0.95, C.z - dis * 1.02, C.x + dis, C.y + 0.95, C.z + dis * 1.02, M_GOVDE, egim=0.25)
s.torna('Serit', [(ic + 0.02, 0), (ic + 0.3, 0)], N, (C.x, C.y - 0.955, C.z), M_MAVI, kapak=False, matris=Matrix.Rotation(math.radians(90), 4, 'X'))
# hasta masası
s.kutu('MasaAyak', C.x - 0.3, C.y - 3.2, 0, C.x + 0.3, C.y - 1.2, 0.72, M_GOVDE, egim=0.05)
s.kutu('Masa', C.x - 0.32, C.y - 3.4, 0.72, C.x + 0.32, C.y + 0.6, 0.82, duz('Minder', (0.55, 0.6, 0.66), 0.6), egim=0.03)
# tavan panelleri
for (x, y) in ((W / 2 - 1.2, 2.0), (W / 2 + 1.2, 2.0), (W / 2 - 1.2, 5.0), (W / 2 + 1.2, 5.0)):
    s.kutu('Panel', x - 0.55, y - 0.55, H - 0.02, x + 0.55, y + 0.55, H, M_PANEL)
s.dunya((0.0, 0.0, 0.0), 1.0)
for i, (x, y) in enumerate(((W / 2 - 1.2, 2.0), (W / 2 + 1.2, 2.0), (W / 2 - 1.2, 5.0), (W / 2 + 1.2, 5.0))):
    s.isik(f'Panel{i}', 'AREA', (x, y, H - 0.05), 90.0, (0.92, 0.96, 1.0), boyut=(1.1, 1.1), yon=(0, 0, -1))
s.birlestir()
s.pisir('isik', set(s.isiklar), boyut=1024, ornek=256, lmax=8.0)
s.nokta('halka', C)
s.disa(halka=dict(merkez=v3(C), ic=ic, boy=1.9))
