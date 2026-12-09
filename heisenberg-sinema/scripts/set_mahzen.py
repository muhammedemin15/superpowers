"""Kaya mahzeninde deneysel reaktör (temsili, 1945): oyulmuş kaya oda, beton kuyu, alüminyum kazan, kaldırılmış kapak,
iş lambaları. Zincirlere asılı küpler canlıdır (Three.js, örneklenmiş). Bölüm 8b–8c.
Çalıştır: blender -b --factory-startup -P scripts/set_mahzen.py -- [--hizli]
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from set_ortak import *  # noqa

s = Set('mahzen')
M_KAYA = pbr('Kaya', 'rock_wall_08', 0.35, renk=(0.75, 0.7, 0.64))
M_BETON = pbr('Beton', 'brushed_concrete', 0.6, renk=(0.7, 0.68, 0.64))
M_ALU = duz('Aluminyum', (0.75, 0.76, 0.78), 0.35, metal=1.0)
M_DEMIR = pbr('Demir', 'metal_plate', 0.8, renk=(0.5, 0.48, 0.45))
M_LAMBA = duz('LambaCam', (1.0, 0.9, 0.7), 0.2, isima=(1.0, 0.85, 0.6), isima_guc=8.0)
# kaya oda: içe dönük, gürültüyle bozulmuş kemerli tünel/oda (silindir kesiti + zemin)
R, LEN, NS, NA = 6.0, 16.0, 40, 48
V, F = [], []
for i in range(NS + 1):
    y = -LEN / 2 + LEN * i / NS
    for j in range(NA + 1):
        a = math.pi * j / NA                       # 0..π: yarım kemer
        rr = R * (1 + 0.07 * fbm(y / 2.0, a * 3, 3, 4) + 0.03 * fbm(y * 1.3, a * 9, 2, 8))
        V.append((rr * math.cos(a) * 1.15, y, rr * math.sin(a) * 0.95))
for i in range(NS):
    for j in range(NA):
        k = i * (NA + 1) + j; F.append([k, k + 1, k + NA + 2, k + NA + 1])
s.mesh('KayaKemer', V, F, M_KAYA, uv_olcek=0.35)
s.kutu('ArkaKaya', -7.5, LEN / 2, 0, 7.5, LEN / 2 + 0.5, 6.5, M_KAYA, 0.35)
s.kutu('Zemin', -7.5, -LEN / 2, -0.1, 7.5, LEN / 2, 0.0, M_BETON, 0.5)
# beton kuyu (çukur), kazan, kalkık kapak, vinç kirişi
C = Vector((0, 1.0, 0))
s.torna('KuyuDuvar', [(2.0, -0.0), (2.0, 0.9), (1.65, 0.9), (1.65, 0.0)], 48, C, M_BETON, uv_olcek=0.6)
s.torna('Kazan', [(1.25, 0.0), (1.25, 0.75), (1.32, 0.8), (1.32, 0.86), (0.0, 0.86)], 48, C + Vector((0, 0, 0.0)), M_ALU, kapak=False)
KAP = C + Vector((0, 0, 3.2))
s.torna('Kapak', [(1.32, 0), (1.32, 0.08), (1.1, 0.2), (0.6, 0.32), (0.0, 0.34)], 48, KAP, M_ALU)
s.kutu('Kiris', -4.5, C.y - 0.15, 5.3, 4.5, C.y + 0.15, 5.6, M_DEMIR)
for dx in (-0.6, 0.6): s.silindir('KapakZincir', KAP + Vector((dx, 0, 0.3)), (dx, C.y, 5.3), 0.025, M_DEMIR, seg=6)
for (x, y) in ((-4.4, -2.0), (4.4, -2.0)):
    s.kutu('Iskele', x - 0.12, C.y - 0.12, 0, x + 0.12, C.y + 0.12, 5.3, M_DEMIR)
# iş lambaları (kemer kenarlarında)
LAMBALAR = [Vector((-5.2, -4.0, 3.2)), Vector((5.2, -1.0, 3.4)), Vector((-5.0, 4.5, 3.0)), Vector((0.0, -6.5, 5.0))]
for i, L in enumerate(LAMBALAR):
    s.torna('IsLambasi', [(0.0, 0.0), (0.12, 0.0), (0.16, 0.12), (0.0, 0.2)], 12, L, M_LAMBA)
s.dunya((0, 0, 0), 1.0)
for i, L in enumerate(LAMBALAR):
    s.isik(f'Is{i}', 'POINT', L, 220.0, (1.0, 0.82, 0.55), yaricap=0.1)
s.birlestir(aci=70)
s.pisir('isik', set(s.isiklar), boyut=2048, ornek=192, lmax=6.0)
s.nokta('kazan', C + Vector((0, 0, 0.86))); s.nokta('kapak', KAP)
s.disa(kazan=dict(merkez=v3(C), r=1.25, ust=0.86), kapak=v3(KAP))
