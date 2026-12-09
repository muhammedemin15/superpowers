"""Blender betikleri için ortak yardımcılar (Blender 4.2 LTS, bpy).
Betikler bu dosyayı sys.path üzerinden içe aktarır."""
import math, os
import bpy
import numpy as np

KOK = os.path.normpath(os.path.join(os.path.dirname(__file__), '..'))
CC0 = os.path.join(KOK, 'kaynak', 'cc0')
ARA = os.path.join(KOK, 'ara')
DOKU = os.path.join(ARA, 'dokular')


def sahne_sifirla():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.unit_settings.system = 'METRIC'
    if sc.world is None:
        sc.world = bpy.data.worlds.new('Dunya')
    sc.world.use_nodes = True
    return sc


def aktif(obj, *secili):
    bpy.ops.object.select_all(action='DESELECT')
    for o in secili:
        o.select_set(True)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


# ---------- numpy gürültü ----------
def _hash(i, j, tohum):
    n = (i * 374761393 + j * 668265263 + tohum * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65535.0


def vnoise(x, y, tohum=0):
    xi = np.floor(x).astype(np.int64); yi = np.floor(y).astype(np.int64)
    xf = x - xi; yf = y - yi
    u = xf * xf * (3 - 2 * xf); v = yf * yf * (3 - 2 * yf)
    a = _hash(xi, yi, tohum); b = _hash(xi + 1, yi, tohum)
    c = _hash(xi, yi + 1, tohum); d = _hash(xi + 1, yi + 1, tohum)
    return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v


def fbm(x, y, oktav=4, tohum=0):
    """Yaklaşık [-1, 1] aralığında fraktal gürültü."""
    t, a, n = 0.0, 0.5, 0.0
    for o in range(oktav):
        t = t + a * (vnoise(x, y, tohum + o * 17) * 2 - 1)
        n += a; x = x * 2.03 + 11.7; y = y * 2.03 - 5.3; a *= 0.5
    return t / n


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def poly_sdf(px, py, poly):
    """Çokgene işaretli uzaklık (metre); içeride pozitif."""
    P = np.asarray(poly, float); n = len(P)
    d = np.full(np.shape(px), 1e12); ic = np.zeros(np.shape(px), bool)
    for i in range(n):
        ax, ay = P[i]; bx, by = P[(i + 1) % n]
        ex, ey = bx - ax, by - ay
        wx, wy = px - ax, py - ay
        t = np.clip((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1)
        d = np.minimum(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2)
        kos = ((ay <= py) & (by > py)) | ((ay > py) & (by <= py))
        xk = ax + (py - ay) * (bx - ax) / (by - ay + 1e-12)
        ic ^= kos & (px < xk)
    return np.sqrt(d) * np.where(ic, 1.0, -1.0)


# ---------- mesh ----------
def izgara_mesh(ad, X, Y, Z, tut=None):
    """X,Y,Z: (ny,nx) dizileri. tut: (ny-1,nx-1) bool — tutulacak dörtgenler."""
    ny, nx = Z.shape
    idx = np.arange(ny * nx).reshape(ny, nx)
    q = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
    if tut is not None:
        q = q[tut.reshape(-1)]
    kullan = np.unique(q)
    yeni = -np.ones(ny * nx, np.int64); yeni[kullan] = np.arange(len(kullan))
    q = yeni[q]
    V = np.stack([X.ravel(), Y.ravel(), Z.ravel()], -1)[kullan].astype(np.float32)
    return mesh_numpy(ad, V, q)


def mesh_numpy(ad, V, F):
    """V (n,3), F (m,k) sabit köşe sayılı yüzler."""
    me = bpy.data.meshes.new(ad)
    me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel())
    k = F.shape[1]
    me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel().astype(np.int32))
    me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', (np.arange(len(F)) * k).astype(np.int32))
    me.update(calc_edges=True); me.validate()
    ob = bpy.data.objects.new(ad, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def duz_golge(ob, duz=True):
    ob.data.polygons.foreach_set('use_smooth', [not duz] * len(ob.data.polygons))


# ---------- malzeme ----------
def resim(yol, renk_uzayi='sRGB'):
    im = bpy.data.images.load(yol, check_existing=True)
    im.colorspace_settings.name = renk_uzayi
    return im


def cc0(ad, harita):
    for uz in ('jpg', 'png'):
        p = os.path.join(CC0, ad, f'{harita}.{uz}')
        if os.path.exists(p):
            return p
    raise FileNotFoundError(ad + '/' + harita)


def kutu_doku(nt, ad, harita, olcek, renk_uzayi='sRGB', karisim=0.3):
    """Nesne koordinatlarında kutu (triplanar) izdüşümlü doku düğümü; olcek = metre/tekrar."""
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / olcek,) * 3
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = resim(cc0(ad, harita), renk_uzayi)
    tx.projection = 'BOX'; tx.projection_blend = karisim
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], tx.inputs['Vector'])
    return tx


