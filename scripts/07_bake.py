"""
07 – Bake LIGHTMAP cho web (texture gốc + ánh sáng nướng riêng). Chạy lại mỗi khi model đổi.

Chạy:
  blender -b blend/Chun_desk_v006.blend -P scripts/07_bake.py -- --out blend/Chun_desk_v007_baked.blend
          [--res 2048] [--samples 512]

Ý tưởng:  màu trên web = texture gốc (UV0, nét đầy đủ) × lightmap (UV1 "Lightmap", ánh sáng mềm)
  - Lightmap = ánh sáng khuếch tán trực tiếp + gián tiếp (không màu vật liệu), 2 bộ: ngày / đêm.
    Lưu PNG: giá trị / LM_SCALE rồi mã hoá sRGB (web nhân lại LM_SCALE).
  - Vật liệu procedural (không có ảnh màu): bake màu (albedo) 1 lần vào atlas "albedo" cùng bố cục lightmap;
    vật liệu được đánh dấu albedo_bake = 1 để web lấy màu từ atlas đó.
  - Đồ tĩnh / tương tác giữ nguyên từng object (không gộp – gộp làm hỏng UV texture gốc).
  - Không bake: lá thẻ/alpha, màn hình, kính, mưa, phong cảnh, bóng đèn, khối sương.
Atlas: shell (tường/sàn/trần), props (đồ tĩnh), desk (bàn + đồ trên bàn), misc (đồ tương tác khác).
Kết quả: blend/bake/lm_<atlas>_<day|night>.png, albedo_<atlas>.png, backdrop_<day|night>.png
"""
import argparse
import os
import sys
import time

import bpy
import numpy as np

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--out", required=True)
ap.add_argument("--res", type=int, default=0, help="ép mọi atlas về 1 cỡ (0 = theo RES bên dưới)")
ap.add_argument("--samples", type=int, default=512)  # có khử nhiễu OIDN nên 512 là đủ mịn
ap.add_argument("--albedo-samples", type=int, default=64)
ap.add_argument("--no-denoise", action="store_true")
ap.add_argument("--only", default="", help="chỉ bake các atlas này (vd: shell hoặc shell,props); atlas khác = ảnh tạm")
ap.add_argument("--dry", action="store_true", help="chỉ báo cáo vật bị lật pháp tuyến, không bake")
ap.add_argument("--uv-only", action="store_true", help="chỉ tạo UV lightmap rồi lưu file (để kiểm tra chồng UV)")
args = ap.parse_args(argv)
# độ phân giải lightmap từng atlas (vỏ phòng ánh sáng mềm, 2048 đủ)
RES = {"shell": 2048, "props": 4096, "decor": 2048, "desk": 4096, "movable": 4096, "glossy": 2048}
# đồ tĩnh có tổng diện tích bề mặt nhỏ hơn ngưỡng này -> atlas "decor" (đủ pixel cho giấy, ghim, khung tranh...)
DECOR_AREA = 3.0
ONLY = {s for s in args.only.split(",") if s}
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from denoise_util import denoise_exr  # noqa: E402
OUT = os.path.abspath(args.out)
BAKE_DIR = os.path.join(os.path.dirname(OUT), "bake")
os.makedirs(BAKE_DIR, exist_ok=True)
# Lightmap HDR trong PNG 8-bit: enc = (L / LM_SCALE) ^ (1 / LM_POW)  -> web: L = enc^LM_POW * LM_SCALE
# (giữ được vùng rất sáng quanh đèn tới 16x mà vùng tối vẫn mịn)
LM_SCALE = 16.0
LM_POW = 4.0

D = bpy.data
sc = bpy.context.scene
vl = bpy.context.view_layer
D.use_autopack = False
T0 = time.time()


def say(*a):
    print(f"[07 {time.time() - T0:6.0f}s]", *a, flush=True)


