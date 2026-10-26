"""
03 – Công tắc NGÀY / ĐÊM + mưa trên kính.

Chạy:
  blender -b blend/Chun_desk_v002.blend -P scripts/03_day_night.py -- --out blend/Chun_desk_v003.blend

Thêm:
  - window_glass: tấm kính trong ô cửa sổ, hạt mưa + vệt nước chảy (procedural, không cần texture),
    lượng mưa do công tắc điều khiển (ngày = kính trong).
  - window_rain_streaks: màn mưa rơi ngoài cửa (giữa kính và tranh phong cảnh), chỉ hiện ban đêm.
  - LIGHT_room_lamp: đèn cây "Moon Floor Lamp" góc trái phòng sáng lên ban đêm (chao đèn phát sáng).
  - Công tắc: Scene > Custom Properties > night (0 = Ngày, 1 = Đêm). Mọi đèn/màu nối bằng driver.
  - Camera mặc định: CAM_front (góc chính diện).
Thông số mood: scripts/moods.py (DAY / NIGHT).
"""
import argparse
import os
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import moods  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--out", required=True)
args = ap.parse_args(argv)
OUT = os.path.abspath(args.out)

D = bpy.data
sc = bpy.context.scene
D.use_autopack = False
WIN_COL = D.collections["WINDOW"]
LIGHTS = D.collections["LIGHTS"]


def plane_xz(name, x0, x1, z0, z1, y, col):
    """Mặt phẳng đứng (song song tường sau), UV 0..1."""
    me = D.meshes.get(name) or D.meshes.new(name)
    bm = bmesh.new()
    vs = [bm.verts.new(p) for p in [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)]]
    f = bm.faces.new(vs)
    uv = bm.loops.layers.uv.new("UVMap")
    for loop, (u, v) in zip(f.loops, [(0, 0), (1, 0), (1, 1), (0, 1)]):
        loop[uv].uv = (u, v)
    f.normal_update()
    if f.normal.y > 0:  # mặt hướng vào phòng (-Y)
        f.normal_flip()
    bm.to_mesh(me)
    bm.free()
    o = D.objects.get(name)
    if o is None:
        o = D.objects.new(name, me)
        col.objects.link(o)
    return o


def new_mat(name):
    m = D.materials.get(name) or D.materials.new(name)
    m.use_nodes = True
    m.node_tree.nodes.clear()
    return m, m.node_tree.nodes, m.node_tree.links


def drops_height(nt, ln, coord_socket, scale, radius, density, seed):
    """Một lớp hạt nước: Voronoi -> tròn mềm, lọc ngẫu nhiên cho thưa."""
    vor = nt.new("ShaderNodeTexVoronoi")
    vor.voronoi_dimensions = "3D"
    vor.inputs["Scale"].default_value = scale
    vor.inputs["Randomness"].default_value = 1.0
    off = nt.new("ShaderNodeVectorMath")
    off.operation = "ADD"
    off.inputs[1].default_value = (seed, seed * 0.37, seed * 1.7)
    ln.new(coord_socket, off.inputs[0])
    ln.new(off.outputs[0], vor.inputs["Vector"])
    mr = nt.new("ShaderNodeMapRange")
    mr.interpolation_type = "SMOOTHSTEP"
    mr.inputs["From Min"].default_value = radius
    mr.inputs["From Max"].default_value = radius * 0.35
    ln.new(vor.outputs["Distance"], mr.inputs["Value"])
    # hạt có/không ngẫu nhiên theo màu cell
    sep = nt.new("ShaderNodeSeparateColor")
    ln.new(vor.outputs["Color"], sep.inputs[0])
    gt = nt.new("ShaderNodeMath")
    gt.operation = "GREATER_THAN"
    gt.inputs[1].default_value = 1.0 - density
    ln.new(sep.outputs[0], gt.inputs[0])
    mul = nt.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    ln.new(mr.outputs[0], mul.inputs[0])
    ln.new(gt.outputs[0], mul.inputs[1])
    return mul.outputs[0]


