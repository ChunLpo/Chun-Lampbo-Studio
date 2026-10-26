"""
04 – Các phương án mood để Chun chọn (chỉ render góc chính diện CAM_front, có đánh số).

Chạy:
  blender -b blend/Chun_desk_v003.blend -P scripts/04_mood_options.py -- --out renders/v004_mood [--only 1,4] [--res 1280]
  (thêm --save blend/Chun_desk_v004.blend để lưu file có phong cảnh mới + đèn trần)

Làm gì:
  - Xoá ảnh tạm ngoài cửa sổ, thay bằng PHONG CẢNH PROCEDURAL (trời + mây + 3 lớp đồi + hàng cây,
    đèn nhà xa ban đêm), màu theo từng phương án.
  - Thêm LIGHT_ceiling_soft: đèn vùng lớn, dịu trên trần để phòng không bị đen (dùng cho mood mưa).
  - Mỗi phương án = 1 bộ đèn + màu trời + grade màu (Compositor: bloom, lift/gamma/gain, độ bão hoà).
Phương án 1–3: NGÀY. 4–6: MƯA (chiều mưa → chạng vạng mưa → đêm mưa).
Ghi chú: script tắt driver công tắc ngày/đêm trong phiên render này (file v003 không bị đổi).
"""
import argparse
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--out", required=True)
ap.add_argument("--only", default="")
ap.add_argument("--res", type=int, default=1280)
ap.add_argument("--samples", type=int, default=64)
ap.add_argument("--save", default="")
args = ap.parse_args(argv)

D = bpy.data
sc = bpy.context.scene
D.use_autopack = False

# ---------------------------------------------------------------------------
# PHƯƠNG ÁN
# sky: màu trời ngoài cửa sổ   |   light: đèn   |   grade: chỉnh màu cuối
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mood_presets import OPTIONS  # noqa: E402


# ---------------------------------------------------------------------------
def clear_drivers():
    ids = list(D.lights) + list(D.scenes) + [m.node_tree for m in D.materials if m.node_tree] + \
        [w.node_tree for w in D.worlds if w.node_tree]
    for idb in ids:
        ad = getattr(idb, "animation_data", None)
        if ad:
            for fc in list(ad.drivers):
                ad.drivers.remove(fc)