# ---------------------------------------------------------------------------
prefs = bpy.context.preferences.addons["cycles"].preferences
for dev_type in ("OPTIX", "CUDA"):
    try:
        prefs.compute_device_type = dev_type
        prefs.get_devices()
        if any(d.type == dev_type for d in prefs.devices):
            for d in prefs.devices:
                d.use = d.type == dev_type
            break
    except TypeError:
        continue
sc.render.engine = "CYCLES"
sc.cycles.device = "GPU"
sc.cycles.samples = args.samples
sc.cycles.use_adaptive_sampling = False
sc.cycles.sample_clamp_indirect = 5.0
sc.cycles.max_bounces = 6
if hasattr(sc.cycles, "use_light_tree"):
    sc.cycles.use_light_tree = True
say("device", prefs.compute_device_type)

# ---------------------------------------------------------------------------
EXCL_NAMES = {"window_backdrop", "window_glass", "window_rain_streaks", "ROOM_haze_volume", "monitor_screen",
              "ipad_screen", "tablet_active_area", "lamp_bulb"}
SHELL_NAMES = {"floor", "roof", "wall", "wall.001", "wall.002"}
_alpha_cache = {}


def image_is_cutout(img):
    if img.name not in _alpha_cache:
        cut = False
        if img.channels == 4 and img.size[0] > 0:
            px = np.empty(img.size[0] * img.size[1] * 4, np.float32)
            img.pixels.foreach_get(px)
            cut = float((px[3::4] < 0.5).mean()) > 0.02
        _alpha_cache[img.name] = cut
    return _alpha_cache[img.name]


def mat_is_cutout(m):
    if not (m and m.node_tree):
        return False
    if m.name.startswith("MAT_plant_"):
        return True
    for n in m.node_tree.nodes:
        if n.type == "BSDF_PRINCIPLED" and n.inputs["Alpha"].is_linked:
            src = n.inputs["Alpha"].links[0].from_node
            if src.type != "TEX_IMAGE" or (src.image and image_is_cutout(src.image)):
                return True
    return False


def has_alpha(obj):
    """Chỉ coi là 'vật trong suốt' (không bake) khi PHẦN LỚN mặt dùng vật liệu trong suốt.
    (radio / vỏ màn hình chỉ có vài nhãn dán trong suốt -> vẫn bake bình thường)"""
    cut = {i for i, m in enumerate(obj.data.materials) if mat_is_cutout(m)}
    if not cut:
        return False
    n = sum(1 for p in obj.data.polygons if p.material_index in cut)
    return n > 0.5 * max(1, len(obj.data.polygons))


def in_tree(obj, col):
    names = {col.name} | {c.name for c in col.children_recursive}
    return any(c.name in names for c in obj.users_collection)


DESK = D.collections["DESK"]
BOOKS = D.collections.get("BOOKS")
# Thân bàn: bake khi đã GIẤU đồ di chuyển -> mặt bàn không in bóng đen của đồ (nhấc lên không còn vết)
DESK_BODY = {"desk_table", "desk_frame", "desk_drawer_1", "desk_drawer_2", "desk_drawer_3", "desk_drawer_side"}
FORCE_BAKE = {"monitor_housing"}  # vỏ màn hình có nhãn trong suốt nhưng vẫn cần bake
# Vật giữ độ bóng (web: vật liệu PBR + phản chiếu môi trường) – Chun chọn
GLOSSY = {"monitor_housing", "monitor_bezel", "ipad", "ipad_body", "drawing_tablet", "mug", "mug_coffee", "radio",
          "radio_button", "mouse_top", "mouse_base", "mouse_wheel", "lamp"}
ATLAS = {"shell": [], "props": [], "decor": [], "desk": [], "movable": [], "glossy": []}  # glossy: atlas riêng, nét hơn


def surface_area(o):
    s = o.matrix_world.to_scale()
    return sum(p.area for p in o.data.polygons) * abs(s.x * s.y * s.z) ** (2 / 3)
