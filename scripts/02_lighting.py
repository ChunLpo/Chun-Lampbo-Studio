"""
02 – Dựng ánh sáng / mood / góc máy.

Chạy:
  blender -b blend/Chun_desk_v001.blend -P scripts/02_lighting.py -- --out blend/Chun_desk_v002.blend [--mood golden]

Thêm:
  - LIGHTS: LIGHT_sun (nắng xiên qua cửa sổ), LIGHT_window (trời hắt vào), LIGHT_desk_lamp (đèn bàn),
            LIGHT_monitor (màn hình hắt sáng), LIGHT_fill_cool (phụ lạnh cho vùng tối)
  - World: màu môi trường + sương nhẹ (MOOD_haze) để có tia nắng
  - Màn hình phát sáng với tranh (tạm dùng ảnh ref – thay bằng tranh của Chun sau)
  - Tường ngả xanh rêu (MOOD_wall_tint), tranh ngoài cửa sổ chỉnh màu theo mood (MOOD_tint)
  - Camera: CAM_hero (3/4 từ trên cao, giống ref MJ), CAM_close (cận bàn)
  - Render: EEVEE để xem nhanh, Cycles cài sẵn khử nhiễu; AgX; bloom trong Compositor
Đổi mood: sửa scripts/moods.py
"""
import argparse
import math
import os
import shutil
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import moods  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_memo = os.path.join(ROOT, "cloud_path.txt")   # thư mục tài nguyên (OneDrive) – scripts/link_cloud.ps1
CLOUD = open(_memo, encoding="utf-8-sig").read().strip() if os.path.exists(_memo) else ROOT

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--out", required=True)
ap.add_argument("--mood", default="golden")
ap.add_argument("--screen-image", default=CLOUD + "/refs/MOOD/midjourney_example/"
                "Stylized_3D_miniature_artists_desk_diorama_hero_scene_for_a_f_76617cc6-7891-4e7b-98b7-233e018eeec9_1.png")
args = ap.parse_args(argv)

OUT = os.path.abspath(args.out)
D = bpy.data
sc = bpy.context.scene
D.use_autopack = False


def col(name, parent=None):
    c = D.collections.get(name) or D.collections.new(name)
    p = parent or sc.collection
    if c.name not in p.children:
        p.children.link(c)
    return c


def light(name, ltype, collection):
    o = D.objects.get(name)
    if o is None:
        o = D.objects.new(name, D.lights.new(name, ltype))
        collection.objects.link(o)
    return o


def look_at(obj, target):
    d = Vector(target) - obj.location
    obj.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def rgba(node, name):
    return next(s for s in node.inputs if s.name == name and s.type == "RGBA")


LIGHTS = col("LIGHTS")
CAMS = col("CAMERAS")

# old spot off
old = D.objects.get("LIGHT_old_spot")
if old:
    old.hide_render = old.hide_viewport = True

# --- Sun
sun = light("LIGHT_sun", "SUN", LIGHTS)
sun.location = (6, 8, 9)
sun.data.angle = math.radians(2.0)
sun.data.volume_factor = 1.0

# --- Sun patch: spot ngoài cửa sổ, khung cửa in bóng thành vệt nắng trên bàn/sàn
patch = light("LIGHT_sun_patch", "SPOT", LIGHTS)
patch.data.spot_size = math.radians(45)
patch.data.spot_blend = 0.15
patch.data.shadow_soft_size = 0.05  # bóng sắc như nắng
patch.data.volume_factor = 1.0

# Mái nhà nhô ra sau tường che mất nắng – camera không thấy mái nên tắt bóng của nó
roof = D.objects.get("roof")
if roof:
    roof.visible_shadow = False

# --- Window sky light (area in the window opening, facing into the room)
win = light("LIGHT_window", "AREA", LIGHTS)
win.data.shape = "RECTANGLE"
win.data.size, win.data.size_y = 4.0, 2.9
win.location = (1.76, 0.55, 4.26)
win.rotation_euler = (math.radians(-90), 0, 0)
win.data.volume_factor = 0.0

# --- Desk lamp: spot just under the bulb
lamp_obj = D.objects["lamp"]
mw = lamp_obj.matrix_world


def mat_points(names):
    idx = [i for i, m in enumerate(lamp_obj.data.materials) if m and m.name in names]
    return [mw @ lamp_obj.data.vertices[v].co for p in lamp_obj.data.polygons if p.material_index in idx
            for v in p.vertices]


