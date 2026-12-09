"""Karanlık bilardo salonu (temsili): yeşil çuhalı masa, üstte tek sarkıt lamba (keskin koni).
Bölüm 4a (zifiri karanlık + el feneri: lightmap neredeyse kapalı, Three.js spot ışığı) ve 4b (lamba yanık).
Toplar canlıdır (Three.js). Çalıştır: blender -b --factory-startup -P scripts/set_bilardo.py -- [--hizli]
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from set_ortak import *  # noqa

s = Set('bilardo')
W, D, H = 9.0, 7.0, 3.3
M_DUVAR = pbr('Duvar', 'decrepit_wallpaper', 1.3, renk=(0.32, 0.3, 0.26))
M_ZEMIN = pbr('Zemin', 'old_wood_floor', 0.6, renk=(0.55, 0.45, 0.38))
M_AHSAP = pbr('Ahsap', 'black_walnut_veneer_01', 1.0, renk=(0.9, 0.75, 0.6))
M_CUHA = pbr('Cuha', 'velour_velvet', 3.0, renk=(0.09, 0.42, 0.2), normal=0.4)
M_LAMBRI = pbr('Lambri', 'dark_wood', 1.0, renk=(0.5, 0.4, 0.33))
M_SIYAH = duz('Cep', (0.01, 0.01, 0.01), 0.8)
M_PIRINC = duz('Pirinc', (0.7, 0.5, 0.25), 0.35, metal=1.0)
M_ABAJUR = duz('Abajur', (0.05, 0.12, 0.07), 0.35)

s.oda(W, D, H, M_DUVAR, M_ZEMIN)
for (a) in ((0, 0, 0, W, 0.03, 1.1), (0, D - 0.03, 0, W, D, 1.1), (0, 0, 0, 0.03, D, 1.1), (W - 0.03, 0, 0, W, D, 1.1)):
    s.kutu('Lambri', *a, M_LAMBRI)
# masa: oyun alanı 2.54 x 1.27, yükseklik 0.8
C = Vector((W / 2, D / 2, 0)); LX, LY, Z = 1.27, 0.635, 0.8
s.kutu('Cuha', C.x - LX, C.y - LY, Z - 0.04, C.x + LX, C.y + LY, Z, M_CUHA, 1.0)
for (x0, y0, x1, y1) in ((-LX - 0.05, -LY - 0.05, LX + 0.05, -LY), (-LX - 0.05, LY, LX + 0.05, LY + 0.05),
                         (-LX - 0.05, -LY, -LX, LY), (LX, -LY, LX + 0.05, LY)):            # bantlar (çuha)
    s.kutu('Bant', C.x + x0, C.y + y0, Z, C.x + x1, C.y + y1, Z + 0.04, M_CUHA)
for (x0, y0, x1, y1) in ((-LX - 0.2, -LY - 0.2, LX + 0.2, -LY - 0.05), (-LX - 0.2, LY + 0.05, LX + 0.2, LY + 0.2),
                         (-LX - 0.2, -LY - 0.05, -LX - 0.05, LY + 0.05), (LX + 0.05, -LY - 0.05, LX + 0.2, LY + 0.05)):  # ahşap çerçeve
    s.kutu('Cerceve', C.x + x0, C.y + y0, Z - 0.14, C.x + x1, C.y + y1, Z + 0.045, M_AHSAP, egim=0.012)
for (x, y) in ((-LX, -LY), (0, -LY - 0.02), (LX, -LY), (-LX, LY), (0, LY + 0.02), (LX, LY)):
    s.torna('Cep', [(0.06, 0), (0.06, 0.045)], 20, (C.x + x, C.y + y, Z + 0.001), M_SIYAH)
s.kutu('Govde', C.x - LX - 0.1, C.y - LY - 0.1, 0.25, C.x + LX + 0.1, C.y + LY + 0.1, Z - 0.14, M_AHSAP)
for (x, y) in ((-LX + 0.05, -LY + 0.05), (LX - 0.05, -LY + 0.05), (-LX + 0.05, LY - 0.05), (LX - 0.05, LY - 0.05), (0, -LY + 0.05), (0, LY - 0.05)):
    s.torna('Ayak', [(0.11, 0), (0.08, 0.06), (0.07, 0.15), (0.1, 0.25)], 16, (C.x + x, C.y + y, 0), M_AHSAP)
# sarkıt lamba: üç yeşil abajur, pirinç çubuk
LZ = Z + 1.05
s.kutu('LambaKiris', C.x - 1.1, C.y - 0.03, LZ + 0.18, C.x + 1.1, C.y + 0.03, LZ + 0.22, M_PIRINC)
for zinc in (-0.9, 0.9): s.silindir('Zincir', (C.x + zinc, C.y, LZ + 0.22), (C.x + zinc, C.y, H), 0.006, M_PIRINC)
AMP = []
for dx in (-0.8, 0.0, 0.8):
    A = Vector((C.x + dx, C.y, LZ))
    s.torna('Abajur', [(0.04, 0.2), (0.17, 0.05), (0.2, 0.0), (0.195, -0.005)], 32, A, M_ABAJUR, kapak=False)
    s.silindir('LambaSap', A + Vector((0, 0, 0.2)), A + Vector((0, 0, 0.18)), 0.01, M_PIRINC)
    AMP.append(A + Vector((0, 0, 0.08)))
# duvarda isteka rafı ve skor tahtası
s.kutu('IstekaRaf', W - 0.08, 2.6, 0.9, W, 4.4, 1.0, M_AHSAP)
for i in range(7):
    y = 2.75 + i * 0.25; s.silindir('Isteka', (W - 0.05, y, 0.92), (W - 0.06, y, 2.35), 0.012, M_AHSAP, seg=8)
s.kutu('Skor', 0.0, 2.8, 1.5, 0.05, 4.2, 2.0, M_AHSAP)
s.dunya((0.0, 0.0, 0.0), 1.0)
for i, A in enumerate(AMP):
    s.isik(f'Ampul{i}', 'SPOT', A, 85.0, (1.0, 0.86, 0.62), yaricap=0.05, yon=(0, 0, -1), aci=math.radians(118))
s.birlestir()
s.pisir('lamba', {f'Ampul{i}' for i in range(3)}, boyut=2048, ornek=256, lmax=8.0)
s.nokta('masa', (C.x, C.y, Z)); s.nokta('lamba', (C.x, C.y, LZ))
s.disa(oda=[W, D, H], masa=dict(merkez=v3(C), lx=LX, ly=LY, z=Z), ampuller=[v3(a) for a in AMP])
