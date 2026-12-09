"""Helgoland pansiyon odası, gece (1925 temsili): masa, gaz lambası, açık defter, cam prizma, pencere, perdeler.
Dokular CC0 (UVMap, tekrar eden); ışık (lamba + pencereden ay ışığı) Cycles ile tek bir lightmap atlasına
(ikinci UV: 'Lightmap') bake edilir. Lightmap 8 bit'e 'gama' ile kodlanır: deger = (L / LMAX)^(1/2.2).

Çalıştır:  blender -b --factory-startup -P scripts/helgoland_oda.py -- [--hizli]
Çıktı:     ara/helgoland/oda.glb, oda_lightmap.png, oda_meta.json
Koordinat: Blender (x doğu, y kuzey, z yukarı), metre.
"""
import json, math, os, sys, time
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix

sys.path.insert(0, os.path.dirname(__file__))
from bpy_ortak import *  # noqa

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HIZLI = '--hizli' in ARGS
CIK = os.path.join(ARA, 'helgoland'); os.makedirs(CIK, exist_ok=True)
T0 = time.time()
def log(*a): print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)

sc = sahne_sifirla()
RW, RD, RH = 3.6, 4.2, 2.7                       # oda: x genişlik, y derinlik, z yükseklik
PEN = dict(x0=2.05, x1=3.05, z0=0.92, z1=2.22)   # kuzey duvarı (y=RD) penceresi
STATIK = []

# ---------- yardımcılar ----------
def kutu(ad, x0, y0, z0, x1, y1, z1, malz, uv_olcek=1.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0)))
    kutu_uv(bm, uv_olcek)
    me = bpy.data.meshes.new(ad); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(ad, me); sc.collection.objects.link(ob); ob.data.materials.append(malz)
    STATIK.append(ob); return ob


def kutu_uv(bm, olcek=1.0):
    """Dünya ölçekli kutu UV (metre başına 'olcek' tekrar)."""
    uv = bm.loops.layers.uv.verify(); bm.normal_update()
    for f in bm.faces:
        n = f.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loops:
            c = l.vert.co
            u, v = [(c.y, c.z), (c.x, c.z), (c.x, c.y)][ax]
            l[uv].uv = (u * olcek, v * olcek)