skip = []
for o in sc.objects:
    if o.type != "MESH" or o.hide_render or not o.visible_get():
        continue
    # kính trong khung ảnh (Glass.00x): bake ra đen và che mất ảnh -> không bake (08 bỏ khỏi web)
    if o.name in EXCL_NAMES or o.name.startswith("Glass.") or (has_alpha(o) and o.name not in FORCE_BAKE):
        skip.append(o)
    elif o.name in SHELL_NAMES:
        ATLAS["shell"].append(o)
    elif o.name in GLOSSY:
        ATLAS["glossy"].append(o)
    elif o.name in DESK_BODY:
        ATLAS["desk"].append(o)
    elif in_tree(o, DESK) or (BOOKS and in_tree(o, BOOKS)):
        ATLAS["movable"].append(o)
    elif surface_area(o) < DECOR_AREA:
        ATLAS["decor"].append(o)  # đồ tĩnh nhỏ: giấy, ghim, khung tranh, chậu, đèn cây...
    else:
        ATLAS["props"].append(o)  # đồ tĩnh lớn + ghế + khung cửa + bảng ghim
for o in sc.objects:
    if o.name in GLOSSY:
        o["glossy"] = 1
say({k: len(v) for k, v in ATLAS.items()}, "skip", len(skip))
say("skip:", [o.name for o in skip])


def select_only(objs, active):
    for o in vl.objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    vl.objects.active = active


def ctx(active, objs):
    return bpy.context.temp_override(active_object=active, object=active, selected_objects=objs,
                                     selected_editable_objects=objs)


# Vật liệu: mỗi atlas 1 bản sao (node ảnh bake là active node của vật liệu)
def base_color_is_procedural(m):
    """Cần bake màu (albedo) ra atlas khi Base Color KHÔNG phải 'một ảnh nối thẳng':
    procedural, hoặc màu trộn (vd. thân radio = màu vàng trộn ảnh nhãn dán).
    Màu phẳng (không nối gì) -> không cần, glTF giữ được."""
    if not (m and m.node_tree):
        return False
    b = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if not b or not b.inputs["Base Color"].is_linked:
        return False
    n = b.inputs["Base Color"].links[0].from_node
    while n.type == "REROUTE" and n.inputs[0].is_linked:
        n = n.inputs[0].links[0].from_node
    return n.type != "TEX_IMAGE"


def fallback_material():
    m = D.materials.get("__LM_FALLBACK") or D.materials.new("__LM_FALLBACK")
    m.use_nodes = True
    b = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if b:
        b.inputs["Base Color"].default_value = (0.6, 0.6, 0.6, 1)
    return m


for gname, objs in ATLAS.items():
    copies = {}
    for o in objs:
        if o.data.users > 1:
            o.data = o.data.copy()
        # object không có vật liệu / ô trống -> vật liệu xám (bake cần ảnh đích trên mọi vật liệu)
        if not o.material_slots:
            o.data.materials.append(fallback_material())
        for slot in o.material_slots:
            if slot.material is None:
                slot.material = fallback_material()
        for slot in o.material_slots:
            src = slot.material
            if not src:
                continue
            key = (src.name, bool(o.get("glossy")))
            if key not in copies:
                m = src.copy()
                m.name = f"{src.name}__{gname}" + ("__gloss" if key[1] else "")
                m["albedo_bake"] = 1 if base_color_is_procedural(src) else 0
                m["lm_atlas"] = gname
                if key[1]:
                    # web: vật liệu PBR có phản chiếu; lấy độ nhám/kim loại từ Principled gốc
                    b = next((n for n in src.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
                    rough = b.inputs["Roughness"].default_value if b and not b.inputs["Roughness"].is_linked else 0.35
                    metal = b.inputs["Metallic"].default_value if b and not b.inputs["Metallic"].is_linked else 0.0
                    m["glossy"] = 1
                    m["roughness"] = float(min(rough, 0.6))
                    m["metallic"] = float(metal)
                copies[key] = m
            slot.material = copies[key]
    say(gname, "materials:", len(copies), "procedural:", sum(int(m["albedo_bake"]) for m in copies.values()))


# ---------------------------------------------------------------------------
# UV1 "Lightmap": mật độ điểm ảnh đều giữa các vật (phím bàn phím không còn bé tí)
def unwrap_one(o, margin=0.01):
    """UV lightmap cho 1 vật: smart project + xếp đảo trong ô 0..1 của riêng nó (không chồng trong vật)."""
    for x in vl.objects:
        x.select_set(False)
    o.select_set(True)
    vl.objects.active = o
    with ctx(o, [o]):
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=margin, area_weight=0.0, correct_aspect=True,
                                 scale_to_bounds=False)
        bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method="FRACTION", margin=margin,
                                shape_method="AABB")
        bpy.ops.object.mode_set(mode="OBJECT")


