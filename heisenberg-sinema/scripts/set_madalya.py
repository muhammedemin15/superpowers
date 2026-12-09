"""Mum ışığında kadife kutu (temsili): koyu masa örtüsü, açık kutu, arkada mumlar. Bölüm 7a.
Madalya canlıdır (Three.js; jenerik kabartma, hiçbir gerçek madalyanın kopyası değil). Mum alevleri canlı.
Çalıştır: blender -b --factory-startup -P scripts/set_madalya.py -- [--hizli]
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from set_ortak import *  # noqa

s = Set('madalya')
M_ORTU = pbr('Ortu', 'velour_velvet', 2.5, renk=(0.12, 0.05, 0.05))
M_KUTU = pbr('KutuDis', 'brown_leather', 6.0, renk=(0.25, 0.06, 0.05))
M_ICKADIFE = pbr('KutuIc', 'velour_velvet', 8.0, renk=(0.12, 0.08, 0.2))
M_MUM = duz('Mum', (0.92, 0.88, 0.76), 0.5)
M_SAMDAN = duz('Samdan', (0.75, 0.55, 0.28), 0.3, metal=1.0)
s.kutu('Masa', -1.2, -0.8, -0.05, 1.2, 0.8, 0.0, M_ORTU, 1.0)
s.kutu('ArkaPerde', -3, 1.4, -1, 3, 1.45, 2.5, pbr('Perde', 'velour_velvet', 1.0, renk=(0.06, 0.03, 0.03)))
# kutu: taban (iç oyuk) + menteşeli kapak ~100° açık
s.kutu('KutuTaban', -0.075, -0.075, 0, 0.075, 0.075, 0.03, M_KUTU, egim=0.006)
s.kutu('KutuIc', -0.065, -0.065, 0.024, 0.065, 0.065, 0.031, M_ICKADIFE)
kap = Matrix.Translation((0, 0.075, 0.03)) @ Matrix.Rotation(math.radians(-100), 4, 'X')
s.kutu('KutuKapak', -0.075, -0.15, 0, 0.075, 0.0, 0.022, M_KUTU, matris=kap @ Matrix.Translation((0, 0, 0)), egim=0.006)
s.kutu('KapakIc', -0.066, -0.142, -0.002, 0.066, -0.008, 0.0, pbr('KapakSaten', 'velour_velvet', 8.0, renk=(0.85, 0.82, 0.74)), matris=kap)
MAD = Vector((0, -0.002, 0.034))
MUMLAR = []
for (x, y, hh) in ((-0.45, 0.55, 0.28), (-0.25, 0.75, 0.36), (0.3, 0.6, 0.22), (0.55, 0.9, 0.4), (0.0, 1.05, 0.3), (-0.7, 1.0, 0.25)):
    P = Vector((x, y, 0))
    s.torna('Samdan', [(0.05, 0), (0.045, 0.01), (0.015, 0.03), (0.012, 0.09), (0.03, 0.1), (0.022, 0.11)], 20, P, M_SAMDAN)
    s.torna('Mum', [(0.018, 0.11), (0.018, 0.11 + hh), (0.0, 0.11 + hh)], 16, P, M_MUM)
    MUMLAR.append(P + Vector((0, 0, 0.11 + hh + 0.02)))
s.dunya((0, 0, 0), 1.0)
for i, m in enumerate(MUMLAR): s.isik(f'Mum{i}', 'POINT', m, 2.2, (1.0, 0.6, 0.28), yaricap=0.01)
s.birlestir()
s.pisir('mum', {f'Mum{i}' for i in range(len(MUMLAR))}, boyut=1024, ornek=256, lmax=6.0)
s.nokta('madalya', MAD)
s.disa(mumlar=[v3(m) for m in MUMLAR])