# ---------------------------------------------------------------------------
# 1. Kính cửa sổ có mưa
glass = plane_xz("window_glass", -0.17, 3.71, 2.96, 5.62, 1.31, WIN_COL)
glass.visible_shadow = False  # không chặn vệt nắng
m, nt, ln = new_mat("MAT_window_rain")
out = nt.new("ShaderNodeOutputMaterial")
bsdf = nt.new("ShaderNodeBsdfPrincipled")
bsdf.inputs["Base Color"].default_value = (1, 1, 1, 1)
bsdf.inputs["Roughness"].default_value = 0.02
bsdf.inputs["IOR"].default_value = 1.33
bsdf.inputs["Transmission Weight"].default_value = 1.0
rain = nt.new("ShaderNodeValue")
rain.name = rain.label = "RAIN_amount"
tc = nt.new("ShaderNodeTexCoord")
# toạ độ trên mặt kính (x ngang, z dọc) theo đơn vị cảnh
sepc = nt.new("ShaderNodeSeparateXYZ")
ln.new(tc.outputs["Object"], sepc.inputs[0])
flat = nt.new("ShaderNodeCombineXYZ")
ln.new(sepc.outputs["X"], flat.inputs["X"])
ln.new(sepc.outputs["Z"], flat.inputs["Y"])
big = drops_height(nt, ln, flat.outputs[0], scale=5.0, radius=0.30, density=0.55, seed=0.0)
small = drops_height(nt, ln, flat.outputs[0], scale=14.0, radius=0.28, density=0.6, seed=3.3)
# vệt nước chảy dọc: kéo dãn toạ độ theo chiều dọc
stretch = nt.new("ShaderNodeVectorMath")
stretch.operation = "MULTIPLY"
stretch.inputs[1].default_value = (9.0, 0.6, 1.0)
ln.new(flat.outputs[0], stretch.inputs[0])
trail = drops_height(nt, ln, stretch.outputs[0], scale=1.0, radius=0.22, density=0.35, seed=7.1)
mx1 = nt.new("ShaderNodeMath")
mx1.operation = "MAXIMUM"
ln.new(big, mx1.inputs[0])
ln.new(small, mx1.inputs[1])
trail_w = nt.new("ShaderNodeMath")
trail_w.operation = "MULTIPLY"
trail_w.inputs[1].default_value = 0.6
ln.new(trail, trail_w.inputs[0])
mx2 = nt.new("ShaderNodeMath")
mx2.operation = "MAXIMUM"
ln.new(mx1.outputs[0], mx2.inputs[0])
ln.new(trail_w.outputs[0], mx2.inputs[1])
hr = nt.new("ShaderNodeMath")
hr.operation = "MULTIPLY"
ln.new(mx2.outputs[0], hr.inputs[0])
ln.new(rain.outputs[0], hr.inputs[1])
bump = nt.new("ShaderNodeBump")
bump.inputs["Strength"].default_value = 1.0
bump.inputs["Distance"].default_value = 0.03
ln.new(hr.outputs[0], bump.inputs["Height"])
ln.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
# kính hơi mờ hơi nước khi mưa
rough = nt.new("ShaderNodeMapRange")
rough.inputs["To Min"].default_value = 0.02
rough.inputs["To Max"].default_value = 0.10
ln.new(rain.outputs[0], rough.inputs["Value"])
ln.new(rough.outputs[0], bsdf.inputs["Roughness"])
# ngày: kính trong suốt hoàn toàn (không làm tối/nhoè cảnh ngoài); đêm: kính khúc xạ có mưa
clear = nt.new("ShaderNodeBsdfTransparent")
gmix = nt.new("ShaderNodeMixShader")
ln.new(rain.outputs[0], gmix.inputs[0])
ln.new(clear.outputs[0], gmix.inputs[1])
ln.new(bsdf.outputs[0], gmix.inputs[2])
ln.new(gmix.outputs[0], out.inputs["Surface"])
for k, v in dict(surface_render_method="DITHERED", use_raytrace_refraction=True, use_backface_culling=False).items():
    if hasattr(m, k):
        setattr(m, k, v)