def shelf_pack(sizes, gap):
    """Xếp các ô vuông (cạnh = sizes) vào 1x1. Trả về vị trí (x, y) hoặc None nếu không vừa."""
    order = sorted(range(len(sizes)), key=lambda i: -sizes[i])
    pos = [None] * len(sizes)
    x = y = row_h = 0.0
    for i in order:
        s = sizes[i]
        if x + s > 1.0:
            x, y, row_h = 0.0, y + row_h + gap, 0.0
        if y + s > 1.0:
            return None
        pos[i] = (x, y)
        x += s + gap
        row_h = max(row_h, s)
    return pos


def make_lightmap_uv(objs, margin, res):
    """Mỗi vật 1 ô vuông, cạnh tỉ lệ căn bậc hai diện tích thật (mật độ pixel đều), tối thiểu MIN_PX pixel.
    Script tự xếp các ô -> không bao giờ chồng UV giữa các vật."""
    MIN_PX = 24
    for o in objs:
        uvs = o.data.uv_layers
        if len(uvs) == 0:
            uvs.new(name="UVMap")  # giữ chỗ UV0 để Lightmap luôn là UV thứ 2
        render = next((u for u in uvs if u.active_render), uvs[0])
        render.active_render = True
        lm = uvs.get("Lightmap") or uvs.new(name="Lightmap")
        uvs.active = lm
        o["lm_atlas"] = ATLAS_OF[o.name]
        unwrap_one(o)
    areas = [max(surface_area(o), 1e-6) for o in objs]
    gap = 6.0 / res  # ~6 px giữa các ô (đủ chỗ cho margin bake)
    lo, hi = 0.0, 1.0 / max(np.sqrt(max(areas)), 1e-6)
    best = None
    for _ in range(40):  # tìm hệ số lớn nhất mà vẫn xếp vừa
        k = (lo + hi) / 2 if best else hi
        sizes = [max(np.sqrt(a) * k, MIN_PX / res) for a in areas]
        pos = shelf_pack(sizes, gap)
        if pos:
            best, lo = (k, sizes, pos), k
            if hi - lo < 1e-4 * hi:
                break
            hi = hi * 2 if k == hi else hi
        else:
            hi = k
    if not best:  # quá nhiều vật: ép kích thước tối thiểu
        sizes = [1.0 / np.ceil(np.sqrt(len(objs)))] * len(objs)
        best = (0, sizes, shelf_pack([s - gap for s in sizes], gap))
    _, sizes, pos = best
    for o, s, (px, py) in zip(objs, sizes, pos):
        uv = np.empty(len(o.data.loops) * 2, np.float32)
        o.data.uv_layers["Lightmap"].data.foreach_get("uv", uv)
        uv = uv.reshape(-1, 2)
        lo_, hi_ = uv.min(0), uv.max(0)
        span = max(float((hi_ - lo_).max()), 1e-6)
        uv = (uv - lo_) / span * s + [px, py]
        o.data.uv_layers["Lightmap"].data.foreach_set("uv", uv.ravel())
    used = sum(s * s for s in sizes)
    say(f"  packed {len(objs)} objects, atlas fill {used * 100:.0f}%")