bulb = mat_points({"lamp_light"})
shade = mat_points({"lamp_reflector"})
if bulb and shade:
    c = sum(bulb, Vector()) / len(bulb)
    # ngay dưới miệng chao đèn (trước đây nằm trong chao nên bị che)
    lamp_pos = Vector((c.x, c.y, min(p.z for p in shade) - 0.03))
    bulb_pos = c
else:
    lamp_pos = Vector((-1.9, 0.02, 3.57))
    bulb_pos = Vector((-1.9, 0.03, 3.78))
lp = light("LIGHT_desk_lamp", "SPOT", LIGHTS)
lp.location = lamp_pos
lp.rotation_euler = (0, 0, 0)  # chiếu thẳng xuống
lp.data.spot_size = math.radians(110)
lp.data.spot_blend = 0.8
lp.data.shadow_soft_size = 0.06
glow = light("LIGHT_desk_lamp_glow", "POINT", LIGHTS)  # sáng toả trong chao, không đổ bóng
glow.location = bulb_pos
glow.data.energy = 12
glow.data.color = (1.0, 0.7, 0.4)
glow.data.use_shadow = False
glow.data.shadow_soft_size = 0.05

# --- Monitor glow
scr_obj = D.objects["monitor_screen"]
bb = [scr_obj.matrix_world @ Vector(v) for v in scr_obj.bound_box]
center = sum(bb, Vector()) / 8
mon = light("LIGHT_monitor", "AREA", LIGHTS)
mon.data.shape = "RECTANGLE"
mon.data.size, mon.data.size_y = 1.9, 1.05
mon.location = (center.x, min(v.y for v in bb) - 0.06, center.z)
mon.rotation_euler = (math.radians(-90), 0, 0)
mon.data.color = (0.85, 0.9, 1.0)
mon.data.volume_factor = 0.0

# --- Cool fill from the camera side
fill = light("LIGHT_fill_cool", "AREA", LIGHTS)
fill.data.shape = "RECTANGLE"
fill.data.size, fill.data.size_y = 10, 6
fill.location = (1.0, -13.0, 7.5)
look_at(fill, (0, 0, 3))
fill.data.volume_factor = 0.0
fill.data.use_shadow = True

# --- World: background + haze
w = sc.world
nt = w.node_tree
out = next(n for n in nt.nodes if n.type == "OUTPUT_WORLD")
haze = nt.nodes.get("MOOD_haze") or nt.nodes.new("ShaderNodeVolumeScatter")
haze.name = "MOOD_haze"
haze.inputs["Anisotropy"].default_value = 0.6  # tán xạ về phía trước -> tia nắng rõ hơn khi nhìn ngược sáng
haze.location = out.location + Vector((-250, -200))
if not out.inputs["Volume"].is_linked:
    nt.links.new(haze.outputs[0], out.inputs["Volume"])

# --- Window backdrop: no shadow (so the sun passes), tint per mood
bd_obj = D.objects.get("window_backdrop")
if bd_obj:
    bd_obj.visible_shadow = False
bd = D.materials.get("Material")
if bd and "MOOD_tint" not in bd.node_tree.nodes:
    bnt = bd.node_tree
    link = next(l for l in bnt.links if l.to_node.type == "OUTPUT_MATERIAL" and l.to_socket.name == "Surface")
    src = link.from_socket
    dst = link.to_socket
    mix = bnt.nodes.new("ShaderNodeMix")
    mix.name = "MOOD_tint"
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs["Factor"].default_value = 1.0
    bnt.links.remove(link)
    bnt.links.new(src, rgba(mix, "A"))
    em = bnt.nodes.new("ShaderNodeEmission")
    em.name = "MOOD_backdrop_emit"
    bnt.links.new(mix.outputs["Result"], em.inputs["Color"])
    bnt.links.new(em.outputs[0], dst)

# --- Wall: moss-green tint keeping texture
wall = D.materials.get("Material.012")
if wall and "MOOD_wall_tint" not in wall.node_tree.nodes:
    wnt = wall.node_tree
    bsdf = next(n for n in wnt.nodes if n.type == "BSDF_PRINCIPLED")
    link = next(l for l in wnt.links if l.to_node == bsdf and l.to_socket.name == "Base Color")
    mix = wnt.nodes.new("ShaderNodeMix")
    mix.name = "MOOD_wall_tint"
    mix.data_type = "RGBA"
    mix.blend_type = "COLOR"
    rgba(mix, "B").default_value = (0.20, 0.27, 0.14, 1.0)  # xanh rêu
    src = link.from_socket
    wnt.links.remove(link)
    wnt.links.new(src, rgba(mix, "A"))
    wnt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])

