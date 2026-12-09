"""Şafakta uçurum kenarında, sırtı kameraya dönük genç adam silüeti (yüz yok; ters ışıkta siyah kalır).
Skin modifier iskeleti + palto. Çalıştır: blender -b --factory-startup -P scripts/helgoland_siluet.py
Çıktı: ara/helgoland/siluet.glb  (ayaklar z=0'da, +y yönüne bakar)"""
import math, os, sys
import bpy, bmesh
from mathutils import Vector
sys.path.insert(0, os.path.dirname(__file__))
from bpy_ortak import *  # noqa

sc = sahne_sifirla()
CIK = os.path.join(ARA, 'helgoland')

# (nokta, yarıçap); kenarlar indekslerle
N = {
    'pelvis': ((0, 0, 0.96), 0.15), 'bel': ((0, 0, 1.10), 0.13), 'gogus': ((0, 0.01, 1.30), 0.16), 'boyun': ((0, 0.015, 1.52), 0.058),
    'kalcaL': ((0.095, 0, 0.92), 0.085), 'dizL': ((0.11, 0.02, 0.52), 0.068), 'bilekL': ((0.115, -0.01, 0.09), 0.05), 'parmakL': ((0.12, 0.13, 0.035), 0.035),
    'kalcaR': ((-0.095, 0, 0.92), 0.085), 'dizR': ((-0.105, 0.0, 0.52), 0.068), 'bilekR': ((-0.11, -0.03, 0.09), 0.05), 'parmakR': ((-0.115, 0.1, 0.035), 0.035),
    'omuzL': ((0.2, 0, 1.43), 0.06), 'dirsekL': ((0.25, -0.05, 1.14), 0.05), 'elL': ((0.19, 0.03, 0.93), 0.045),
    'omuzR': ((-0.2, 0, 1.43), 0.06), 'dirsekR': ((-0.25, -0.05, 1.14), 0.05), 'elR': ((-0.19, 0.03, 0.93), 0.045),
}
K = [('pelvis', 'bel'), ('bel', 'gogus'), ('gogus', 'boyun'),
     ('pelvis', 'kalcaL'), ('kalcaL', 'dizL'), ('dizL', 'bilekL'), ('bilekL', 'parmakL'),
     ('pelvis', 'kalcaR'), ('kalcaR', 'dizR'), ('dizR', 'bilekR'), ('bilekR', 'parmakR'),
     ('gogus', 'omuzL'), ('omuzL', 'dirsekL'), ('dirsekL', 'elL'), ('gogus', 'omuzR'), ('omuzR', 'dirsekR'), ('dirsekR', 'elR')]
adlar = list(N)
me = bpy.data.meshes.new('Govde')
me.from_pydata([N[a][0] for a in adlar], [(adlar.index(a), adlar.index(b)) for a, b in K], [])
govde = bpy.data.objects.new('Govde', me); sc.collection.objects.link(govde)
sk = govde.modifiers.new('skin', 'SKIN')
for i, a in enumerate(adlar):
    r = N[a][1]; me.skin_vertices[0].data[i].radius = (r, r * (0.8 if a in ('gogus', 'bel', 'pelvis') else 1.0))
me.skin_vertices[0].data[0].use_root = True
sub = govde.modifiers.new('sub', 'SUBSURF'); sub.levels = 2
aktif(govde); bpy.ops.object.modifier_apply(modifier='skin'); bpy.ops.object.modifier_apply(modifier='sub')

# palto: eliptik kesitli, omuzdan dize genişleyen kabuk + yaka
def palto():
    seg, prof = 40, [(1.47, 0.07), (1.44, 0.20), (1.38, 0.215), (1.20, 0.20), (1.05, 0.205), (0.85, 0.235), (0.62, 0.27), (0.50, 0.285)]
    bm = bmesh.new(); H = []
    for z, r in prof:
        H.append([bm.verts.new((r * math.cos(2 * math.pi * j / seg) * (1.0 + 0.04 * math.sin(6 * j / seg * 6.283)),
                                 r * math.sin(2 * math.pi * j / seg) * 0.72 + 0.005, z)) for j in range(seg)])
    for i in range(len(H) - 1):
        for j in range(seg):
            bm.faces.new((H[i][j], H[i][(j + 1) % seg], H[i + 1][(j + 1) % seg], H[i + 1][j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('Palto'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('Palto', me); sc.collection.objects.link(ob)
    so = ob.modifiers.new('k', 'SOLIDIFY'); so.thickness = 0.012
    sb = ob.modifiers.new('s', 'SUBSURF'); sb.levels = 1
    aktif(ob); bpy.ops.object.modifier_apply(modifier='k'); bpy.ops.object.modifier_apply(modifier='s')
    return ob
pal = palto()
# rüzgârda dağılmış saç: başın üstünde düzensiz bir kapak
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.1, location=(0.0, 0.03, 1.635), segments=32, ring_count=16)
bas = bpy.context.active_object; bas.scale = (0.8, 0.95, 1.12)
aktif(bas); bpy.ops.object.transform_apply(scale=True)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.1, location=(0.0, 0.015, 1.665), segments=24, ring_count=12)
sac = bpy.context.active_object; sac.scale = (0.86, 1.02, 0.98)
tx = bpy.data.textures.new('sac', 'CLOUDS'); tx.noise_scale = 0.04
dp = sac.modifiers.new('d', 'DISPLACE'); dp.texture = tx; dp.strength = 0.025
aktif(sac); bpy.ops.object.transform_apply(scale=True); bpy.ops.object.modifier_apply(modifier='d')

m = duz_malzeme('Yun', (0.035, 0.032, 0.03), 0.95)
for o in (govde, pal, sac, bas):
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
aktif(govde, pal, sac, bas); bpy.ops.object.join(); govde.name = 'Siluet'
glb_disa(os.path.join(CIK, 'siluet.glb'), [govde])
print('siluet', len(govde.data.polygons), 'yüz')
