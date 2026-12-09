"""İç/dış mekân setleri için ortak kurucu (Blender 4.2, bpy).

Her set betiği bir `Set` nesnesi kurar, nesneleri ekler, ışıkları tanımlar, ardından:
  s.birlestir()             -> statik nesneleri tek 'Set' nesnesinde birleştirir, 'Lightmap' UV'sini açar
  s.pisir('ad', isiklar)    -> yalnızca verilen ışıklar açıkken lightmap bake eder (çeşitlemeler için tekrar çağrılır)
  s.disa(meta)              -> ara/setler/<set>/<set>.glb + lightmap PNG'leri + <set>_meta.json
Lightmap kodlaması Helgoland odasıyla aynıdır: deger = (L/LMAX)^(1/2.2); three.js tarafında lmax·π·0.85 ile çözülür.
Koordinat: Blender (x doğu, y kuzey, z yukarı), metre. three.js: (x, z, -y).
"""
import json, math, os, sys, time
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix

sys.path.insert(0, os.path.dirname(__file__))
from bpy_ortak import *  # noqa

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HIZLI = '--hizli' in ARGS


def v3(v): return [round(float(c), 4) for c in v]


class Set:
    def __init__(self, ad):
        self.ad = ad
        self.sc = sahne_sifirla()
        self.cik = os.path.join(ARA, 'setler', ad); os.makedirs(self.cik, exist_ok=True)
        self.statik, self.canli, self.isiklar = [], [], {}
        self.meta = dict(birim='metre, Blender; three.js: (x, z, -y)', lightmap={}, nokta={})
        self.t0 = time.time()
        self.set_ob = None

    def log(self, *a): print(f'[{self.ad} {time.time() - self.t0:6.1f}s]', *a, flush=True)

    # ---------- geometri ----------
    def _ob(self, ad, me, malz, statik):
        ob = bpy.data.objects.new(ad, me); self.sc.collection.objects.link(ob)
        if isinstance(malz, (list, tuple)):
            for m in malz: ob.data.materials.append(m)
        elif malz is not None:
            ob.data.materials.append(malz)
        (self.statik if statik else self.canli).append(ob)
        return ob

    @staticmethod
    def kutu_uv(bm, olcek=1.0):
        uv = bm.loops.layers.uv.verify(); bm.normal_update()
        for f in bm.faces:
            n = f.normal; ax = max(range(3), key=lambda i: abs(n[i]))
            for l in f.loops:
                c = l.vert.co
                u, v = [(c.y, c.z), (c.x, c.z), (c.x, c.y)][ax]
                l[uv].uv = (u * olcek, v * olcek)

    def kutu(self, ad, x0, y0, z0, x1, y1, z1, malz, uv_olcek=1.0, statik=True, matris=None, egim=0.0):
        """Eksen hizalı kutu; matris verilirse kutu yerel (0 merkezli) kurulur ve dönüştürülür. egim: kenar pahı (m)."""
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts:
            v.co = Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0)))
        if egim > 0:
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=egim, segments=2, affect='EDGES', profile=0.5)
        if matris is not None:
            bmesh.ops.transform(bm, matrix=matris, verts=bm.verts)
        self.kutu_uv(bm, uv_olcek)
        me = bpy.data.meshes.new(ad); bm.to_mesh(me); bm.free()
        if egim > 0:
            for p in me.polygons: p.use_smooth = True
        return self._ob(ad, me, malz, statik)

    def torna(self, ad, profil, seg, merkez, malz, statik=True, kapak=True, uv_olcek=None, matris=None):
        """(r, z) profilini merkezden geçen z ekseni etrafında döndürür."""
        bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap')
        H = []
        for (r, z) in profil:
            H.append([bm.verts.new((r * math.cos(2 * math.pi * j / seg), r * math.sin(2 * math.pi * j / seg), z)) for j in range(seg)])
        n = len(profil)
        for i in range(n - 1):
            for j in range(seg):
                f = bm.faces.new((H[i][j], H[i][(j + 1) % seg], H[i + 1][(j + 1) % seg], H[i + 1][j]))
                for l, (a, b) in zip(f.loops, ((j / seg, i / n), ((j + 1) / seg, i / n), ((j + 1) / seg, (i + 1) / n), (j / seg, (i + 1) / n))):
                    l[uv].uv = (a, b)
        if kapak and profil[0][0] > 0: bm.faces.new(list(reversed(H[0])))
        if kapak and profil[-1][0] > 0: bm.faces.new(H[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        M = Matrix.Translation(Vector(merkez)) @ (matris if matris is not None else Matrix.Identity(4))
        bmesh.ops.transform(bm, matrix=M, verts=bm.verts)
        if uv_olcek: self.kutu_uv(bm, uv_olcek)
        me = bpy.data.meshes.new(ad); bm.to_mesh(me); bm.free()
        for p in me.polygons: p.use_smooth = True
        return self._ob(ad, me, malz, statik)

    def silindir(self, ad, a, b, r, malz, seg=16, statik=True, kapak=True):
        """a'dan b'ye uzanan silindir (çubuk, boru, ayak)."""
        a, b = Vector(a), Vector(b); d = b - a
        q = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
        return self.torna(ad, [(r, 0), (r, d.length)], seg, a, malz, statik, kapak, matris=q)

    def duzlem(self, ad, merkez, gen, yuk, malz, normal='y-', statik=True, bol=1):
        bpy.ops.mesh.primitive_grid_add(x_subdivisions=bol + 1, y_subdivisions=bol + 1, size=1.0)
        ob = bpy.context.active_object; ob.name = ad; ob.scale = (gen, yuk, 1)
        ob.rotation_euler = {'x-': (math.pi / 2, 0, -math.pi / 2), 'x+': (math.pi / 2, 0, math.pi / 2), 'y-': (math.pi / 2, 0, 0),
                             'y+': (math.pi / 2, 0, math.pi), 'z+': (0, 0, 0), 'z-': (math.pi, 0, 0)}[normal]
        ob.location = merkez
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        if ob.data.uv_layers: ob.data.uv_layers[0].name = 'UVMap'
        if malz is not None: ob.data.materials.append(malz)
        (self.statik if statik else self.canli).append(ob)
        return ob

    def mesh(self, ad, V, F, malz, statik=True, duz=False, uv_olcek=1.0):
        bm = bmesh.new(); vs = [bm.verts.new(v) for v in V]
        for f in F: bm.faces.new([vs[i] for i in f])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        self.kutu_uv(bm, uv_olcek)
        me = bpy.data.meshes.new(ad); bm.to_mesh(me); bm.free()
        for p in me.polygons: p.use_smooth = not duz
        return self._ob(ad, me, malz, statik)

    def oda(self, W, D, H, duvar, zemin, tavan=None, kalinlik=0.12, delikler=()):
        """0..W × 0..D × 0..H iç hacimli kutu oda. delikler: [(duvar 'n'/'s'/'e'/'w', u0, u1, z0, z1)] pencere/kapı boşlukları."""
        t = kalinlik; tavan = tavan or duvar
        self.kutu('Zemin', -t, -t, -0.05, W + t, D + t, 0, zemin, 0.5)
        self.kutu('Tavan', -t, -t, H, W + t, D + t, H + 0.05, tavan)
        duvarlar = {'s': ('x', 0, W, -t, 0), 'n': ('x', 0, W, D, D + t), 'w': ('y', 0, D, -t, 0), 'e': ('y', 0, D, W, W + t)}
        for yon, (eks, a0, a1, b0, b1) in duvarlar.items():
            araliklar = sorted([(u0, u1, z0, z1) for (y, u0, u1, z0, z1) in delikler if y == yon])
            # sütunlar halinde parçala: boşluk dışındaki şeritler tam yükseklik, boşluk şeritlerinde alt ve üst parçalar
            kes = [a0] + [v for (u0, u1, _, _) in araliklar for v in (u0, u1)] + [a1]
            for i in range(len(kes) - 1):
                u0, u1 = kes[i], kes[i + 1]
                if u1 - u0 < 1e-4: continue
                bos = [(z0, z1) for (p0, p1, z0, z1) in araliklar if abs(p0 - u0) < 1e-6 and abs(p1 - u1) < 1e-6]
                parcalar = [(0, bos[0][0]), (bos[0][1], H)] if bos else [(0, H)]
                for (z0, z1) in parcalar:
                    if z1 - z0 < 1e-4: continue
                    if eks == 'x': self.kutu(f'Duvar{yon}', u0, b0, z0, u1, b1, z1, duvar)
                    else: self.kutu(f'Duvar{yon}', b0, u0, z0, b1, u1, z1, duvar)

    def nokta(self, ad, v): self.meta['nokta'][ad] = v3(v); return Vector(v)

    # ---------- ışık ----------
    def isik(self, ad, tur, konum, guc, renk=(1, 1, 1), yaricap=0.05, boyut=(1, 1), yon=None, aci=None):
        L = bpy.data.lights.new(ad, tur); L.energy = guc; L.color = renk
        if tur in ('POINT', 'SPOT'): L.shadow_soft_size = yaricap
        if tur == 'AREA': L.shape = 'RECTANGLE'; L.size, L.size_y = boyut
        if tur == 'SUN': L.angle = yaricap
        if tur == 'SPOT' and aci: L.spot_size = aci; L.spot_blend = 0.35
        o = bpy.data.objects.new(ad, L); o.location = konum; self.sc.collection.objects.link(o)
        if yon is not None:
            o.rotation_euler = Vector(yon).to_track_quat('-Z', 'Y').to_euler()
        self.isiklar[ad] = o
        return o

    def dunya(self, renk=(0, 0, 0), guc=1.0, hdri=None, rot=0.0):
        w = self.sc.world.node_tree; bg = w.nodes['Background']
        if hdri:
            env = w.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(os.path.join(CC0, 'hdri', hdri + '.hdr'))
            mp = w.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value[2] = rot
            tc = w.nodes.new('ShaderNodeTexCoord')
            w.links.new(tc.outputs['Generated'], mp.inputs['Vector']); w.links.new(mp.outputs['Vector'], env.inputs['Vector'])
            w.links.new(env.outputs['Color'], bg.inputs['Color'])
        else:
            bg.inputs['Color'].default_value = (*renk, 1)
        bg.inputs['Strength'].default_value = guc

    # ---------- birleştir + bake ----------
    def birlestir(self, aci=66, marj=0.003):
        for o in self.statik:
            if o.data.uv_layers.get('UVMap') is None:
                if len(o.data.uv_layers): o.data.uv_layers[0].name = 'UVMap'
                else: o.data.uv_layers.new(name='UVMap')
        aktif(self.statik[0], *self.statik[1:]); bpy.ops.object.join()
        ob = bpy.context.active_object; ob.name = 'Set'
        lm = ob.data.uv_layers.new(name='Lightmap'); ob.data.uv_layers.active = lm
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(aci), island_margin=marj, area_weight=0.0, scale_to_bounds=False)
        bpy.ops.object.mode_set(mode='OBJECT')
        self.set_ob = ob
        self.log('birleşik', len(ob.data.polygons), 'yüz')
        return ob

    def pisir(self, ad, acik, boyut=1024, ornek=256, lmax=6.0, dunya_guc=None):
        """acik: bu çeşitlemede yanan ışık adları (diğerleri kapatılır)."""
        for n, o in self.isiklar.items(): o.hide_render = n not in acik
        if dunya_guc is not None: self.sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = dunya_guc
        for o in self.canli:            # canlı nesneler ışığı kesmesin
            o.visible_shadow = False; o.visible_diffuse = False; o.visible_glossy = False; o.visible_transmission = False
        B = 256 if HIZLI else boyut
        sc = self.sc; sc.cycles.samples = 32 if HIZLI else ornek
        sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 4; sc.render.bake.margin = 8
        im = bpy.data.images.new(f'{ad}_lm', B, B, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
        aktif(self.set_ob)
        bake('DIFFUSE', self.set_ob, im, pass_filter={'DIRECT', 'INDIRECT'}, use_selected_to_active=False, margin=8)
        px = np.empty(B * B * 4, np.float32); im.pixels.foreach_get(px); L = px.reshape(B, B, 4)[..., :3]
        # düşük frekanslı lightmap: gürültüyü iki geçişli hafif bulanıklıkla bastır (kenarlar marjla korunur)
        for _ in range(2):
            k = (L + np.roll(L, 1, 0) + np.roll(L, -1, 0) + np.roll(L, 1, 1) + np.roll(L, -1, 1)) / 5
            L = 0.45 * L + 0.55 * k
        enc = np.clip(L / lmax, 0, 1) ** (1 / 2.2)
        out = bpy.data.images.new(f'{self.ad}_{ad}', B, B, alpha=False); out.colorspace_settings.name = 'Non-Color'
        rgba = np.ones((B, B, 4), np.float32); rgba[..., :3] = enc
        out.pixels.foreach_set(rgba.ravel()); kaydet(out, os.path.join(self.cik, f'{self.ad}_lm_{ad}.png'))
        self.meta['lightmap'][ad] = dict(dosya=f'{self.ad}_lm_{ad}.png', lmax=lmax, ort=round(float(L.mean()), 4))
        self.log('lightmap', ad, 'ort', round(float(L.mean()), 3))

    def disa(self, **meta_ek):
        if self.set_ob:
            for m in self.set_ob.data.materials:
                n = m.node_tree.nodes.get('BAKE_HEDEF')
                if n: m.node_tree.nodes.remove(n)
            self.set_ob.data.uv_layers.active = self.set_ob.data.uv_layers['UVMap']
            self.set_ob.data.uv_layers['UVMap'].active_render = True
        self.meta.update(meta_ek)
        with open(os.path.join(self.cik, f'{self.ad}_meta.json'), 'w') as f: json.dump(self.meta, f, indent=1, ensure_ascii=False)
        nes = ([self.set_ob] if self.set_ob else []) + self.canli
        glb_disa(os.path.join(self.cik, f'{self.ad}.glb'), nes)
        self.log('bitti ->', os.path.join(self.cik, f'{self.ad}.glb'))


def pbr(ad, doku, tekrar=1.0, renk=None, puruz=None, normal=1.0):
    return pbr_malzeme(ad, doku, tekrar, renk_carp=renk, puruz=puruz, normal_guc=normal)


def duz(ad, renk, puruz=0.6, metal=0.0, isima=None, isima_guc=1.0, alfa=1.0):
    return duz_malzeme(ad, renk, puruz, metal, isima, isima_guc, alfa)


def resimli(ad, yol, puruz=0.7, alfa=False, isima=0.0):
    """Üretilmiş dokulu (ara/dokular) UV malzemesi: kâğıt, tahta yazısı, gazete."""
    m = bpy.data.materials.new(ad); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = resim(yol if os.path.isabs(yol) else os.path.join(DOKU, yol))
    nt.links.new(tx.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = puruz
    if alfa: nt.links.new(tx.outputs['Alpha'], b.inputs['Alpha']); m.blend_method = 'BLEND'
    if isima:
        nt.links.new(tx.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = isima
    return m