def torna(ad, profil, seg, merkez, malz, statik=True, kapak=True):
    """(r, z) profilini z ekseni etrafında döndürür."""
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap')
    halkalar = []
    for (r, z) in profil:
        halkalar.append([bm.verts.new((merkez[0] + r * math.cos(2 * math.pi * j / seg), merkez[1] + r * math.sin(2 * math.pi * j / seg), merkez[2] + z)) for j in range(seg)])
    for i in range(len(profil) - 1):
        for j in range(seg):
            f = bm.faces.new((halkalar[i][j], halkalar[i][(j + 1) % seg], halkalar[i + 1][(j + 1) % seg], halkalar[i + 1][j]))
            for l, (a, b) in zip(f.loops, ((j / seg, i / len(profil)), ((j + 1) / seg, i / len(profil)), ((j + 1) / seg, (i + 1) / len(profil)), (j / seg, (i + 1) / len(profil)))):
                l[uv].uv = (a, b)
    if kapak and profil[0][0] > 0:
        bm.faces.new(list(reversed(halkalar[0])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(ad); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(ad, me); sc.collection.objects.link(ob); ob.data.materials.append(malz)
    for p in me.polygons: p.use_smooth = True
    if statik: STATIK.append(ob)
    return ob


def duzlem(ad, merkez, gen, yuk, malz, normal='x-', statik=True, bol=1):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=bol + 1, y_subdivisions=bol + 1, size=1.0)
    ob = bpy.context.active_object; ob.name = ad
    ob.scale = (gen, yuk, 1)
    rot = {'x-': (math.pi / 2, 0, -math.pi / 2), 'x+': (math.pi / 2, 0, math.pi / 2), 'y-': (math.pi / 2, 0, 0),
           'y+': (math.pi / 2, 0, math.pi), 'z+': (0, 0, 0)}[normal]
    ob.rotation_euler = rot; ob.location = merkez
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    ob.data.materials.append(malz)
    if statik: STATIK.append(ob)
    return ob

# ---------- malzemeler ----------
M_SIVA = pbr_malzeme('Siva', 'white_plaster_rough_01', 0.6, renk_carp=(1.08, 0.98, 0.84))
M_SIVA_ALT = pbr_malzeme('SivaAlt', 'white_plaster_rough_01', 0.6, renk_carp=(0.42, 0.47, 0.44))     # boyalı alt bant
M_ZEMIN = pbr_malzeme('Zemin', 'old_wood_floor', 0.5)
M_MASA = pbr_malzeme('Masa', 'wood_table_worn', 0.9)
M_KOYU = pbr_malzeme('KoyuAhsap', 'dark_wood', 1.2, renk_carp=(0.55, 0.45, 0.4))
M_PIRINC = duz_malzeme('Pirinc', (0.78, 0.55, 0.26), 0.3, metal=1.0)
M_CAM = duz_malzeme('Cam', (0.95, 0.97, 1.0), 0.02, alfa=0.18)
M_PRIZMA = duz_malzeme('Prizma', (0.9, 0.95, 1.0), 0.0, alfa=0.25)
M_PERDE = duz_malzeme('Perde', (0.78, 0.70, 0.56), 0.9)
M_YATAK = duz_malzeme('Yatak', (0.70, 0.68, 0.62), 0.95)
M_KITAP = [duz_malzeme('Kitap%d' % i, c, 0.7) for i, c in enumerate([(0.32, 0.08, 0.06), (0.10, 0.16, 0.12), (0.30, 0.22, 0.12), (0.12, 0.12, 0.2)])]
M_FINCAN = duz_malzeme('Fincan', (0.92, 0.9, 0.85), 0.25)
M_SIYAH = duz_malzeme('Murekkep', (0.02, 0.02, 0.025), 0.2)

def sayfa_malz(ad, yol):
    m = bpy.data.materials.new(ad); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = resim(yol); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.85
    return m
M_SAYFA = sayfa_malz('Sayfa', os.path.join(DOKU, 'defter_sayfa.png'))
M_SAYFA_SAG = sayfa_malz('SayfaSag', os.path.join(DOKU, 'defter_sayfa.png'))

# ---------- oda kabuğu ----------
kutu('Zemin', 0, 0, -0.05, RW, RD, 0, M_ZEMIN, 0.5)
kutu('Tavan', 0, 0, RH, RW, RD, RH + 0.05, M_SIVA)
kutu('DuvarBati', -0.1, 0, 0, 0, RD, RH, M_SIVA)
kutu('DuvarDogu', RW, 0, 0, RW + 0.1, RD, RH, M_SIVA)
kutu('DuvarGuney', 0, -0.1, 0, RW, 0, RH, M_SIVA)
# kuzey duvarı pencere boşluklu (4 parça), derin pervaz
kutu('KuzeyA', 0, RD, 0, PEN['x0'], RD + 0.35, RH, M_SIVA)
kutu('KuzeyB', PEN['x1'], RD, 0, RW, RD + 0.35, RH, M_SIVA)
kutu('KuzeyC', PEN['x0'], RD, 0, PEN['x1'], RD + 0.35, PEN['z0'], M_SIVA)
kutu('KuzeyD', PEN['x0'], RD, PEN['z1'], PEN['x1'], RD + 0.35, RH, M_SIVA)
# alt bant (lambri) ve süpürgelik
for ad, a in (('LambriD', (RW - 0.01, 0, 0, RW, RD, 0.95)), ('LambriB', (0, 0, 0, 0.01, RD, 0.95)), ('LambriG', (0, 0, 0, RW, 0.01, 0.95))):
    kutu(ad, *a, M_SIVA_ALT)
kutu('Supurgelik', RW - 0.02, 0, 0, RW, RD, 0.12, M_KOYU)
kutu('Silme', RW - 0.025, 0, 0.94, RW, RD, 0.97, M_KOYU)
# pencere: kasa, kayıtlar, denizlik, cam
k = 0.05
kutu('PenKasaSol', PEN['x0'], RD + 0.12, PEN['z0'], PEN['x0'] + k, RD + 0.2, PEN['z1'], M_KOYU)
kutu('PenKasaSag', PEN['x1'] - k, RD + 0.12, PEN['z0'], PEN['x1'], RD + 0.2, PEN['z1'], M_KOYU)
kutu('PenKasaUst', PEN['x0'], RD + 0.12, PEN['z1'] - k, PEN['x1'], RD + 0.2, PEN['z1'], M_KOYU)
kutu('PenKasaAlt', PEN['x0'], RD + 0.12, PEN['z0'], PEN['x1'], RD + 0.2, PEN['z0'] + k, M_KOYU)
xm = (PEN['x0'] + PEN['x1']) / 2
kutu('PenOrtaD', xm - 0.025, RD + 0.13, PEN['z0'], xm + 0.025, RD + 0.19, PEN['z1'], M_KOYU)
for i, zz in enumerate((PEN['z0'] + 0.45, PEN['z0'] + 0.9)):
    kutu('PenOrtaY%d' % i, PEN['x0'], RD + 0.13, zz - 0.02, PEN['x1'], RD + 0.19, zz + 0.02, M_KOYU)
kutu('Denizlik', PEN['x0'] - 0.06, RD - 0.06, PEN['z0'] - 0.04, PEN['x1'] + 0.06, RD + 0.12, PEN['z0'], M_KOYU)
cam = duzlem('PencereCam', (xm, RD + 0.16, (PEN['z0'] + PEN['z1']) / 2), PEN['x1'] - PEN['x0'], PEN['z1'] - PEN['z0'], M_CAM, 'y-', statik=False)

# perdeler (dalgalı)
def perde(ad, x0, x1):
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap')
    nx, nz = 28, 12; V = []
    for i in range(nx + 1):
        satir = []
        for j in range(nz + 1):
            x = x0 + (x1 - x0) * i / nx; z = 0.85 + (RH - 0.15 - 0.85) * j / nz
            y = RD - 0.05 - 0.035 * (1 + math.sin(i / nx * 2 * math.pi * 3.5)) - 0.02 * (1 - j / nz)
            satir.append(bm.verts.new((x, y, z)))
        V.append(satir)
    for i in range(nx):
        for j in range(nz):
            f = bm.faces.new((V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1]))
            for l, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))): l[uv].uv = (a / nx, b / nz)
    me = bpy.data.meshes.new(ad); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(ad, me); sc.collection.objects.link(ob); ob.data.materials.append(M_PERDE)
    for p in me.polygons: p.use_smooth = True
    sol = ob.modifiers.new('k', 'SOLIDIFY'); sol.thickness = 0.008
    aktif(ob); bpy.ops.object.modifier_apply(modifier='k')
    STATIK.append(ob)
