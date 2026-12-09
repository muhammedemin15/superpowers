"""Karlı çam ormanında yamaç (temsili): sabah, yumuşak gün ışığı. Bölüm 6a.
Arazi + çamlar bake edilir (güneş + gök); iki kayak izi Three.js'te meta'daki eğrilerden çizilir.
Çalıştır: blender -b --factory-startup -P scripts/set_orman.py -- [--hizli]
"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(__file__))
from set_ortak import *  # noqa

s = Set('orman')
r = random.Random(1926)
X0, X1, Y0, Y1, ADIM = -90.0, 90.0, -30.0, 230.0, 2.0
# iki iz: yan yana iner, kesişir, ayrılır, yeniden birleşir (x = f(y))
def iz(y, k):
    t = y / 200.0
    a = 7.0 * math.sin(t * 5.2 + 0.4) + 2.5 * math.sin(t * 13.0)
    b = 7.0 * math.sin(t * 5.2 + 0.4 + 2.2) + 2.5 * math.sin(t * 11.0 + 1.0) + 3.0
    return a if k == 0 else b
def h(x, y):
    z = -0.26 * y + 3.0 * fbm(x / 40.0, y / 40.0, 3, 3) + 1.2 * fbm(x / 12.0, y / 12.0, 2, 9)
    z += 0.0008 * x * x                                          # vadi: kenarlar hafif yükselir
    return z
xs = np.arange(X0, X1 + ADIM, ADIM); ys = np.arange(Y0, Y1 + ADIM, ADIM)
X, Y = np.meshgrid(xs, ys)
Z = np.vectorize(h)(X, Y)
M_KAR = pbr('Kar', 'snow_02', 0.25, renk=(0.95, 0.97, 1.0))
ar = izgara_mesh('Arazi', X, Y, Z); ar.data.materials.append(M_KAR)
for p in ar.data.polygons: p.use_smooth = True
s.statik.append(ar)
# kutu UV (dünya ölçekli)
import bmesh as _bm
bm = _bm.new(); bm.from_mesh(ar.data); Set.kutu_uv(bm, 0.25); bm.to_mesh(ar.data); bm.free()
ar.data.uv_layers[0].name = 'UVMap'
# çamlar
M_IGNE = duz('Igne', (0.03, 0.09, 0.05), 0.85)
M_KARKAP = duz('KarKapak', (0.9, 0.93, 0.98), 0.7)
M_GOVDE = duz('Govde', (0.18, 0.12, 0.08), 0.9)
cam_sayi = 0
while cam_sayi < (60 if HIZLI else 230):
    x = r.uniform(X0 + 4, X1 - 4); y = r.uniform(Y0 + 4, Y1 - 4)
    if min(abs(x - iz(y, 0)), abs(x - iz(y, 1))) < 9 + r.uniform(0, 6): continue
    z = h(x, y); boy = r.uniform(9, 17); P = Vector((x, y, z - 0.3))
    s.silindir('CamGovde', P, P + Vector((0, 0, boy * 0.35)), 0.22 * boy / 12, M_GOVDE, seg=6)
    for k in range(5):
        zz = boy * (0.22 + k * 0.16); R = boy * 0.3 * (1 - k * 0.17)
        s.torna('CamDal', [(R, 0), (R * 0.15, boy * 0.24)], 9, P + Vector((0, 0, zz)), M_IGNE, kapak=True)
        s.torna('CamKar', [(R * 0.85, boy * 0.03), (R * 0.12, boy * 0.24)], 9, P + Vector((0, 0, zz + 0.12)), M_KARKAP, kapak=False)
    cam_sayi += 1
s.dunya(hdri='snow_field_2_puresky', guc=1.0)
s.isik('Gunes', 'SUN', (0, 0, 50), 2.6, (1.0, 0.93, 0.85), yaricap=0.04, yon=(0.45, 0.62, -0.35))
s.birlestir(aci=72, marj=0.002)
s.pisir('sabah', {'Gunes'}, boyut=2048, ornek=160, lmax=8.0)
izler = [[v3((iz(y, k), y, h(iz(y, k), y) + 0.03)) for y in np.arange(Y0 + 6, Y1 - 6, 1.0)] for k in (0, 1)]
s.disa(izler=izler, arazi=dict(x0=X0, x1=X1, y0=Y0, y1=Y1))