glass.data.materials.clear()
glass.data.materials.append(m)

# ---------------------------------------------------------------------------
# 2. Màn mưa rơi ngoài cửa sổ
streak = plane_xz("window_rain_streaks", -1.5, 5.0, 1.0, 8.0, 2.6, WIN_COL)
streak.visible_shadow = False
for attr in ("visible_diffuse", "visible_glossy", "visible_transmission", "visible_volume_scatter"):
    setattr(streak, attr, False)
m2, nt, ln = new_mat("MAT_rain_streaks")
out = nt.new("ShaderNodeOutputMaterial")
rain2 = nt.new("ShaderNodeValue")
rain2.name = rain2.label = "RAIN_amount"
tc = nt.new("ShaderNodeTexCoord")
sepc = nt.new("ShaderNodeSeparateXYZ")
ln.new(tc.outputs["Object"], sepc.inputs[0])
flat = nt.new("ShaderNodeCombineXYZ")
ln.new(sepc.outputs["X"], flat.inputs["X"])
ln.new(sepc.outputs["Z"], flat.inputs["Y"])
st = nt.new("ShaderNodeVectorMath")
st.operation = "MULTIPLY"
st.inputs[1].default_value = (55.0, 1.2, 1.0)  # sợi mưa mảnh, dài
ln.new(flat.outputs[0], st.inputs[0])
lines = drops_height(nt, ln, st.outputs[0], scale=1.0, radius=0.12, density=0.25, seed=1.9)
a = nt.new("ShaderNodeMath")
a.operation = "MULTIPLY"
ln.new(lines, a.inputs[0])
ln.new(rain2.outputs[0], a.inputs[1])
a2 = nt.new("ShaderNodeMath")
a2.operation = "MULTIPLY"
a2.inputs[1].default_value = 0.75
ln.new(a.outputs[0], a2.inputs[0])
em = nt.new("ShaderNodeEmission")
em.inputs["Color"].default_value = (0.62, 0.72, 0.95, 1)
em.inputs["Strength"].default_value = 1.2
tr = nt.new("ShaderNodeBsdfTransparent")
mix = nt.new("ShaderNodeMixShader")
ln.new(a2.outputs[0], mix.inputs[0])
ln.new(tr.outputs[0], mix.inputs[1])
ln.new(em.outputs[0], mix.inputs[2])
ln.new(mix.outputs[0], out.inputs["Surface"])
if hasattr(m2, "surface_render_method"):
    m2.surface_render_method = "BLENDED"
streak.data.materials.clear()
streak.data.materials.append(m2)

# ---------------------------------------------------------------------------
# 3. Đèn cây góc phòng (Moon Floor Lamp) cho mood đêm
shade = D.objects.get("Shade")
if shade:
    pts = [shade.matrix_world @ Vector(v) for v in shade.bound_box]
    c = sum(pts, Vector()) / 8
    rl = D.objects.get("LIGHT_room_lamp") or D.objects.new("LIGHT_room_lamp", D.lights.new("LIGHT_room_lamp", "POINT"))
    if rl.name not in LIGHTS.objects:
        LIGHTS.objects.link(rl)
    rl.location = c
    rl.data.color = (1.0, 0.62, 0.32)
    rl.data.shadow_soft_size = 0.35
    rl.data.use_shadow = False  # đèn nằm trong chao, để toả ra phòng
    sm = shade.data.materials[0]
    b = next(n for n in sm.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.name = "Principled BSDF"
    b.inputs["Emission Color"].default_value = (1.0, 0.66, 0.36, 1)

# ---------------------------------------------------------------------------
# 4. Công tắc + camera mặc định
n = moods.build_switch()
sc.camera = D.objects["CAM_front"]
moods.set_mood("day")
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True, relative_remap=True)
bpy.ops.file.make_paths_relative()
bpy.ops.wm.save_mainfile(compress=True)
if os.path.exists(OUT + "1"):
    os.remove(OUT + "1")
print("[03] saved", OUT, "drivers:", n)
