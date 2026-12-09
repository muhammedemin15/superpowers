"""Helgoland adası (1925 temsili): yükseklik alanından ada, Lange Anna kaya sütunu, evler, fener.
Malzemeler Blender'da (CC0 dokular, kutu izdüşümü, eğim/yükseklik karışımı) kurulur;
yüksek çözünürlüklü adadan sadeleştirilmiş adaya albedo + normal + AO bake edilir.

Çalıştır:  blender -b --factory-startup -P scripts/helgoland_ada.py -- [--hizli]
Çıktı:     ara/helgoland/ada.glb, ara/helgoland/*.png|jpg, ara/helgoland/ada_meta.json, ara/helgoland/kiyi.png
Koordinat: Blender (X doğu, Y kuzey, Z yukarı), metre. glTF'te (x, z, -y).
"""
import json, math, os, sys, time
import bpy, bmesh
import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from bpy_ortak import *  # noqa

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HIZLI = '--hizli' in ARGS
CIK = os.path.join(ARA, 'helgoland')
os.makedirs(CIK, exist_ok=True)
T0 = time.time()
def log(*a): print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)

# ---------------- şekil ----------------
OBERLAND = [(-190, 720), (-120, 700), (-40, 600), (40, 480), (110, 330), (170, 180), (210, 40), (230, -100),
            (215, -260), (170, -420), (100, -560), (10, -640), (-90, -620), (-170, -520), (-230, -380),
            (-270, -220), (-290, -60), (-290, 100), (-280, 260), (-260, 420), (-235, 560), (-215, 660)]
UNTERLAND = [(150, -170), (270, -170), (350, -290), (385, -450), (345, -600), (250, -700), (120, -730),
             (20, -690), (90, -560), (165, -420)]
LANGE_ANNA = (-238, 792)


def warp(px, py):
    wx = (px + 24 * fbm(px / 170, py / 170, 4, 1) + 18 * fbm(px / 55, py / 55, 3, 9)
          + 7 * fbm(px / 22, py / 22, 2, 33) + 3.2 * fbm(px / 9, py / 9, 3, 30))                 # koylar/burunlar + dikey kaburgalar
    wy = (py + 24 * fbm(px / 170 + 5.2, py / 170 + 1.3, 4, 2) + 18 * fbm(px / 55 + 3.1, py / 55, 3, 10)
          + 7 * fbm(px / 22 + 2.2, py / 22, 2, 34) + 3.2 * fbm(px / 9 + 7.7, py / 9, 3, 31))
    return wx, wy


def yukseklik(px, py):
    """Vektörel yükseklik fonksiyonu; (h, d_ob, d_ul, d_la) döndürür."""
    wx, wy = warp(px, py)
    d_ob = poly_sdf(wx, wy, OBERLAND)
    d_ul = poly_sdf(wx, wy, UNTERLAND)
    d_la = 13 - np.hypot((px - LANGE_ANNA[0]) / 1.25, (py - LANGE_ANNA[1]))   # sütun tabanı (ayrı mesh)
    # Oberland: batıda yüksek, doğuya alçalan plato
    taban = 40 + 13 * sstep(200, -300, px) + 2.2 * fbm(px / 130, py / 130, 3, 3) + 0.6 * fbm(px / 20, py / 20, 3, 4)
    s = 5 + 9 * np.clip(fbm(px / 210, py / 210, 2, 5) * .5 + .5, 0, 1)
    s = s + 26 * sstep(60, 200, px) * sstep(-120, -300, py)            # Unterland'a bakan yamaç daha yatık
    p = np.clip(d_ob / s, 0, 1)
    prof = p ** 0.55 * (1 - 0.06 * (1 - p))
    h_ob = taban * prof
    h_ob = h_ob + 0.6 * np.sin(h_ob * 1.3 + 4 * fbm(px / 30, py / 30, 2, 6)) * (4 * p * (1 - p))   # tabakalar
    kas = 2.6 * (1 - sstep(s, s + 16, d_ob)) * sstep(0, s, d_ob) * (0.6 + 0.5 * fbm(px / 25, py / 25, 2, 32))
    h_ob = h_ob - kas                                                                  # yuvarlak otlu kaş
    h_ob = np.where(d_ob > 0, h_ob, -50)
    # Unterland: alçak teras, rıhtım kenarı
    h_ul = (2.4 + 2.2 * np.clip(d_ul / 60, 0, 1) + .25 * fbm(px / 30, py / 30, 2, 8)) * sstep(-1, 5, d_ul)
    h_ul = np.where(d_ul > -1, h_ul, -50)
    # Kıyı önü aşınma düzlüğü ve kayalar
    dm = np.maximum(np.maximum(d_ob, d_ul), d_la)
    kaya = np.maximum(0, fbm(px / 16, py / 16, 4, 7)) * 2.4
    h_p = -0.7 - 0.055 * np.maximum(-dm, 0) + kaya * sstep(-140, -20, dm) + 0.25 * fbm(px / 5, py / 5, 2, 12)
    h_p = np.maximum(h_p, -7.5)
    # yamaç dibi döküntü
    talus = 3.2 * np.exp(-((d_ob + 2.5) / 5.5) ** 2) * (0.55 + 0.6 * np.clip(fbm(px / 7, py / 7, 3, 11), -1, 1))
    talus = talus * (1 - sstep(-10, 15, d_ul))
    la_talus = 2.5 * np.exp(-((d_la + 3) / 6) ** 2) * (0.6 + 0.6 * fbm(px / 5, py / 5, 3, 13))
    h = np.maximum.reduce([h_ob, h_ul, h_p, talus - 0.5, la_talus - 0.6])
    return h, d_ob, d_ul, d_la