# ---------- backdrop: procedural landscape --------------------------------
class NB:
    """Tiện ích dựng node gọn."""

    def __init__(self, nt):
        self.nt, self.n, self.l = nt, nt.nodes, nt.links

    def link(self, a, b):
        self.l.new(a, b)

    def math(self, op, a, b=None, clamp=False):
        m = self.n.new("ShaderNodeMath")
        m.operation = op
        m.use_clamp = clamp
        for i, v in enumerate((a, b)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                m.inputs[i].default_value = v
            else:
                self.link(v, m.inputs[i])
        return m.outputs[0]

    def rgb(self, name, val=(1, 1, 1)):
        c = self.n.new("ShaderNodeRGB")
        c.name = c.label = name
        c.outputs[0].default_value = (*val, 1)
        return c.outputs[0]

    def value(self, name, v=0.0):
        c = self.n.new("ShaderNodeValue")
        c.name = c.label = name
        c.outputs[0].default_value = v
        return c.outputs[0]

    def mix(self, fac, a, b, blend="MIX"):
        m = self.n.new("ShaderNodeMix")
        m.data_type = "RGBA"
        m.blend_type = blend
        sock = [s for s in m.inputs if s.type == "RGBA"]
        if isinstance(fac, (int, float)):
            m.inputs["Factor"].default_value = fac
        else:
            self.link(fac, m.inputs["Factor"])
        self.link(a, sock[0])
        self.link(b, sock[1])
        return next(s for s in m.outputs if s.type == "RGBA")

    def smooth(self, v, f0, f1):
        mr = self.n.new("ShaderNodeMapRange")
        mr.interpolation_type = "SMOOTHSTEP"
        mr.inputs["From Min"].default_value = f0
        mr.inputs["From Max"].default_value = f1
        self.link(v, mr.inputs["Value"])
        return mr.outputs[0]

    def noise1d(self, x, scale, seed, detail=2.0):
        t = self.n.new("ShaderNodeTexNoise")
        t.noise_dimensions = "1D"
        t.inputs["Detail"].default_value = detail
        t.inputs["Roughness"].default_value = 0.5
        self.link(self.math("ADD", self.math("MULTIPLY", x, scale), seed), t.inputs["W"])
        return t.outputs["Fac"]


def build_backdrop():
    obj = D.objects["window_backdrop"]
    m = D.materials.get("MAT_backdrop_land") or D.materials.new("MAT_backdrop_land")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    b = NB(nt)
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    b.link(geo.outputs["Position"], sep.inputs[0])
    X, Z = sep.outputs["X"], sep.outputs["Z"]

    # trời: dải màu dọc + quầng sáng mặt trời + mây
    t = b.smooth(Z, 3.0, 7.5)
    sky = b.mix(t, b.rgb("BD_horizon"), b.rgb("BD_top"))
    gx, gz, gr = b.value("BD_glow_x", 4.5), b.value("BD_glow_z", 4.3), b.value("BD_glow_r", 3.0)
    dx = b.math("SUBTRACT", X, gx)
    dz = b.math("MULTIPLY", b.math("SUBTRACT", Z, gz), 1.4)
    dist = b.math("SQRT", b.math("ADD", b.math("MULTIPLY", dx, dx), b.math("MULTIPLY", dz, dz)))
    g = b.math("POWER", b.math("SUBTRACT", 1.0, b.math("DIVIDE", dist, gr), clamp=True), 2.0)
    sky = b.mix(g, sky, b.rgb("BD_glow"), blend="ADD")
    cv = nt.nodes.new("ShaderNodeCombineXYZ")
    b.link(b.math("MULTIPLY", X, 0.16), cv.inputs["X"])
    b.link(b.math("MULTIPLY", Z, 0.5), cv.inputs["Y"])
    cn = nt.nodes.new("ShaderNodeTexNoise")
    cn.inputs["Scale"].default_value = 1.3
    cn.inputs["Detail"].default_value = 5.0
    cn.inputs["Roughness"].default_value = 0.55
    b.link(cv.outputs[0], cn.inputs["Vector"])
    cmask = b.math("MULTIPLY", b.smooth(cn.outputs["Fac"], 0.48, 0.70), b.value("BD_cloud_amt", 0.5))
    cmask = b.math("MULTIPLY", cmask, b.smooth(Z, 3.4, 4.6))
    col = b.mix(cmask, sky, b.rgb("BD_cloud"))

    def layer(col, base, amp, scale, seed, color_name, edge=0.035, crowns=None):
        ridge = b.math("ADD", base, b.math("MULTIPLY", b.math("SUBTRACT", b.noise1d(X, scale, seed), 0.5), amp * 2))
        if crowns:
            freq, h = crowns
            vor = nt.nodes.new("ShaderNodeTexVoronoi")
            vor.voronoi_dimensions = "1D"
            b.link(b.math("MULTIPLY", X, freq), vor.inputs["W"])
            # tán cây tròn: sqrt(1 - (2d)^2)
            d2 = b.math("POWER", b.math("MULTIPLY", vor.outputs["Distance"], 2.0), 2.0)
            crown = b.math("SQRT", b.math("SUBTRACT", 1.0, d2, clamp=True))
            rs = nt.nodes.new("ShaderNodeSeparateColor")
            b.link(vor.outputs["Color"], rs.inputs[0])
            hh = b.math("ADD", 0.35, b.math("MULTIPLY", rs.outputs[0], 0.65))
            ridge = b.math("ADD", ridge, b.math("MULTIPLY", b.math("MULTIPLY", crown, hh), h))
        mask = b.smooth(b.math("SUBTRACT", Z, ridge), edge, -edge)
        lc = b.rgb(color_name)
        # sáng hơn chút ở đỉnh đồi (rim nhẹ) + biến thiên kiểu vẽ tay
        rim = b.smooth(b.math("SUBTRACT", ridge, Z), 0.0, 0.35)
        lc2 = b.mix(b.math("MULTIPLY", b.math("SUBTRACT", 1.0, rim), 0.25), lc, b.rgb(color_name + "_rim", (1, 1, 1)),
                    blend="SCREEN")
        return b.mix(mask, col, lc2), mask

    col, _ = layer(col, 3.95, 0.45, 0.22, 11.0, "BD_far")
    col, mid_mask = layer(col, 3.40, 0.35, 0.42, 23.0, "BD_mid")
    # đèn nhà xa trên đồi giữa (ban đêm)
    lv = nt.nodes.new("ShaderNodeTexVoronoi")
    lv.inputs["Scale"].default_value = 2.2
    lcv = nt.nodes.new("ShaderNodeCombineXYZ")
    b.link(X, lcv.inputs["X"])
    b.link(b.math("MULTIPLY", Z, 2.2), lcv.inputs["Y"])
    b.link(lcv.outputs[0], lv.inputs["Vector"])
    dots = b.smooth(lv.outputs["Distance"], 0.06, 0.02)
    rsep = nt.nodes.new("ShaderNodeSeparateColor")
    b.link(lv.outputs["Color"], rsep.inputs[0])
    dots = b.math("MULTIPLY", dots, b.math("GREATER_THAN", rsep.outputs[0], 0.72))
    dots = b.math("MULTIPLY", b.math("MULTIPLY", dots, mid_mask), b.value("BD_lights", 0.0))
    dots = b.math("MULTIPLY", dots, b.smooth(Z, 2.6, 3.0))
    col = b.mix(dots, col, b.rgb("BD_light_col", (1.0, 0.62, 0.30)), blend="ADD")
    col, near_mask = layer(col, 2.85, 0.22, 0.75, 37.0, "BD_near")
    col, _ = layer(col, 2.45, 0.10, 1.2, 51.0, "BD_trees", edge=0.02, crowns=(0.85, 0.26))
    # kết cấu giấy/vẽ tay nhẹ
    pn = nt.nodes.new("ShaderNodeTexNoise")
    pn.inputs["Scale"].default_value = 6.0
    pn.inputs["Detail"].default_value = 3.0
    b.link(geo.outputs["Position"], pn.inputs["Vector"])
    col = b.mix(0.08, col, pn.outputs["Color"], blend="OVERLAY")
    em = nt.nodes.new("ShaderNodeEmission")
    b.link(col, em.inputs["Color"])
    b.link(b.value("BD_strength", 1.0), em.inputs["Strength"])
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    b.link(em.outputs[0], out.inputs["Surface"])
    obj.data.materials.clear()
    obj.data.materials.append(m)
    return m


def srgb2lin(v):
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in v)