ATLAS_OF = {o.name: g for g, objs in ATLAS.items() for o in objs}

# Kim loại (cột đèn cây, nút radio, chân giường...) không có ánh sáng khuếch tán -> lightmap ra đen.
# Lúc bake coi mọi vật liệu là KHÔNG kim loại / không trong suốt (giá trị gốc đã lưu ở m["metallic"] cho web).
n_metal = 0
for objs in ATLAS.values():
    for o in objs:
        for slot in o.material_slots:
            m = slot.material
            if not (m and m.node_tree) or m.get("__diffuse_only"):
                continue
            for b in [n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"]:
                for name in ("Metallic", "Transmission Weight"):
                    s = b.inputs[name]
                    if s.is_linked:
                        for l in list(s.links):
                            m.node_tree.links.remove(l)
                    if s.default_value > 0:
                        n_metal += 1
                    s.default_value = 0.0
            m["__diffuse_only"] = 1
say("metal/transmission -> diffuse for bake:", n_metal)

# Mặt phẳng mỏng (giấy, nhãn...) có mặt chính quay vào tường/bảng -> bake ra đen.
# Kiểm tra bằng tia: bắn từ mặt giấy theo pháp tuyến, nếu đâm vào vật ngay sau lưng (≤ 0.25) thì lật lại.
from mathutils import Vector  # noqa: E402
dg = bpy.context.evaluated_depsgraph_get()
n_flip = 0
for objs in ATLAS.values():
    for o in objs:
        me = o.data
        if not me.polygons or len(me.polygons) > 400:
            continue
        ns = [p.normal * p.area for p in me.polygons]
        avg = sum(ns, Vector())
        area = sum(p.area for p in me.polygons)
        if area <= 0 or avg.length / area < 0.7:  # không phẳng (giấy hơi cong vẫn tính là phẳng)
            continue
        if area > 2.0:  # mặt phẳng lớn (sàn, tường) không phải giấy/nhãn
            continue
        wn = (o.matrix_world.to_3x3() @ avg).normalized()
        centre = o.matrix_world @ (sum((v.co for v in me.vertices), Vector()) / len(me.vertices))
        # giấy cách bảng vài mm, thảm cách sàn vài cm -> tia ngắn 6cm
        hit_front, *_ = sc.ray_cast(dg, centre + wn * 0.003, wn, distance=0.06)
        hit_back, *_ = sc.ray_cast(dg, centre - wn * 0.003, -wn, distance=0.06)
        if hit_front and not hit_back:
            me.flip_normals()
            n_flip += 1
            say("  flipped planar:", o.name)
say("flipped planar objects:", n_flip)
if args.dry:
    say("dry run – dừng, không bake")
    sys.exit(0)
for gname, objs in ATLAS.items():
    if objs:
        make_lightmap_uv(objs, 0.003, args.res or RES.get(gname, 2048))
        say("lightmap UV:", gname, len(objs))
if args.uv_only:
    bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True)
    say("uv-only – saved", OUT)
    sys.exit(0)

# ---------------------------------------------------------------------------
for o in skip:
    if o.name == "ROOM_haze_volume":
        o.hide_render = True
bk = sc.render.bake
bk.margin = 8
bk.margin_type = "EXTEND"
bk.use_clear = True
bk.target = "IMAGE_TEXTURES"

LM = {}


def set_target(objs, img):
    for o in objs:
        for slot in o.material_slots:
            m = slot.material
            if not m:
                continue
            n = m.node_tree.nodes.get("__BAKE_TARGET") or m.node_tree.nodes.new("ShaderNodeTexImage")
            n.name = "__BAKE_TARGET"
            n.image = img
            m.node_tree.nodes.active = n