perde('PerdeSol', PEN['x0'] - 0.45, PEN['x0'] + 0.08)
perde('PerdeSag', PEN['x1'] - 0.08, PEN['x1'] + 0.35)
kutu('PerdeCubuk', PEN['x0'] - 0.55, RD - 0.09, RH - 0.17, PEN['x1'] + 0.45, RD - 0.07, RH - 0.15, M_PIRINC)

# ---------- mobilya ----------
MZ = 0.76                                         # masa yüksekliği
MX0, MX1, MY0, MY1 = 2.78, 3.56, 2.35, 3.85
kutu('MasaUst', MX0, MY0, MZ - 0.035, MX1, MY1, MZ, M_MASA, 0.9)
for (x, y) in ((MX0 + 0.05, MY0 + 0.05), (MX1 - 0.05, MY0 + 0.05), (MX0 + 0.05, MY1 - 0.05), (MX1 - 0.05, MY1 - 0.05)):
    kutu('MasaAyak', x - 0.025, y - 0.025, 0, x + 0.025, y + 0.025, MZ - 0.035, M_KOYU)
kutu('MasaEtek', MX0 + 0.03, MY0 + 0.03, MZ - 0.13, MX1 - 0.03, MY1 - 0.03, MZ - 0.035, M_KOYU)
# sandalye
SX, SY = 2.35, 3.05
kutu('SandOtur', SX - 0.22, SY - 0.22, 0.44, SX + 0.22, SY + 0.22, 0.47, M_KOYU)
for (x, y) in ((SX - 0.19, SY - 0.19), (SX + 0.19, SY - 0.19), (SX - 0.19, SY + 0.19), (SX + 0.19, SY + 0.19)):
    kutu('SandAyak', x - 0.018, y - 0.018, 0, x + 0.018, y + 0.018, 0.44, M_KOYU)
for y in (SY - 0.19, SY + 0.19):
    kutu('SandArka', SX - 0.22, y - 0.018, 0.47, SX - 0.19, y + 0.018, 0.98, M_KOYU)