def set_backdrop(m, s):
    """Màu phong cảnh ghi theo sRGB (như Figma) -> đổi sang linear cho Blender."""
    nd = m.node_tree.nodes

    def c(name, v):
        nd[name].outputs[0].default_value = (*srgb2lin(v), 1)

    def v(name, x):
        nd[name].outputs[0].default_value = x

    c("BD_top", s["top"]); c("BD_horizon", s["horizon"]); c("BD_cloud", s["cloud"]); c("BD_glow", s["glow"])
    v("BD_cloud_amt", s["cloud_amt"]); v("BD_glow_x", s["glow_pos"][0]); v("BD_glow_z", s["glow_pos"][1])
    v("BD_glow_r", s["glow_r"]); v("BD_lights", s["lights"]); v("BD_strength", s["strength"])
    for k in ("far", "mid", "near", "trees"):
        c(f"BD_{k}", s[k])
        # rim = màu lớp sáng hơn, ngả về màu chân trời
        rim = tuple(min(1.0, 0.5 * a + 0.5 * h) for a, h in zip(s[k], s["horizon"]))
        c(f"BD_{k}_rim", rim)


# ---------- sương trong phòng (khối volume) + kính mưa không khúc xạ ------------
def build_room_haze():
    import bmesh
    me = D.meshes.get("ROOM_haze_volume") or D.meshes.new("ROOM_haze_volume")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:  # hộp bao trong phòng, dừng ở mặt tường sau (y=1.1)
        v.co.x = -8.0 if v.co.x < 0 else 10.0
        v.co.y = -8.0 if v.co.y < 0 else 1.1
        v.co.z = 0.02 if v.co.z < 0 else 7.95
    bm.to_mesh(me)
    bm.free()
    o = D.objects.get("ROOM_haze_volume")
    if o is None:
        o = D.objects.new("ROOM_haze_volume", me)
        D.collections["ROOM"].objects.link(o)
    m = D.materials.get("MAT_room_haze") or D.materials.new("MAT_room_haze")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    vs = nt.nodes.new("ShaderNodeVolumeScatter")
    vs.name = "HAZE"
    vs.inputs["Anisotropy"].default_value = 0.55
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(vs.outputs[0], out.inputs["Volume"])
    o.data.materials.clear()
    o.data.materials.append(m)
    # tắt sương ở World
    sc.world.node_tree.nodes["MOOD_haze"].inputs["Density"].default_value = 0.0
    return m