# ---------------- 1) yükseklik alanı ----------------
sc = sahne_sifirla()
ADIM = 3.2 if HIZLI else 1.6
xs = np.arange(-450, 550 + ADIM, ADIM); ys = np.arange(-860, 960 + ADIM, ADIM)
X, Y = np.meshgrid(xs, ys)
H, D_OB, D_UL, D_LA = yukseklik(X, Y)
log('yükseklik alanı', H.shape, 'min/max', float(H.min()), float(H.max()))

dortgen_max = np.maximum.reduce([H[:-1, :-1], H[:-1, 1:], H[1:, 1:], H[1:, :-1]])
ada_hi = izgara_mesh('AdaYuksek', X, Y, H, tut=dortgen_max > -2.0)
duz_golge(ada_hi, duz=False)
log('yüksek mesh', len(ada_hi.data.polygons), 'dörtgen')

# kıyı maskesi (deniz köpüğü ve sığlık için): işaretli kıyı uzaklığı, 1024², -120..+20 m
KX0, KX1, KY0, KY1 = -650.0, 750.0, -1060.0, 1160.0
kx = np.linspace(KX0, KX1, 1024); ky = np.linspace(KY1, KY0, 1024)   # görüntü satırı yukarıdan aşağı = kuzeyden güneye
KXg, KYg = np.meshgrid(kx, ky)
kh, kdo, kdu, kdl = yukseklik(KXg, KYg)
# gerçek su çizgisi: h>0 olan yerlere uzaklık ~ (sdf + kayalar). Yaklaşım: sdf'lerin en büyüğü, kayalar h>0 ise 0'a çekilir
sdf = np.maximum.reduce([kdo, kdu, kdl])
sdf = np.where(kh > 0.05, np.maximum(sdf, 0.5), np.minimum(sdf, -0.5))
kod = np.clip((sdf + 120) / 140, 0, 1)
im_k = bpy.data.images.new('kiyi', 1024, 1024, alpha=False); im_k.colorspace_settings.name = 'Non-Color'
rgba = np.ones((1024, 1024, 4), np.float32); rgba[..., 0] = rgba[..., 1] = rgba[..., 2] = kod[::-1]   # Blender: alt satır önce
im_k.pixels.foreach_set(rgba.ravel()); kaydet(im_k, os.path.join(CIK, 'kiyi.png'))
log('kıyı maskesi yazıldı')