kutu('SandArkaUst', SX - 0.225, SY - 0.21, 0.88, SX - 0.185, SY + 0.21, 0.98, M_KOYU)
# yatak (batı duvarı) ve komodin
kutu('YatakGovde', 0.02, 0.3, 0, 0.98, 2.3, 0.42, M_KOYU)
kutu('YatakSilte', 0.05, 0.32, 0.42, 0.95, 2.25, 0.58, M_YATAK)
kutu('YatakBas', 0.02, 0.22, 0, 0.98, 0.3, 1.05, M_KOYU)

# ---------- masa üstü ----------
# açık defter: iki sayfa, ortada hafif kıvrım; sağ sayfa ayrı nesne (yörünge katmanı için UV 0..1)
DEF_MERKEZ = Vector((3.12, 3.02, MZ)); DEF_ACI = math.radians(-8)
SAY_G, SAY_Y = 0.21, 0.29                         # sayfa: genişlik (x), uzunluk (y)
def sayfa(ad, sag):
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); n = 10; V = []
    for i in range(n + 1):
        t = i / n
        x = (t if sag else t - 1) * SAY_G
        z = 0.012 + 0.012 * math.sin(math.pi * min(1, (1 - t if sag else t) * 1.0)) * 0.6 + (0.006 * (1 - abs(x) / SAY_G) ** 6)
        V.append((bm.verts.new((x, -SAY_Y / 2, z)), bm.verts.new((x, SAY_Y / 2, z))))
    for i in range(n):
        f = bm.faces.new((V[i][0], V[i + 1][0], V[i + 1][1], V[i][1]))
        for l, (a, b) in zip(f.loops, ((i / n, 0), ((i + 1) / n, 0), ((i + 1) / n, 1), (i / n, 1))): l[uv].uv = (a, b)
    me = bpy.data.meshes.new(ad); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(ad, me); sc.collection.objects.link(ob); ob.data.materials.append(M_SAYFA_SAG if sag else M_SAYFA)
    # defter sayfası: yatay okuma için z ekseninde döndür (yazı satırları x boyunca)
    ob.matrix_world = Matrix.Translation(DEF_MERKEZ) @ Matrix.Rotation(DEF_ACI + math.pi / 2, 4, 'Z')
    for p in me.polygons: p.use_smooth = True
    STATIK.append(ob); return ob
sol_say = sayfa('DefterSol', False); sag_say = sayfa('DefterSag', True)
kapak = kutu('DefterKapak', -SAY_G - 0.01, -SAY_Y / 2 - 0.01, 0, SAY_G + 0.01, SAY_Y / 2 + 0.01, 0.008, M_KITAP[3])
kapak.matrix_world = Matrix.Translation(DEF_MERKEZ) @ Matrix.Rotation(DEF_ACI + math.pi / 2, 4, 'Z')
# dolma kalem
kalem = torna('Kalem', [(0.0, 0), (0.004, 0.003), (0.006, 0.03), (0.0065, 0.11), (0.006, 0.135), (0.0, 0.14)], 12, (0, 0, 0), M_SIYAH)
kalem.matrix_world = Matrix.Translation((3.30, 2.80, MZ + 0.0065)) @ Matrix.Rotation(math.radians(70), 4, 'Z') @ Matrix.Rotation(math.radians(90), 4, 'Y')
# mürekkep hokkası, fincan ve tabak
torna('Hokka', [(0.032, 0), (0.034, 0.045), (0.012, 0.055), (0.012, 0.065), (0.0, 0.066)], 20, (3.44, 2.62, MZ), M_SIYAH)
torna('Tabak', [(0.07, 0), (0.075, 0.008), (0.06, 0.006), (0.0, 0.004)], 28, (3.0, 2.55, MZ), M_FINCAN)
torna('Fincan', [(0.025, 0.008), (0.03, 0.01), (0.042, 0.05), (0.044, 0.068), (0.04, 0.068), (0.038, 0.05), (0.024, 0.015), (0.0, 0.015)], 28, (3.0, 2.55, MZ), M_FINCAN)
# kitap yığını
y0 = 3.55
for i, (h, w, d, a) in enumerate(((0.045, 0.24, 0.17, 3), (0.035, 0.22, 0.16, -5), (0.05, 0.2, 0.15, 8))):
    zb = MZ + sum(x[0] for x in ((0.045,), (0.035,), (0.05,))[:i])
    ob = kutu('Kitap%d' % i, -w / 2, -d / 2, 0, w / 2, d / 2, h, M_KITAP[i])
    ob.matrix_world = Matrix.Translation((3.12, y0 + 0.1, zb)) @ Matrix.Rotation(math.radians(a), 4, 'Z')