def drops_height(b, coord, scale, radius, density, seed):
    nt = b.nt
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = scale
    off = nt.nodes.new("ShaderNodeVectorMath")
    off.operation = "ADD"
    off.inputs[1].default_value = (seed, seed * 0.37, seed * 1.7)
    b.link(coord, off.inputs[0])
    b.link(off.outputs[0], vor.inputs["Vector"])
    body = b.smooth(vor.outputs["Distance"], radius, radius * 0.35)
    rs = nt.nodes.new("ShaderNodeSeparateColor")
    b.link(vor.outputs["Color"], rs.inputs[0])
    return b.math("MULTIPLY", body, b.math("GREATER_THAN", rs.outputs[0], 1.0 - density))


def build_glass():
    m = D.materials["MAT_window_rain"]
    nt = m.node_tree
    nt.nodes.clear()
    b = NB(nt)
    rain = b.value("RAIN_amount", 0.0)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    b.link(tc.outputs["Object"], sep.inputs[0])
    flat = nt.nodes.new("ShaderNodeCombineXYZ")
    b.link(sep.outputs["X"], flat.inputs["X"])
    b.link(sep.outputs["Z"], flat.inputs["Y"])
    big = drops_height(b, flat.outputs[0], 5.0, 0.30, 0.55, 0.0)
    small = drops_height(b, flat.outputs[0], 14.0, 0.28, 0.6, 3.3)
    st = nt.nodes.new("ShaderNodeVectorMath")
    st.operation = "MULTIPLY"
    st.inputs[1].default_value = (9.0, 0.6, 1.0)
    b.link(flat.outputs[0], st.inputs[0])
    trail = b.math("MULTIPLY", drops_height(b, st.outputs[0], 1.0, 0.22, 0.35, 7.1), 0.6)
    drop = b.math("MULTIPLY", b.math("MAXIMUM", b.math("MAXIMUM", big, small), trail), rain)
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Distance"].default_value = 0.03
    b.link(drop, bump.inputs["Height"])
    # hạt mưa: hơi tối/lạnh ở thân + bắt sáng phản chiếu ở mép
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    tcol = b.mix(b.math("MULTIPLY", drop, 0.45), b.rgb("GL_clear", (1, 1, 1)), b.rgb("GL_drop", (0.55, 0.62, 0.72)))
    b.link(tcol, tr.inputs["Color"])
    gl = nt.nodes.new("ShaderNodeBsdfGlossy")
    gl.inputs["Roughness"].default_value = 0.05
    b.link(bump.outputs["Normal"], gl.inputs["Normal"])
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.35
    b.link(bump.outputs["Normal"], lw.inputs["Normal"])
    fac = b.math("MULTIPLY", b.math("ADD", b.math("MULTIPLY", lw.outputs["Fresnel"], 0.5),
                                      b.math("MULTIPLY", drop, 0.35)), b.math("ADD", 0.15, b.math("MULTIPLY", rain, 0.85)),
                 clamp=True)
    mix = nt.nodes.new("ShaderNodeMixShader")
    b.link(fac, mix.inputs[0])
    b.link(tr.outputs[0], mix.inputs[1])
    b.link(gl.outputs[0], mix.inputs[2])
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    b.link(mix.outputs[0], out.inputs["Surface"])
    if hasattr(m, "surface_render_method"):
        m.surface_render_method = "BLENDED"