# --- Monitor screen emission with an image
tex_dir = os.path.join(os.path.dirname(OUT), "textures")
os.makedirs(tex_dir, exist_ok=True)
scr_src = os.path.abspath(args.screen_image)
scr_dst = os.path.join(tex_dir, "screen_art_placeholder" + os.path.splitext(scr_src)[1])
if os.path.exists(scr_src):
    shutil.copyfile(scr_src, scr_dst)
    img = D.images.load(scr_dst, check_existing=True)
    if max(img.size) > 1024:
        s = 1024 / max(img.size)
        img.scale(int(img.size[0] * s), int(img.size[1] * s))
        img.save()
    mat = D.materials.get("MON_screen_emit") or D.materials.new("MON_screen_emit")
    mat.use_nodes = True
    mnt = mat.node_tree
    mnt.nodes.clear()
    o = mnt.nodes.new("ShaderNodeOutputMaterial")
    t = mnt.nodes.new("ShaderNodeTexImage")
    t.image = img
    e = mnt.nodes.new("ShaderNodeEmission")
    e.name = "Emission"
    g = mnt.nodes.new("ShaderNodeBsdfPrincipled")  # lớp kính bóng phản chiếu nhẹ
    g.inputs["Base Color"].default_value = (0, 0, 0, 1)
    g.inputs["Roughness"].default_value = 0.12
    add = mnt.nodes.new("ShaderNodeAddShader")
    # mặt màn hình không có UV dùng được -> chiếu ảnh theo khung hộp của object (x = ngang, z = dọc)
    tc = mnt.nodes.new("ShaderNodeTexCoord")
    sep = mnt.nodes.new("ShaderNodeSeparateXYZ")
    comb = mnt.nodes.new("ShaderNodeCombineXYZ")
    mnt.links.new(tc.outputs["Generated"], sep.inputs[0])
    mnt.links.new(sep.outputs["X"], comb.inputs["X"])
    mnt.links.new(sep.outputs["Z"], comb.inputs["Y"])
    mnt.links.new(comb.outputs[0], t.inputs["Vector"])
    t.extension = "EXTEND"
    mnt.links.new(t.outputs["Color"], e.inputs["Color"])
    mnt.links.new(e.outputs[0], add.inputs[0])
    mnt.links.new(g.outputs[0], add.inputs[1])
    mnt.links.new(add.outputs[0], o.inputs["Surface"])
    scr_obj.data.materials.clear()
    scr_obj.data.materials.append(mat)
else:
    print("[02] screen image not found:", scr_src)

# --- Cameras
def cam(name, loc, target, lens):
    o = D.objects.get(name)
    if o is None:
        o = D.objects.new(name, D.cameras.new(name))
        CAMS.objects.link(o)
    o.location = loc
    look_at(o, target)
    o.data.lens = lens
    o.data.clip_end = 200
    return o

cam("CAM_hero", (-2.8, -6.0, 7.4), (0.3, 0.2, 2.8), 32)
cam("CAM_close", (1.9, -4.6, 4.5), (-0.5, 0.35, 3.0), 30)
sc.camera = D.objects["CAM_hero"]

# --- Render settings
sc.render.engine = "BLENDER_EEVEE"
ee = sc.eevee
for k, v in dict(taa_render_samples=64, use_raytracing=True, use_shadows=True, use_volumetric_shadows=True,
                 volumetric_end=60.0, volumetric_tile_size="8", volumetric_samples=64,
                 shadow_ray_count=2, shadow_step_count=8, use_fast_gi=True,
                 gi_diffuse_bounces=3).items():
    if hasattr(ee, k):
        try:
            setattr(ee, k, v)
        except Exception as ex:  # noqa: BLE001
            print("[02] eevee", k, ex)
cy = sc.cycles
cy.device = "GPU"
cy.samples = 256
cy.use_adaptive_sampling = True
cy.adaptive_threshold = 0.02
cy.use_denoising = True
cy.denoiser = "OPENIMAGEDENOISE"
cy.sample_clamp_indirect = 5.0
cy.sample_clamp_direct = 0.0
if hasattr(cy, "use_light_tree"):
    cy.use_light_tree = True
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"