def save_encoded(img, path, kind):
    """float linear -> PNG 8-bit.
    light : (L / LM_SCALE) ^ (1/LM_POW)   (HDR, web giải mã ngược)
    albedo: mã hoá sRGB thường"""
    w, h = img.size
    px = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(px)
    px = px.reshape(-1, 4)
    if kind == "light":
        rgb = np.power(np.clip(px[:, :3] / LM_SCALE, 0, 1), 1 / LM_POW)
    else:
        rgb = np.clip(px[:, :3], 0, 1)
        rgb = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * np.power(rgb, 1 / 2.4) - 0.055)
    px[:, :3] = rgb
    px[:, 3] = 1
    out = D.images.new("__save", w, h, alpha=False)
    out.pixels.foreach_set(px.ravel())
    out.filepath_raw = path
    out.file_format = "PNG"
    out.save()
    D.images.remove(out)


def bake(gname, objs, kind, mood=None):
    tag = f"lm_{gname}_{mood}" if kind == "light" else f"albedo_{gname}"
    res = args.res or RES.get(gname, 2048)
    img = D.images.new(tag, res, res, alpha=False, float_buffer=True)
    set_target(objs, img)
    select_only(objs, objs[0])
    passes = {"DIRECT", "INDIRECT"} if kind == "light" else {"COLOR"}
    sc.cycles.samples = args.samples if kind == "light" else args.albedo_samples
    with ctx(objs[0], objs):
        bpy.ops.object.bake(type="DIFFUSE", pass_filter=passes, margin=8, use_clear=True)
    exr = os.path.join(BAKE_DIR, tag + ".exr")
    if kind == "light" and not args.no_denoise:
        raw = os.path.join(BAKE_DIR, tag + "_raw.exr")
        img.filepath_raw = raw
        img.file_format = "OPEN_EXR"
        img.save()
        denoise_exr(raw, exr)  # OpenImageDenoise
        D.images.remove(img)
        img = D.images.load(exr, check_existing=False)
        img.name = tag
    else:
        img.filepath_raw = exr
        img.file_format = "OPEN_EXR"
        img.save()
    save_encoded(img, os.path.join(BAKE_DIR, tag + ".png"), kind)
    say("baked", tag, res, "px")
    return img


def placeholder(gname, kind, mood=None):
    """Atlas chưa bake ở bước này: ảnh phẳng (ánh sáng trung tính / màu trắng) để web vẫn chạy."""
    tag = f"lm_{gname}_{mood}" if kind == "light" else f"albedo_{gname}"
    img = D.images.new(tag, 16, 16, alpha=False, float_buffer=True)
    v = (0.35 if mood == "day" else 0.12) if kind == "light" else 0.8
    img.pixels.foreach_set(np.tile(np.array([v, v, v, 1.0], np.float32), 16 * 16))
    img.filepath_raw = os.path.join(BAKE_DIR, tag + ".exr")
    img.file_format = "OPEN_EXR"
    img.save()
    save_encoded(img, os.path.join(BAKE_DIR, tag + ".png"), kind)
    say("placeholder", tag)
    return img


def do_bake(gname):
    return not ONLY or gname in ONLY


MOVABLE = ATLAS["movable"]
ALB = {}
for gname, objs in ATLAS.items():
    if objs:
        ALB[gname] = bake(gname, objs, "albedo") if do_bake(gname) else placeholder(gname, "albedo")
for mood, val in (("day", 0.0), ("night", 1.0)):
    sc["night"] = val
    sc.frame_set(sc.frame_current)
    for gname, objs in ATLAS.items():
        if not objs:
            continue
        if not do_bake(gname):
            LM[(gname, mood)] = placeholder(gname, "light", mood)
            continue
        # bàn: giấu đồ di chuyển để không in bóng của chúng lên mặt bàn
        hidden = (MOVABLE + [o for o in ATLAS["glossy"] if in_tree(o, DESK)]) if gname == "desk" else []
        for o in hidden:
            o.hide_render = True
        LM[(gname, mood)] = bake(gname, objs, "light", mood)
        for o in hidden:
            o.hide_render = False