# ---------- compositor -------------------------------------------------------
def build_comp():
    tree = D.node_groups.get("COMP_mood") or D.node_groups.new("COMP_mood", "CompositorNodeTree")
    tree.nodes.clear()
    if not any(getattr(s, "in_out", "") == "OUTPUT" for s in tree.interface.items_tree):
        tree.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    n, l = tree.nodes, tree.links
    rl = n.new("CompositorNodeRLayers")
    gl = n.new("CompositorNodeGlare")
    gl.name = "GLARE"
    gl.inputs["Type"].default_value = "Bloom"
    gl.inputs["Threshold"].default_value = 0.85
    gl.inputs["Size"].default_value = 0.65
    cb = n.new("CompositorNodeColorBalance")
    cb.name = "GRADE"
    hs = n.new("CompositorNodeHueSat")
    hs.name = "SAT"
    em = n.new("CompositorNodeEllipseMask")
    em.inputs["Size"].default_value = (0.95, 0.9)
    bl = n.new("CompositorNodeBlur")
    next(s for s in bl.inputs if s.name == "Size").default_value = (300, 300)
    mx = n.new("ShaderNodeMix")
    mx.data_type = "RGBA"
    mx.blend_type = "MULTIPLY"
    mx.inputs["Factor"].default_value = 0.3
    out = n.new("NodeGroupOutput")
    l.new(rl.outputs["Image"], gl.inputs["Image"])
    l.new(gl.outputs["Image"], cb.inputs["Image"])
    l.new(cb.outputs[0], hs.inputs["Image"])
    l.new(em.outputs[0], bl.inputs["Image"])
    a = [s for s in mx.inputs if s.type == "RGBA"]
    l.new(hs.outputs[0], a[0])
    l.new(bl.outputs[0], a[1])
    l.new(next(s for s in mx.outputs if s.type == "RGBA"), out.inputs[0])
    sc.compositing_node_group = tree
    return tree


def set_grade(tree, g):
    cb = tree.nodes["GRADE"]
    for key in ("lift", "gamma", "gain"):
        sock = next(s for s in cb.inputs if s.name == key.capitalize() and s.type == "RGBA")
        sock.default_value = (*g[key], 1)
    tree.nodes["SAT"].inputs["Saturation"].default_value = g["sat"]
    tree.nodes["GLARE"].inputs["Strength"].default_value = g["bloom"]
    sc.view_settings.look = g["look"]


# ---------- lights --------------------------------------------------------------
def ensure_ceiling():
    o = D.objects.get("LIGHT_ceiling_soft")
    if o is None:
        o = D.objects.new("LIGHT_ceiling_soft", D.lights.new("LIGHT_ceiling_soft", "AREA"))
        D.collections["LIGHTS"].objects.link(o)
    o.data.shape = "RECTANGLE"
    o.data.size, o.data.size_y = 12.0, 8.0
    o.location = (0.5, -3.5, 7.8)
    o.rotation_euler = (0, 0, 0)  # chiếu xuống
    o.data.volume_factor = 0.0
    o.data.shadow_soft_size = 0
    return o