# --- Compositor: bloom + light vignette
tree = D.node_groups.get("COMP_mood") or D.node_groups.new("COMP_mood", "CompositorNodeTree")
tree.nodes.clear()
if not any(s.in_out == "OUTPUT" for s in tree.interface.items_tree if hasattr(s, "in_out")):
    tree.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
rl = tree.nodes.new("CompositorNodeRLayers")
gl = tree.nodes.new("CompositorNodeGlare")
gl.inputs["Type"].default_value = "Bloom"
gl.inputs["Threshold"].default_value = 0.9
gl.inputs["Strength"].default_value = 0.45
gl.inputs["Size"].default_value = 0.6
gout = tree.nodes.new("NodeGroupOutput")
tree.links.new(rl.outputs["Image"], gl.inputs["Image"])
try:
    # vignette: ellipse mask -> blur -> multiply
    em = tree.nodes.new("CompositorNodeEllipseMask")
    em.inputs["Size"].default_value = (0.95, 0.9)
    bl = tree.nodes.new("CompositorNodeBlur")
    sz = next(s for s in bl.inputs if s.name == "Size")
    if sz.type == "VECTOR":
        sz.default_value = (300, 300)
    else:
        sz.default_value = 300
    mx = tree.nodes.new("CompositorNodeMixRGB") if hasattr(bpy.types, "CompositorNodeMixRGB") else tree.nodes.new("ShaderNodeMix")
    if mx.bl_idname == "ShaderNodeMix":
        mx.data_type = "RGBA"
    mx.blend_type = "MULTIPLY"
    fac = next(s for s in mx.inputs if s.name in ("Factor", "Fac"))
    fac.default_value = 0.35
    bl_in = next(s for s in bl.inputs if s.type in ("RGBA", "VALUE") and s.name == "Image")
    tree.links.new(em.outputs[0], bl_in)
    print("[02] blur inputs:", [(s.name, s.type) for s in bl.inputs], "mix:", mx.bl_idname)
    a = [s for s in mx.inputs if s.type == "RGBA"]
    tree.links.new(gl.outputs["Image"], a[0])
    tree.links.new(bl.outputs[0], a[1])
    mx_out = next(s for s in mx.outputs if s.type == "RGBA")
    tree.links.new(mx_out, gout.inputs[0])
except Exception as ex:  # noqa: BLE001
    print("[02] vignette skipped:", ex)
    tree.links.new(gl.outputs["Image"], gout.inputs[0])
sc.compositing_node_group = tree
sc.render.use_compositing = True

# --- Hướng nắng + vị trí đèn vệt nắng (màu/cường độ do công tắc ngày/đêm ở 03 điều khiển)
el, az = math.radians(30), math.radians(-112)
d = Vector((math.cos(el) * math.cos(az), -abs(math.cos(el) * math.sin(az)), -math.sin(el)))
sun.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
sun.data.color, sun.data.energy = moods.DAY["sun_color"], moods.DAY["sun_strength"]
patch.location = (3.6, 4.0, 7.2)
look_at(patch, (0.2, -0.6, 2.5))
patch.data.color, patch.data.energy = moods.DAY["patch_color"], moods.DAY["patch_power"]
lp.data.use_temperature = True
for o, (c, p) in {win: (moods.DAY["window_color"], moods.DAY["window_power"]),
                  fill: (moods.DAY["fill_color"], moods.DAY["fill_power"])}.items():
    o.data.color, o.data.energy = c, p
lp.data.temperature, lp.data.energy = moods.DAY["lamp_kelvin"], moods.DAY["lamp_power"]
mon.data.energy = moods.DAY["monitor_power"]
haze.inputs["Density"].default_value = moods.DAY["haze"]
nt.nodes["Background"].inputs[0].default_value = (*moods.DAY["world_color"], 1)
nt.nodes["Background"].inputs[1].default_value = moods.DAY["world_strength"]
if wall and "MOOD_wall_tint" in wall.node_tree.nodes:
    wall.node_tree.nodes["MOOD_wall_tint"].inputs["Factor"].default_value = 0.75
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True, relative_remap=True)
bpy.ops.file.make_paths_relative()
bpy.ops.wm.save_mainfile(compress=True)
bak = OUT + "1"
if os.path.exists(bak):
    os.remove(bak)
print("[02] saved", OUT, "lamp at", tuple(round(x, 2) for x in lamp_pos))
