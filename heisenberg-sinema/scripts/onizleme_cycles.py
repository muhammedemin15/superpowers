"""Geliştirme kontrolü: ada.blend'i alacakaranlık HDRI'ı ve basit deniz ile Cycles'ta render eder.
blender -b -P scripts/onizleme_cycles.py -- <kamera_x> <kamera_y> <kamera_z> <hedef_x> <hedef_y> <hedef_z> <hdri> <cikti.png>"""
import math, os, sys
import bpy
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
cam, hed, hdri, cikti = Vector(map(float, a[0:3])), Vector(map(float, a[3:6])), a[6], a[7]
KOK = os.path.normpath(os.path.join(os.path.dirname(__file__), '..'))
bpy.ops.wm.open_mainfile(filepath=os.path.join(KOK, 'ara', 'helgoland', 'ada.blend'))
sc = bpy.context.scene
for o in sc.objects:
    if o.name == 'AdaYuksek': o.hide_render = True
w = sc.world; nt = w.node_tree; nt.nodes.clear()
env = nt.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(os.path.join(KOK, 'kaynak', 'cc0', 'hdri', hdri + '.hdr'))
bg = nt.nodes.new('ShaderNodeBackground'); out = nt.nodes.new('ShaderNodeOutputWorld')
nt.links.new(env.outputs['Color'], bg.inputs['Color']); nt.links.new(bg.outputs['Background'], out.inputs['Surface'])
bpy.ops.mesh.primitive_plane_add(size=20000, location=(0, 0, 0))
deniz = bpy.context.active_object; m = bpy.data.materials.new('deniz'); m.use_nodes = True
b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0.01, 0.02, 0.03, 1); b.inputs['Roughness'].default_value = 0.08
deniz.data.materials.append(m)
cd = bpy.data.cameras.new('k'); cd.lens = 35; co = bpy.data.objects.new('k', cd); sc.collection.objects.link(co); sc.camera = co
co.location = cam; co.rotation_euler = (hed - cam).to_track_quat('-Z', 'Y').to_euler()
sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = 960, 540
sc.view_settings.view_transform = 'AgX'; sc.render.filepath = cikti
bpy.ops.render.render(write_still=True)
