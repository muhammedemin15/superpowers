"""Sonbahar akşamı gaz lambalı park yolu (temsili, Kopenhag 1941): ıslak yapraklı patika, çıplaklaşan ağaçlar, banklar.
Bölüm 9a (iki silüet yürür; canlı) ve 9c (yapraklarda ayak izleri sise doğru; canlı). Çalıştır: blender -b ... set_park.py
"""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(__file__))
from set_ortak import *  # noqa

s = Set('park')
r = random.Random(1941)
LEN = 70.0
M_YAPRAK = pbr('YaprakZemin', 'forest_leaves_02', 0.35, renk=(0.8, 0.62, 0.45))
M_YOL = pbr('Patika', 'forest_leaves_02', 0.5, renk=(0.42, 0.36, 0.3), puruz=0.45)
M_KABUK = duz('Kabuk', (0.08, 0.065, 0.055), 0.9)
M_DEMIR = duz('Demir', (0.03, 0.03, 0.03), 0.45, metal=0.8)
M_FENER = duz('FenerCam', (1.0, 0.8, 0.5), 0.2, isima=(1.0, 0.72, 0.4), isima_guc=6.0)
M_BANK = pbr('Bank', 'wood_table_worn', 1.0, renk=(0.5, 0.4, 0.3))
# zemin: hafif dalgalı; patika x≈0 boyunca hafifçe kıvrılır
def yolx(y): return 1.6 * math.sin(y / 14.0)
xs = np.arange(-30, 30.5, 1.0); ys = np.arange(-6, LEN + 0.5, 1.0); X, Y = np.meshgrid(xs, ys)
Z = np.vectorize(lambda x, y: 0.25 * fbm(x / 8, y / 8, 3, 2) + 0.004 * (x - yolx(y)) ** 2)(X, Y)
ar = izgara_mesh('Zemin', X, Y, Z); ar.data.materials.append(M_YAPRAK)
import bmesh as _bm
bm = _bm.new(); bm.from_mesh(ar.data); Set.kutu_uv(bm, 0.35); bm.to_mesh(ar.data); bm.free(); ar.data.uv_layers[0].name = 'UVMap'
for p in ar.data.polygons: p.use_smooth = True
s.statik.append(ar)
V, F = [], []
for i, y in enumerate(np.arange(-6, LEN + 0.5, 0.5)):
    x = yolx(y); z = 0.25 * fbm(x / 8, y / 8, 3, 2) + 0.02
    V += [(x - 1.6, y, z), (x + 1.6, y, z)]
    if i: k = 2 * i; F.append([k - 2, k - 1, k + 1, k])
s.mesh('Patika', V, F, M_YOL, uv_olcek=0.5)
# ağaçlar: gövde + dallar (silindirler); yapraklar Three.js'te seyrek kartlar
AGACLAR = []
for i in range(34 if not HIZLI else 10):
    y = r.uniform(-4, LEN); sx = r.choice((-1, 1)); x = yolx(y) + sx * r.uniform(3.2, 14)
    z = 0.25 * fbm(x / 8, y / 8, 3, 2); P = Vector((x, y, z - 0.2)); boy = r.uniform(7, 12)
    s.torna('Govde', [(0.32, 0), (0.24, boy * 0.45), (0.12, boy * 0.85), (0.04, boy)], 10, P, M_KABUK)
    for k in range(6):
        a = r.uniform(0, 6.28); zz = boy * r.uniform(0.4, 0.8); uz = boy * r.uniform(0.25, 0.45)
        u = P + Vector((0, 0, zz)); v = u + Vector((math.cos(a) * uz, math.sin(a) * uz, uz * r.uniform(0.4, 0.9)))
        s.silindir('Dal', u, v, 0.07, M_KABUK, seg=6)
        w = v + Vector((math.cos(a + 0.7) * uz * 0.4, math.sin(a + 0.7) * uz * 0.4, uz * 0.35))
        s.silindir('Dal', v, w, 0.035, M_KABUK, seg=5)
    AGACLAR.append(v3(P + Vector((0, 0, boy * 0.75))) + [boy * 0.35])
# gaz lambaları ve banklar
LAMBALAR = []
for i, y in enumerate((4, 16, 28, 40, 52, 64)):
    sx = 1 if i % 2 else -1; x = yolx(y) + sx * 2.1; P = Vector((x, y, 0.25 * fbm(x / 8, y / 8, 3, 2)))
    s.silindir('LambaDirek', P, P + Vector((0, 0, 3.3)), 0.05, M_DEMIR, seg=10)
    F_ = P + Vector((0, 0, 3.5))
    s.torna('FenerCati', [(0.22, 0.25), (0.12, 0.4), (0.0, 0.45)], 4, F_, M_DEMIR)
    s.torna('FenerCam', [(0.12, -0.15), (0.2, 0.25)], 4, F_, M_FENER, kapak=False)
    LAMBALAR.append(F_ + Vector((0, 0, 0.05)))
    if i % 2 == 0:
        B_ = P + Vector((-sx * 0.0, 2.5, 0)); yon = -sx
        s.kutu('BankOtur', B_.x - 0.25, B_.y - 0.8, B_.z + 0.42, B_.x + 0.25, B_.y + 0.8, B_.z + 0.47, M_BANK)
        s.kutu('BankSirt', B_.x + yon * -0.25 - 0.03, B_.y - 0.8, B_.z + 0.47, B_.x + yon * -0.25 + 0.03, B_.y + 0.8, B_.z + 0.9, M_BANK)
        for dy in (-0.7, 0.7): s.kutu('BankAyak', B_.x - 0.25, B_.y + dy - 0.03, B_.z, B_.x + 0.25, B_.y + dy + 0.03, B_.z + 0.42, M_DEMIR)
s.dunya(hdri='qwantani_night_puresky', guc=0.35)
for i, L in enumerate(LAMBALAR): s.isik(f'Lamba{i}', 'POINT', L, 160.0, (1.0, 0.68, 0.36), yaricap=0.12)
s.birlestir(aci=70)
s.pisir('aksam', set(s.isiklar), boyut=2048, ornek=160, lmax=6.0)
s.disa(yol=[v3((yolx(y), y, 0.25 * fbm(yolx(y) / 8, y / 8, 3, 2) + 0.02)) for y in np.arange(-6, LEN + 0.5, 1.0)], agaclar=AGACLAR, lambalar=[v3(l) for l in LAMBALAR])