# ---------------------------------------------------------------------------
# Phong cảnh ngoài cửa -> 2 ảnh (đã áp màu hiển thị như Blender)
bd = D.objects["window_backdrop"]
sc.render.image_settings.file_format = "PNG"
for mood, val in (("day", 0.0), ("night", 1.0)):
    sc["night"] = val
    sc.frame_set(sc.frame_current)
    img = D.images.new(f"BAKE_backdrop_{mood}", 2048, 1092, alpha=False, float_buffer=True)
    m = bd.material_slots[0].material
    n = m.node_tree.nodes.get("__BAKE_TARGET") or m.node_tree.nodes.new("ShaderNodeTexImage")
    n.name = "__BAKE_TARGET"
    n.image = img
    m.node_tree.nodes.active = n
    bd.data.uv_layers.active = bd.data.uv_layers[0]
    select_only([bd], bd)
    with ctx(bd, [bd]):
        bpy.ops.object.bake(type="EMIT", margin=2, use_clear=True)
    img.save_render(os.path.join(BAKE_DIR, f"backdrop_{mood}.png"), scene=sc)
    m.node_tree.nodes.remove(n)
    say("baked backdrop", mood)

# ---------------------------------------------------------------------------
# Xem trước trong Blender = đúng công thức web: Emission( màu gốc × lightmap(ngày↔đêm) )
def preview_material(m, gname):
    nt = m.node_tree
    b = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL" and n.is_active_output), None)
    if not b or not out:
        return
    uv = nt.nodes.new("ShaderNodeUVMap")
    uv.uv_map = "Lightmap"
    t = {}
    for mood in ("day", "night"):
        tn = nt.nodes.new("ShaderNodeTexImage")
        tn.image = LM[(gname, mood)]
        nt.links.new(uv.outputs[0], tn.inputs["Vector"])
        t[mood] = tn
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    rg = [s for s in mix.inputs if s.type == "RGBA"]
    nt.links.new(t["day"].outputs["Color"], rg[0])
    nt.links.new(t["night"].outputs["Color"], rg[1])
    fc = mix.inputs["Factor"].driver_add("default_value")
    var = fc.driver.variables.new()
    var.name, var.type = "s", "SINGLE_PROP"
    var.targets[0].id_type, var.targets[0].id, var.targets[0].data_path = "SCENE", sc, '["night"]'
    fc.driver.expression = "s"
    mul = nt.nodes.new("ShaderNodeMix")
    mul.data_type = "RGBA"
    mul.blend_type = "MULTIPLY"
    mul.inputs["Factor"].default_value = 1.0
    mr = [s for s in mul.inputs if s.type == "RGBA"]
    bc = b.inputs["Base Color"]
    if bc.is_linked:
        nt.links.new(bc.links[0].from_socket, mr[0])
    else:
        mr[0].default_value = bc.default_value
    nt.links.new(next(s for s in mix.outputs if s.type == "RGBA"), mr[1])
    em = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(next(s for s in mul.outputs if s.type == "RGBA"), em.inputs["Color"])
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    n = nt.nodes.get("__BAKE_TARGET")
    if n:
        nt.nodes.remove(n)


done = set()
for gname, objs in ATLAS.items():
    for o in objs:
        for slot in o.material_slots:
            if slot.material and slot.material.name not in done:
                preview_material(slot.material, gname)
                done.add(slot.material.name)
for img in list(LM.values()) + list(ALB.values()):
    img.source = "FILE"
    img.reload()

sc["night"] = 0.0
sc.frame_set(sc.frame_current)
sc.render.engine = "BLENDER_EEVEE"
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True, relative_remap=True)
bpy.ops.file.make_paths_relative()
bpy.ops.wm.save_mainfile(compress=True)
if os.path.exists(OUT + "1"):
    os.remove(OUT + "1")
say("saved", OUT)