# ---------------- 2) Lange Anna ----------------
def lange_anna():
    seg, adim = 72, 0.6
    zs = np.arange(-4.0, 47.0 + 1e-6, adim)
    rng = np.random.default_rng(5)
    halkalar = []
    for z in zs:
        t = np.linspace(0, 2 * math.pi, seg, endpoint=False)
        taban = 1 + 0.55 * sstep(7, -2, z)                                        # tabanda döküntü etek
        ust = 1 - 0.32 * sstep(10, 47, z)                                         # yukarı doğru incelme
        r = (1 + 0.26 * fbm(np.cos(t) * 1.6 + 3, np.sin(t) * 1.6 + z * 0.045, 4, 21)
               + 0.018 * np.sin(z * 2.1 + 3 * fbm(np.cos(t) * 2, np.sin(t) * 2 + z * .1, 2, 22))   # ince tabakalar
               + 0.12 * fbm(np.cos(t) * 5, np.sin(t) * 5 + z * .12, 3, 23))
        egik = 0.04 * z                                                           # hafif eğim (deniz yönüne)
        rx, ry = 12.5 * r * taban * ust, 9.0 * r * taban * ust
        # kuzey yüzünde oyuk (kemer kalıntısı)
        oyuk = 0.35 * np.exp(-((t - 1.7) / 0.35) ** 2) * sstep(2, 6, z) * sstep(16, 10, z)
        rx *= 1 - oyuk; ry *= 1 - oyuk
        halkalar.append(np.stack([LANGE_ANNA[0] - egik + rx * np.cos(t), LANGE_ANNA[1] + egik * .5 + ry * np.sin(t), np.full(seg, z)], -1))
    V = np.concatenate(halkalar)
    nr = len(zs)
    F = []
    for i in range(nr - 1):
        for j in range(seg):
            a = i * seg + j; b = i * seg + (j + 1) % seg
            F.append((a, b, b + seg, a + seg))
    # tepe: kubbe, otlu
    tepe_r = halkalar[-1]
    merkez = np.array([[LANGE_ANNA[0], LANGE_ANNA[1], 48.2]])
    ic = (tepe_r - merkez) * 0.55 + merkez; ic[:, 2] = 47.8
    V = np.concatenate([V, ic, merkez])
    i0 = (nr - 1) * seg; i1 = nr * seg; ci = len(V) - 1
    for j in range(seg):
        F.append((i0 + j, i0 + (j + 1) % seg, i1 + (j + 1) % seg, i1 + j))
    tri = [(i1 + j, i1 + (j + 1) % seg, ci) for j in range(seg)]
    ob = mesh_numpy('LangeAnna', V.astype(np.float32), np.array(F))
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bm.verts.ensure_lookup_table()
    for f in tri:
        bm.faces.new([bm.verts[k] for k in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data); bm.free()
    duz_golge(ob, duz=False)
    sub = ob.modifiers.new('sub', 'SUBSURF'); sub.levels = 1 if HIZLI else 2; sub.render_levels = sub.levels
    tx = bpy.data.textures.new('la_disp', 'CLOUDS'); tx.noise_scale = 3.5; tx.noise_depth = 5
    dp = ob.modifiers.new('disp', 'DISPLACE'); dp.texture = tx; dp.strength = 1.8; dp.mid_level = 0.5
    aktif(ob); bpy.ops.object.modifier_apply(modifier='sub'); bpy.ops.object.modifier_apply(modifier='disp')
    return ob

la = lange_anna()
log('Lange Anna', len(la.data.polygons))

# ---------------- 3) adanın Blender malzemesi (bake kaynağı) ----------------
def ada_malzemesi():
    m = bpy.data.materials.new('AdaKaynak'); m.use_nodes = True; nt = m.node_tree; L = nt.links.new
    b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 0.92
    kaya = kutu_doku(nt, 'cliff_side', 'diff', 19.0, karisim=0.35)
    kaya2 = kutu_doku(nt, 'cliff_side', 'diff', 53.0, karisim=0.35)
    cim = kutu_doku(nt, 'aerial_grass_rock', 'diff', 22.0)
    cim2 = kutu_doku(nt, 'sparse_grass', 'diff', 6.0)
    tas = kutu_doku(nt, 'low_tide_rocks', 'diff', 5.0)
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ'); L(geo.outputs['Normal'], sep.inputs['Vector'])
    pos = nt.nodes.new('ShaderNodeSeparateXYZ'); L(geo.outputs['Position'], pos.inputs['Vector'])

    def harita(giris, a, b_, c=0.0, d=1.0, smooth=True):
        n = nt.nodes.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP' if smooth else 'LINEAR'
        n.inputs['From Min'].default_value = a; n.inputs['From Max'].default_value = b_
        n.inputs['To Min'].default_value = c; n.inputs['To Max'].default_value = d
        L(giris, n.inputs['Value']); return n.outputs['Result']

    def karis(f, a, b_, tur='MIX'):
        n = nt.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = tur
        if isinstance(f, float): n.inputs['Factor'].default_value = f
        else: L(f, n.inputs['Factor'])
        for s, v in (('A', a), ('B', b_)):
            if isinstance(v, tuple): n.inputs[s].default_value = (*v, 1)
            else: L(v, n.inputs[s])
        return n.outputs['Result']

    gur = nt.nodes.new('ShaderNodeTexNoise'); gur.inputs['Scale'].default_value = 0.012; gur.inputs['Detail'].default_value = 5
    tco = nt.nodes.new('ShaderNodeTexCoord'); L(tco.outputs['Object'], gur.inputs['Vector'])
    # Kızıl kumtaşı: iki ölçeğin karışımı + kırmızıya kaydırma + tabaka renk bantları
    kaya_m = karis(harita(gur.outputs['Fac'], 0.35, 0.65, 0.2, 0.8), kaya.outputs['Color'], kaya2.outputs['Color'])
    bant = nt.nodes.new('ShaderNodeTexWave'); bant.wave_type = 'BANDS'; bant.bands_direction = 'Z'
    bant.inputs['Scale'].default_value = 0.05; bant.inputs['Distortion'].default_value = 7.0; bant.inputs['Detail'].default_value = 4
    L(tco.outputs['Object'], bant.inputs['Vector'])
    kaya_k = karis(1.0, kaya_m, (1.08, 0.50, 0.36), 'MULTIPLY')
    kaya_k = karis(harita(bant.outputs['Fac'], 0.3, 0.9, 0.0, 0.25), kaya_k, (0.62, 0.22, 0.14), 'MULTIPLY')
    kes = nt.nodes.new('ShaderNodeTexNoise'); kes.inputs['Scale'].default_value = 0.08; L(tco.outputs['Object'], kes.inputs['Vector'])
    beyaz = nt.nodes.new('ShaderNodeMath'); beyaz.operation = 'MULTIPLY'
    L(harita(bant.outputs['Fac'], 0.955, 0.995, 0, 0.3), beyaz.inputs[0]); L(harita(kes.outputs['Fac'], 0.5, 0.62), beyaz.inputs[1])
    kaya_k = karis(beyaz.outputs['Value'], kaya_k, (0.74, 0.58, 0.48))          # kesintili ince açık katmanlar
    # dikey akıntı izleri (anizotropik gürültü)
    an = nt.nodes.new('ShaderNodeMapping'); an.inputs['Scale'].default_value = (0.25, 0.25, 0.012)
    L(tco.outputs['Object'], an.inputs['Vector'])
    iz = nt.nodes.new('ShaderNodeTexNoise'); iz.inputs['Scale'].default_value = 1.0; iz.inputs['Detail'].default_value = 6
    L(an.outputs['Vector'], iz.inputs['Vector'])
    kaya_k = karis(harita(iz.outputs['Fac'], 0.45, 0.7, 0, 0.45), kaya_k, (0.45, 0.3, 0.26), 'MULTIPLY')
    # ıslak / yosunlu taban (dalga çizgisi)
    islak = harita(pos.outputs['Z'], 3.5, 0.5)
    kaya_k = karis(islak, kaya_k, (0.12, 0.11, 0.08), 'MULTIPLY')
    cim_m = karis(gur.outputs['Fac'], cim.outputs['Color'], cim2.outputs['Color'])
    cim_m = karis(1.0, cim_m, (0.72, 1.0, 0.52), 'MULTIPLY')
    leke = nt.nodes.new('ShaderNodeTexNoise'); leke.inputs['Scale'].default_value = 0.05; leke.inputs['Detail'].default_value = 3
    L(tco.outputs['Object'], leke.inputs['Vector'])
    cim_m = karis(harita(leke.outputs['Fac'], 0.45, 0.65, 0, 0.6), cim_m, (0.55, 0.62, 0.32), 'MULTIPLY')   # koyu çayır lekeleri
    tas_m = karis(islak, tas.outputs['Color'], (0.15, 0.16, 0.12), 'MULTIPLY')
    egim = harita(sep.outputs['Z'], 0.80, 0.60)                                 # 1 = dik
    ust = harita(pos.outputs['Z'], 7.0, 10.0)                                   # 1 = plato
    alt_d = harita(pos.outputs['Z'], 1.2, 3.0)
    zemin = karis(ust, karis(alt_d, tas_m, cim_m), cim_m)
    renk = karis(egim, zemin, kaya_k)
    L(renk, b.inputs['Base Color'])
    bw = nt.nodes.new('ShaderNodeRGBToBW'); L(renk, bw.inputs['Color'])
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.85; bump.inputs['Distance'].default_value = 0.35
    L(bw.outputs['Val'], bump.inputs['Height']); L(bump.outputs['Normal'], b.inputs['Normal'])
    return m

kaynak_m = ada_malzemesi()
for o in (ada_hi, la):
    o.data.materials.append(kaynak_m)

# yüksek kaynak = ada + sütun
aktif(ada_hi, la); bpy.ops.object.join()
ada_hi = bpy.context.active_object; ada_hi.name = 'AdaYuksek'
log('kaynak hazır', len(ada_hi.data.polygons))

# ---------------- 4) sadeleştirilmiş hedef mesh + UV ----------------
ada = ada_hi.copy(); ada.data = ada_hi.data.copy(); ada.name = 'Ada'
sc.collection.objects.link(ada)
hedef_ucgen = 60000 if HIZLI else 190000
oran = hedef_ucgen / (len(ada.data.polygons) * 2)
dec = ada.modifiers.new('dec', 'DECIMATE'); dec.ratio = oran; dec.use_collapse_triangulate = True
aktif(ada); bpy.ops.object.modifier_apply(modifier='dec')
log('sade mesh', len(ada.data.polygons), 'üçgen')
ada.data.materials.clear()
# dik yüzler (yamaç) ve düz yüzler (üst) ayrı nesne: yamaçlara daha yüksek doku yoğunluğu
bm = bmesh.new(); bm.from_mesh(ada.data)
for f in bm.faces:
    f.select = f.normal.z < 0.72
bm.to_mesh(ada.data); bm.free()
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT')
yamac = [o for o in sc.objects if o.name.startswith('Ada.')][0]; yamac.name = 'AdaYamac'; ada.name = 'AdaUst'
PARCA = [(ada, 'ada_ust', 1024 if HIZLI else 2048), (yamac, 'ada_yamac', 1024 if HIZLI else 4096)]
for ob, ad, _ in PARCA:
    m = bpy.data.materials.new(ad); m.use_nodes = True; ob.data.materials.clear(); ob.data.materials.append(m)
    aktif(ob); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(70), island_margin=0.0015, area_weight=0.0, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
log('UV açıldı', [(o.name, len(o.data.polygons)) for o, _, _ in PARCA])

# ---------------- 5) bake ----------------
sc.render.bake.margin = 6
BK = dict(use_selected_to_active=True, cage_extrusion=3.0, max_ray_distance=8.0, margin=6)
sc.world.light_settings.distance = 25.0
for ob, ad, boyut in PARCA:
    aktif(ob, ada_hi)
    sc.cycles.samples = 1
    im = bake_resmi(ad + '_albedo', boyut); bake('DIFFUSE', ob, im, pass_filter={'COLOR'}, **BK)
    kaydet(im, os.path.join(CIK, ad + '_albedo.jpg'), 'JPEG')
    im = bake_resmi(ad + '_normal', boyut, 'Non-Color'); bake('NORMAL', ob, im, normal_space='TANGENT', **BK)
    kaydet(im, os.path.join(CIK, ad + '_normal.png'))
    sc.cycles.samples = 8 if HIZLI else 24
    im = bake_resmi(ad + '_ao', boyut, 'Non-Color'); bake('AO', ob, im, **BK)
    kaydet(im, os.path.join(CIK, ad + '_ao.jpg'), 'JPEG')
    log('bake', ad)
    # malzemeyi dışa aktarılabilir hale getir
    m = ob.data.materials[0]; nt = m.node_tree; b = nt.nodes['Principled BSDF']; Lk = nt.links.new
    nt.nodes.remove(nt.nodes['BAKE_HEDEF'])
    t_alb = nt.nodes.new('ShaderNodeTexImage'); t_alb.image = resim(os.path.join(CIK, ad + '_albedo.jpg'))
    t_nor = nt.nodes.new('ShaderNodeTexImage'); t_nor.image = resim(os.path.join(CIK, ad + '_normal.png'), 'Non-Color')
    t_ao = nt.nodes.new('ShaderNodeTexImage'); t_ao.image = resim(os.path.join(CIK, ad + '_ao.jpg'), 'Non-Color')
    nm = nt.nodes.new('ShaderNodeNormalMap')
    Lk(t_alb.outputs['Color'], b.inputs['Base Color']); Lk(t_nor.outputs['Color'], nm.inputs['Color']); Lk(nm.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = 0.92
    g = nt.nodes.new('ShaderNodeGroup'); g.node_tree = gltf_cikis_grubu()
    sp = nt.nodes.new('ShaderNodeSeparateColor'); Lk(t_ao.outputs['Color'], sp.inputs['Color']); Lk(sp.outputs['Red'], g.inputs['Occlusion'])

# ---------------- 6) evler ve fener ----------------
rng = np.random.default_rng(1925)
ATL = 1024.0
def atlas_uv(px, py): return (px / ATL, 1 - py / ATL)

def ev_yerlesimi():
    evler = []
    def dene(bolge, n, aci0, dene_say):
        for _ in range(dene_say):
            if sum(1 for e in evler if e['b'] == bolge) >= n: break
            if bolge == 'ob':
                x, y = rng.uniform(-230, 150), rng.uniform(-560, -60)
            else:
                x, y = rng.uniform(120, 370), rng.uniform(-690, -200)
            h, dob, dul, _ = yukseklik(np.array([x]), np.array([y]))
            if bolge == 'ob' and (dob[0] < 16 or h[0] < 30): continue
            if bolge == 'ul' and (dul[0] < 10 or h[0] > 7 or dob[0] > -6): continue
            uzun = rng.choice([8.0, 12.0]); derin = 8.0
            r_ = math.hypot(uzun, derin) / 2 + 3.0
            if any(math.hypot(x - e['x'], y - e['y']) < r_ + e['r'] for e in evler): continue
            aci = aci0 + rng.uniform(-4, 4) + rng.choice([0, 90])
            evler.append(dict(b=bolge, x=x, y=y, L=uzun, D=derin, a=math.radians(aci), r=r_))
    dene('ob', 85, 18, 6000); dene('ul', 60, -12, 6000)
    return evler

EVLER = ev_yerlesimi()
# hedef pencere: batı uçurumuna en yakın Oberland evi (kameraya, BGB'ye bakan cephe)
ob_evler = [e for e in EVLER if e['b'] == 'ob']
hedef = min(ob_evler, key=lambda e: e['x'] + 0.15 * e['y'])

def ev_ekle(bm, uv, e, zorla_varyant=None):
    c, s = math.cos(e['a']), math.sin(e['a'])
    ox, oy = [-e['L'] / 2, e['L'] / 2], [-e['D'] / 2, e['D'] / 2]
    kose = [(e['x'] + c * px_ - s * py_, e['y'] + s * px_ + c * py_) for px_, py_ in ((ox[0], oy[0]), (ox[1], oy[0]), (ox[1], oy[1]), (ox[0], oy[1]))]
    hs = yukseklik(np.array([k[0] for k in kose]), np.array([k[1] for k in kose]))[0]
    z0 = float(hs.max()); zt = z0 - 1.6; WH = 6.0; zw = z0 + WH
    pencere = None
    # dört duvar; her biri 4 m'lik cephe parçalarına bölünür
    for i in range(4):
        A, B = kose[i], kose[(i + 1) % 4]
        uz = math.hypot(B[0] - A[0], B[1] - A[1]); n = int(round(uz / 4))
        nx_, ny_ = (B[1] - A[1]) / uz, -(B[0] - A[0]) / uz     # dış normal
        for k in range(n):
            p0 = (A[0] + (B[0] - A[0]) * k / n, A[1] + (B[1] - A[1]) * k / n)
            p1 = (A[0] + (B[0] - A[0]) * (k + 1) / n, A[1] + (B[1] - A[1]) * (k + 1) / n)
            v = zorla_varyant if zorla_varyant is not None else int(rng.integers(0, 4))
            u0, u1 = v * 256, v * 256 + 256
            for (za, zb, va, vb) in ((zt, z0, 380, 372), (z0, zw, 384, 0)):
                f = bm.faces.new([bm.verts.new((p0[0], p0[1], za)), bm.verts.new((p1[0], p1[1], za)),
                                  bm.verts.new((p1[0], p1[1], zb)), bm.verts.new((p0[0], p0[1], zb))])
                for l, (pu, pv) in zip(f.loops, ((u0, va), (u1, va), (u1, vb), (u0, vb))):
                    l[uv].uv = atlas_uv(pu, pv)
            if zorla_varyant is not None and pencere is None and i == e.get('hedef_yuz', -1) and k == n // 2:
                mx, my = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2
                pencere = dict(konum=[mx, my, z0 + 4.56], normal=[nx_, ny_, 0.0])
    # beşik çatı (uzun eksen boyunca mahya), alınlıklar
    yuk = e['D'] / 2 * 0.9; tas_ = 0.45
    def P(lx, ly, z): return (e['x'] + c * lx - s * ly, e['y'] + s * lx + c * ly, z)
    hL, hD = e['L'] / 2 + tas_, e['D'] / 2 + tas_
    for yon in (-1, 1):
        q = [P(-hL, yon * hD, zw - tas_ * .9), P(hL, yon * hD, zw - tas_ * .9), P(hL, 0, zw + yuk), P(-hL, 0, zw + yuk)]
        f = bm.faces.new([bm.verts.new(p) for p in (q if yon < 0 else q[::-1])])
        uvs = [(256, 640), (1024, 640), (1024, 384), (256, 384)]
        for l, t in zip(f.loops, uvs if yon < 0 else uvs[::-1]): l[uv].uv = atlas_uv(*t)
    for yon in (-1, 1):
        q = [P(yon * e['L'] / 2, -e['D'] / 2, zw), P(yon * e['L'] / 2, e['D'] / 2, zw), P(yon * e['L'] / 2, 0, zw + yuk)]
        f = bm.faces.new([bm.verts.new(p) for p in (q if yon > 0 else q[::-1])])
        uvs = [(0, 640), (256, 640), (128, 470)]
        for l, t in zip(f.loops, uvs if yon > 0 else uvs[::-1]): l[uv].uv = atlas_uv(*t)
    return pencere

# hedef evin kameraya en çok bakan yüzü
def hedef_yuz(e, yon=(-0.93, -0.36)):
    c, s = math.cos(e['a']), math.sin(e['a'])
    normaller = [(s, -c), (c, s), (-s, c), (-c, -s)]     # duvar 0..3 dış normalleri (köşe sırasına göre)
    return int(np.argmax([n[0] * yon[0] + n[1] * yon[1] for n in normaller]))
hedef['hedef_yuz'] = hedef_yuz(hedef)

me = bpy.data.meshes.new('Evler'); bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap')
PENCERE = None
for e in EVLER:
    p = ev_ekle(bm, uv, e, 0 if e is hedef else None)
    PENCERE = PENCERE or p
bm.to_mesh(me); bm.free()
evler = bpy.data.objects.new('Evler', me); sc.collection.objects.link(evler)
ev_m = bpy.data.materials.new('Evler'); ev_m.use_nodes = True; nt = ev_m.node_tree; b = nt.nodes['Principled BSDF']
ta = nt.nodes.new('ShaderNodeTexImage'); ta.image = resim(os.path.join(DOKU, 'ev_atlas.png'))
te = nt.nodes.new('ShaderNodeTexImage'); te.image = resim(os.path.join(DOKU, 'ev_isik.png'))
nt.links.new(ta.outputs['Color'], b.inputs['Base Color']); nt.links.new(te.outputs['Color'], b.inputs['Emission Color'])
b.inputs['Emission Strength'].default_value = 1.0; b.inputs['Roughness'].default_value = 0.85
evler.data.materials.append(ev_m)
log('evler', len(EVLER), 'hedef pencere', PENCERE)

# fener kulesi
FENER = (-70.0, 140.0)
fz = float(yukseklik(np.array([FENER[0]]), np.array([FENER[1]]))[0][0])
bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); seg = 24
def halka_seridi(r0, r1, z0, z1, v0, v1):
    for j in range(seg):
        t0, t1 = 2 * math.pi * j / seg, 2 * math.pi * (j + 1) / seg
        vs = [bm.verts.new((FENER[0] + r0 * math.cos(t0), FENER[1] + r0 * math.sin(t0), z0)),
              bm.verts.new((FENER[0] + r0 * math.cos(t1), FENER[1] + r0 * math.sin(t1), z0)),
              bm.verts.new((FENER[0] + r1 * math.cos(t1), FENER[1] + r1 * math.sin(t1), z1)),
              bm.verts.new((FENER[0] + r1 * math.cos(t0), FENER[1] + r1 * math.sin(t0), z1))]
        f = bm.faces.new(vs)
        for l, (a, bb) in zip(f.loops, ((j / seg, v0), ((j + 1) / seg, v0), ((j + 1) / seg, v1), (j / seg, v1))):
            l[uv].uv = (a * 0.25, bb)
halka_seridi(3.4, 2.5, fz - 2, fz + 24, 0.0, 0.375)
halka_seridi(3.3, 3.3, fz + 24, fz + 24.5, 0.38, 0.38)
halka_seridi(2.5, 0.2, fz + 27.6, fz + 29.4, 0.0, 0.05)
bm.to_mesh(me2 := bpy.data.meshes.new('Fener')); bm.free()
fener = bpy.data.objects.new('Fener', me2); sc.collection.objects.link(fener); fener.data.materials.append(ev_m)
bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=1.7, radius2=1.7, depth=3.1)
bmesh.ops.translate(bm, verts=bm.verts, vec=(FENER[0], FENER[1], fz + 26.05))
bm.to_mesh(me3 := bpy.data.meshes.new('FenerCam')); bm.free()
fener_cam = bpy.data.objects.new('FenerCam', me3); sc.collection.objects.link(fener_cam)
fener_cam.data.materials.append(duz_malzeme('FenerCam', (0.9, 0.8, 0.6), 0.1, isima=(1.0, 0.82, 0.55), isima_guc=6.0))