# gaz lambası: pirinç gövde, cam hazne, cam şişe (yalnızca camlar canlı; alev Three.js'te)
LAMBA = Vector((3.36, 3.66, MZ))
torna('LambaGovde', [(0.075, 0), (0.078, 0.012), (0.05, 0.03), (0.022, 0.06), (0.018, 0.12), (0.03, 0.14), (0.0, 0.142)], 32, LAMBA, M_PIRINC)
torna('LambaHazne', [(0.0, 0.14), (0.06, 0.15), (0.07, 0.19), (0.055, 0.23), (0.03, 0.245), (0.0, 0.246)], 32, LAMBA, M_PIRINC)
torna('LambaBilezik', [(0.032, 0.245), (0.036, 0.25), (0.036, 0.275), (0.03, 0.28)], 32, LAMBA, M_PIRINC, kapak=False)
lamba_cam = torna('LambaSise', [(0.026, 0.28), (0.032, 0.30), (0.048, 0.35), (0.045, 0.40), (0.026, 0.45), (0.024, 0.55)], 32, LAMBA, M_CAM, statik=False, kapak=False)
ALEV = LAMBA + Vector((0, 0, 0.33))
# cam prizma (üçgen kesitli)
PRIZMA = Vector((3.24, 3.36, MZ))
bm = bmesh.new()
tri = [Vector((math.cos(a), math.sin(a), 0)) * 0.03 for a in (0, 2.094, 4.189)]
alt = [bm.verts.new(PRIZMA + t) for t in tri]; ust = [bm.verts.new(PRIZMA + t + Vector((0, 0, 0.09))) for t in tri]
bm.faces.new(alt[::-1]); bm.faces.new(ust)
for i in range(3): bm.faces.new((alt[i], alt[(i + 1) % 3], ust[(i + 1) % 3], ust[i]))
bmesh.ops.rotate(bm, verts=bm.verts, cent=PRIZMA, matrix=Matrix.Rotation(math.radians(25), 3, 'Z'))
me = bpy.data.meshes.new('Prizma'); bm.to_mesh(me); bm.free()
prizma = bpy.data.objects.new('Prizma', me); sc.collection.objects.link(prizma); prizma.data.materials.append(M_PRIZMA)
# duvarda çerçeveli eski bir fotoğraf (koyu) ve askılık
kutu('Cerceve', RW - 0.03, 2.0, 1.45, RW, 2.42, 1.98, M_KOYU)
kutu('Resim', RW - 0.035, 2.04, 1.49, RW - 0.03, 2.38, 1.94, duz_malzeme('Resim', (0.16, 0.14, 0.12), 0.6))
log('nesneler', len(STATIK))

# ---------- ışık (bake için) ----------
w = sc.world.node_tree; bg = w.nodes['Background']; bg.inputs['Color'].default_value = (0.004, 0.006, 0.012, 1); bg.inputs['Strength'].default_value = 1.0
ld = bpy.data.lights.new('Lamba', 'POINT'); ld.energy = 38.0; ld.color = (1.0, 0.58, 0.28); ld.shadow_soft_size = 0.025
lo = bpy.data.objects.new('Lamba', ld); lo.location = ALEV; sc.collection.objects.link(lo)
ay = bpy.data.lights.new('Ay', 'AREA'); ay.shape = 'RECTANGLE'; ay.size = PEN['x1'] - PEN['x0']; ay.size_y = PEN['z1'] - PEN['z0']
ay.energy = 7.0; ay.color = (0.55, 0.68, 1.0)
ao_ = bpy.data.objects.new('Ay', ay); ao_.location = (xm, RD + 0.4, (PEN['z0'] + PEN['z1']) / 2 + 0.1)
ao_.rotation_euler = (math.radians(-80), 0, 0); sc.collection.objects.link(ao_)
# cam ve prizma bake'te ışığı engellemesin
for o in (cam, lamba_cam, prizma):
    o.visible_shadow = False; o.visible_diffuse = False