def apply_option(o, bd_mat, comp):
    L = lambda n: D.objects[n].data  # noqa: E731
    s = o["sun"]
    el, az = math.radians(s["el"]), math.radians(s["az"])
    d = Vector((math.cos(el) * math.cos(az), -abs(math.cos(el) * math.sin(az)), -math.sin(el)))
    D.objects["LIGHT_sun"].rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    L("LIGHT_sun").color, L("LIGHT_sun").energy, L("LIGHT_sun").angle = s["color"], s["strength"], math.radians(s["angle"])
    p = o["patch"]
    L("LIGHT_sun_patch").color, L("LIGHT_sun_patch").energy = p["color"], p["power"]
    L("LIGHT_sun_patch").shadow_soft_size = p["soft"]
    # nguồn vệt nắng: lệch phải ngoài cửa sổ -> nắng chéo qua mặt bàn, bóng đổ dài về phía camera
    pp, pt = Vector(p.get("pos", (6.5, 4.0, 6.8))), Vector(p.get("target", (-0.5, -0.3, 2.5)))
    D.objects["LIGHT_sun_patch"].location = pp
    D.objects["LIGHT_sun_patch"].rotation_euler = (pt - pp).to_track_quat("-Z", "Y").to_euler()
    for name, key in (("LIGHT_window", "window"), ("LIGHT_ceiling_soft", "ceiling"), ("LIGHT_fill_cool", "fill")):
        L(name).color, L(name).energy = o[key]["color"], o[key]["power"]
    wn = sc.world.node_tree.nodes
    wn["Background"].inputs[0].default_value = (*o["world"]["color"], 1)
    wn["Background"].inputs[1].default_value = o["world"]["strength"]
    wn["MOOD_haze"].inputs["Density"].default_value = 0.0
    D.materials["MAT_room_haze"].node_tree.nodes["HAZE"].inputs["Density"].default_value = o["haze"]
    lp = L("LIGHT_desk_lamp")
    lp.use_temperature, lp.temperature, lp.energy = True, o["lamp"]["k"], o["lamp"]["power"]
    L("LIGHT_desk_lamp_glow").energy = o["lamp"]["glow"]
    D.materials["MON_screen_emit"].node_tree.nodes["Emission"].inputs[1].default_value = o["monitor"][0]
    L("LIGHT_monitor").energy = o["monitor"][1]
    L("LIGHT_room_lamp").energy = o["room"][0]
    D.materials["Material.010"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = o["room"][1]
    for mat in ("MAT_window_rain", "MAT_rain_streaks"):
        D.materials[mat].node_tree.nodes["RAIN_amount"].outputs[0].default_value = o["rain"]
    sc.view_settings.exposure = o["exposure"]
    set_backdrop(bd_mat, o["sky"])
    set_grade(comp, o["grade"])


# ---------- number label (7-seg) ----------------------------------------------
SEG = {"0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc",
       "7": "abc", "8": "abcdefg", "9": "abcfgd"}


def draw_label(px, text, H, W):
    """px: (H, W, 4) ảnh (gốc dưới-trái). Vẽ ô số ở góc trên-trái."""
    s = max(2, W // 160)            # độ dày nét
    dw, dh = 7 * s, 12 * s          # kích thước 1 chữ số
    pad = 3 * s
    bw = len(text) * (dw + 2 * s) + 2 * pad
    bh = dh + 2 * pad
    x0, y0 = 2 * pad, H - 2 * pad - bh
    px[y0:y0 + bh, x0:x0 + bw, :3] = px[y0:y0 + bh, x0:x0 + bw, :3] * 0.25
    for i, ch in enumerate(text):
        cx = x0 + pad + i * (dw + 2 * s)
        cy = y0 + pad  # đáy chữ (ảnh lật dọc)
        segs = {
            "a": (cx, cy + dh - s, dw, s), "d": (cx, cy, dw, s), "g": (cx, cy + dh // 2 - s // 2, dw, s),
            "f": (cx, cy + dh // 2, s, dh // 2), "b": (cx + dw - s, cy + dh // 2, s, dh // 2),
            "e": (cx, cy, s, dh // 2), "c": (cx + dw - s, cy, s, dh // 2),
        }
        for k in SEG[ch]:
            x, y, w, h = segs[k]
            px[y:y + h, x:x + w, :3] = 1.0


# ---------------------------------------------------------------------------
clear_drivers()
bd_mat = build_backdrop()
old = D.materials.get("Material")  # ảnh tạm ngoài cửa sổ
if old and old.users == 0:
    D.materials.remove(old)
ensure_ceiling()
build_room_haze()
build_glass()
comp = build_comp()

# sương chỉ trong phòng (không phủ trắng phong cảnh ngoài cửa, cách camera ~16.6)
if hasattr(sc.eevee, "use_volume_custom_range"):
    sc.eevee.use_volume_custom_range = True
sc.eevee.volumetric_start = 0.1
sc.eevee.volumetric_end = 13.5
# kính mưa: bớt nhám để vẫn thấy dáng đồi/cây ngoài trời
for n in D.materials["MAT_window_rain"].node_tree.nodes:
    if n.type == "MAP_RANGE" and abs(n.inputs["To Max"].default_value - 0.10) < 1e-4:
        n.inputs["To Max"].default_value = 0.03
r = sc.render
r.engine = "BLENDER_EEVEE"
sc.eevee.taa_render_samples = args.samples
r.resolution_x, r.resolution_y, r.resolution_percentage = args.res, round(args.res * 9 / 16), 100
r.image_settings.file_format = "JPEG"
r.image_settings.quality = 90
r.use_compositing = True
sc.camera = D.objects["CAM_front"]

only = [int(x) for x in args.only.split(",") if x] or list(OPTIONS)
outs = []
for k in only:
    o = OPTIONS[k]
    apply_option(o, bd_mat, comp)
    path = os.path.abspath(f"{args.out}_{k:02d}.jpg")
    r.filepath = path
    bpy.ops.render.render(write_still=True)
    im = D.images.load(path)
    W, H = im.size
    px = np.empty(W * H * 4, np.float32)
    im.pixels.foreach_get(px)
    px = px.reshape(H, W, 4)
    draw_label(px, str(k), H, W)
    im.pixels.foreach_set(px.ravel())
    im.filepath_raw = path
    im.file_format = "JPEG"
    im.save()
    outs.append((k, px.copy(), W, H))
    D.images.remove(im)
    print("WROTE", path, "|", o["name"])

# tấm tổng 3 cột (hàng 1 = ngày, hàng 2 = mưa)
if len(outs) > 1:
    tw, th, pad = args.res // 2, round(args.res * 9 / 16) // 2, 8
    cols = 3
    rows = math.ceil(len(outs) / cols)
    SH, SW = rows * (th + pad) + pad, cols * (tw + pad) + pad
    sheet = np.full((SH, SW, 4), 0.07, np.float32)
    sheet[..., 3] = 1
    for i, (k, px, W, H) in enumerate(outs):
        tmp = D.images.new("tmp", W, H, alpha=True, float_buffer=True)
        tmp.pixels.foreach_set(px.ravel())
        tmp.scale(tw, th)
        small = np.empty(tw * th * 4, np.float32)
        tmp.pixels.foreach_get(small)
        D.images.remove(tmp)
        rr, cc = divmod(i, cols)
        y0 = SH - (rr + 1) * (th + pad)
        x0 = pad + cc * (tw + pad)
        sheet[y0:y0 + th, x0:x0 + tw] = small.reshape(th, tw, 4)
    img = D.images.new("SHEET", SW, SH, alpha=False)
    img.pixels.foreach_set(sheet.ravel())
    img.filepath_raw = os.path.abspath(f"{args.out}_SHEET.jpg")
    img.file_format = "JPEG"
    img.save()
    print("WROTE", img.filepath_raw)

if args.save:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(args.save), compress=True, relative_remap=True)
    if os.path.exists(os.path.abspath(args.save) + "1"):
        os.remove(os.path.abspath(args.save) + "1")
    print("SAVED", args.save)