# ---------------- 7) meta + dışa aktar ----------------
def h_at(x, y): return float(yukseklik(np.array([x]), np.array([y]))[0][0])
# şafak noktası: kuzeydoğu uçurum kenarı (110,330)-(170,180) kenarının ortası, 5 m içeride
kx_, ky_ = 140.0, 255.0; ex_, ey_ = 150.0, 60.0; nl = math.hypot(ex_, ey_); ex_, ey_ = ex_ / nl, ey_ / nl
kenar = None
plato = h_at(kx_ - ex_ * 40, ky_ - ey_ * 40)
for dgeri in np.arange(-40, 40, 0.25):           # uçurum dudağı: platodan 1.5 m düşüş
    if h_at(kx_ + ex_ * dgeri, ky_ + ey_ * dgeri) < plato - 1.5:
        kenar = (kx_ + ex_ * dgeri, ky_ + ey_ * dgeri); break
siluet = (kenar[0] - ex_ * 2.5, kenar[1] - ey_ * 2.5)
meta = dict(
    birim='metre, Blender koordinatı (x doğu, y kuzey, z yukarı); three.js: (x, z, -y)',
    lange_anna=[LANGE_ANNA[0], LANGE_ANNA[1], 47.0],
    fener=[FENER[0], FENER[1], fz + 26.05],
    pencere=PENCERE,
    siluet=dict(konum=[siluet[0], siluet[1], h_at(*siluet)], bakis=[ex_, ey_, 0.0], kenar=[kenar[0], kenar[1], h_at(*kenar)]),
    kiyi=dict(dosya='kiyi.png', x0=KX0, x1=KX1, y0=KY0, y1=KY1, kod='v=(sdf+120)/140, sdf>0 kara'),
    ev_sayisi=len(EVLER),
)
with open(os.path.join(CIK, 'ada_meta.json'), 'w') as f:
    json.dump(meta, f, indent=1, ensure_ascii=False)
glb_disa(os.path.join(CIK, 'ada.glb'), [ada, yamac, evler, fener, fener_cam])
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(CIK, 'ada.blend'), compress=True)
log('bitti', json.dumps(meta, ensure_ascii=False))