def uv_doku(nt, ad, harita, tekrar=1.0, renk_uzayi='sRGB', uv='UVMap'):
    uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = uv
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (tekrar, tekrar, 1)
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = resim(cc0(ad, harita) if not os.path.isabs(ad) else ad, renk_uzayi)
    nt.links.new(uvn.outputs['UV'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], tx.inputs['Vector'])
    return tx


def pbr_malzeme(ad, doku, tekrar=1.0, renk_carp=None, puruz=None, uv='UVMap', normal_guc=1.0):
    """CC0 doku setinden UV tabanlı PBR malzeme (dışa aktarılabilir)."""
    m = bpy.data.materials.new(ad); m.use_nodes = True; nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    d = uv_doku(nt, doku, 'diff', tekrar, uv=uv)
    if renk_carp:
        mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
        mix.inputs['Factor'].default_value = 1.0
        nt.links.new(d.outputs['Color'], mix.inputs['A']); mix.inputs['B'].default_value = (*renk_carp, 1)
        nt.links.new(mix.outputs['Result'], bsdf.inputs['Base Color'])
    else:
        nt.links.new(d.outputs['Color'], bsdf.inputs['Base Color'])
    if puruz is None:
        r = uv_doku(nt, doku, 'rough', tekrar, 'Non-Color', uv=uv)
        nt.links.new(r.outputs['Color'], bsdf.inputs['Roughness'])
    else:
        bsdf.inputs['Roughness'].default_value = puruz
    n = uv_doku(nt, doku, 'nor', tekrar, 'Non-Color', uv=uv)
    nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = normal_guc; nm.uv_map = uv
    nt.links.new(n.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def duz_malzeme(ad, renk, puruz=0.6, metal=0.0, isima=None, isima_guc=1.0, alfa=1.0, iletim=0.0):
    m = bpy.data.materials.new(ad); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*renk, 1)
    b.inputs['Roughness'].default_value = puruz; b.inputs['Metallic'].default_value = metal
    if isima:
        b.inputs['Emission Color'].default_value = (*isima, 1); b.inputs['Emission Strength'].default_value = isima_guc
    if alfa < 1:
        b.inputs['Alpha'].default_value = alfa; m.blend_method = 'BLEND'
    if iletim:
        b.inputs['Transmission Weight'].default_value = iletim
    return m


def gltf_cikis_grubu():
    """glTF dışa aktarıcısının AO (occlusion) okuduğu düğüm grubu."""
    g = bpy.data.node_groups.get('glTF Material Output')
    if g is None:
        g = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
        g.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
        g.nodes.new('NodeGroupInput')
    return g


# ---------- bake ----------
def bake_resmi(ad, boyut, renk_uzayi='sRGB', alfa=False):
    im = bpy.data.images.get(ad)
    if im:
        bpy.data.images.remove(im)
    im = bpy.data.images.new(ad, boyut, boyut, alpha=alfa, float_buffer=False)
    im.colorspace_settings.name = renk_uzayi
    return im


def bake(tur, hedef_ob, im, **kw):
    """hedef_ob'un malzemesinde im'i aktif düğüm yapıp bake eder."""
    for m in hedef_ob.data.materials:
        nt = m.node_tree
        n = nt.nodes.get('BAKE_HEDEF') or nt.nodes.new('ShaderNodeTexImage')
        n.name = 'BAKE_HEDEF'; n.image = im; nt.nodes.active = n
    bpy.ops.object.bake(type=tur, **kw)


def kaydet(im, yol, bicim='PNG', kalite=92):
    """Ham piksel tamponunu (renk yönetimi uygulamadan) diske yazar."""
    os.makedirs(os.path.dirname(yol), exist_ok=True)
    im.filepath_raw = yol; im.file_format = bicim
    im.save()


def glb_disa(yol, nesneler, **ek):
    os.makedirs(os.path.dirname(yol), exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in nesneler:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=yol, export_format='GLB', use_selection=True, export_apply=True,
                              export_yup=True, export_texcoords=True, export_normals=True,
                              export_materials='EXPORT', export_image_format='AUTO', export_extras=True, **ek)