# ---------- statikleri birleştir, lightmap UV ----------
for o in STATIK:
    if o.data.uv_layers.get('UVMap') is None:
        if len(o.data.uv_layers): o.data.uv_layers[0].name = 'UVMap'
        else: o.data.uv_layers.new(name='UVMap')
aktif(STATIK[0], *STATIK[1:]); bpy.ops.object.join()
oda = bpy.context.active_object; oda.name = 'Oda'
lm = oda.data.uv_layers.new(name='Lightmap'); oda.data.uv_layers.active = lm
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.004, area_weight=0.0, scale_to_bounds=False)
bpy.ops.object.mode_set(mode='OBJECT')
log('birleşik oda', len(oda.data.polygons), 'yüz; lightmap UV açıldı')

# ---------- bake ----------
BOYUT = 512 if HIZLI else 2048
sc.cycles.samples = 48 if HIZLI else 512
sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 4
sc.render.bake.margin = 8
im = bpy.data.images.new('oda_lm', BOYUT, BOYUT, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
aktif(oda)
bake('DIFFUSE', oda, im, pass_filter={'DIRECT', 'INDIRECT'}, use_selected_to_active=False, margin=8)
log('lightmap bake')
px = np.empty(BOYUT * BOYUT * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(BOYUT, BOYUT, 4)
# hafif gürültü temizliği: 3x3 kenar-korumalı ortalama yerine basit bulanıklık (lightmap düşük frekanslı)
L = px[..., :3]
if not HIZLI:
    k = (L + np.roll(L, 1, 0) + np.roll(L, -1, 0) + np.roll(L, 1, 1) + np.roll(L, -1, 1)) / 5
    L = 0.5 * L + 0.5 * k
LMAX = 6.0
enc = np.clip(L / LMAX, 0, 1) ** (1 / 2.2)
out = bpy.data.images.new('oda_lightmap', BOYUT, BOYUT, alpha=False); out.colorspace_settings.name = 'Non-Color'
rgba = np.ones((BOYUT, BOYUT, 4), np.float32); rgba[..., :3] = enc
out.pixels.foreach_set(rgba.ravel()); kaydet(out, os.path.join(CIK, 'oda_lightmap.png'))
for m in oda.data.materials:
    n = m.node_tree.nodes.get('BAKE_HEDEF')
    if n: m.node_tree.nodes.remove(n)
oda.data.uv_layers.active = oda.data.uv_layers['UVMap']
oda.data.uv_layers['UVMap'].active_render = True
# sağ sayfayı ayrı nesneye ayır (Three.js'te yörünge katmanı bu UV'ye oturur)
idx = list(oda.data.materials).index(M_SAYFA_SAG)
bm = bmesh.new(); bm.from_mesh(oda.data)
for f in bm.faces: f.select = f.material_index == idx
bm.to_mesh(oda.data); bm.free()
aktif(oda); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT')
sag_say = [o for o in sc.objects if o.name.startswith('Oda.')][0]; sag_say.name = 'DefterSag'

# ---------- meta + dışa aktar ----------
def v3(v): return [round(float(c), 4) for c in v]
meta = dict(
    birim='metre, Blender koordinatı; three.js: (x, z, -y)',
    lightmap=dict(dosya='oda_lightmap.png', lmax=LMAX, kodlama='deger = (L/LMAX)^(1/2.2); three.js sRGB çözümüyle ~L/LMAX'),
    alev=v3(ALEV), prizma=v3(PRIZMA + Vector((0, 0, 0.045))),
    defter=dict(merkez=v3(DEF_MERKEZ), aci=DEF_ACI, sayfa=[SAY_G, SAY_Y]),
    tayf_duvar=dict(merkez=[RW - 0.004, 3.18, 1.12], normal=[-1, 0, 0]),
    pencere=dict(x0=PEN['x0'], x1=PEN['x1'], z0=PEN['z0'], z1=PEN['z1'], y=RD + 0.16),
    oda=[RW, RD, RH],
)
with open(os.path.join(CIK, 'oda_meta.json'), 'w') as f: json.dump(meta, f, indent=1, ensure_ascii=False)
glb_disa(os.path.join(CIK, 'oda.glb'), [oda, sag_say, cam, lamba_cam, prizma])
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(CIK, 'oda.blend'), compress=True)
log('bitti', json.dumps(meta, ensure_ascii=False)[:300])
