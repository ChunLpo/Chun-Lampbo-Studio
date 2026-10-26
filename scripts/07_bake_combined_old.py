"""
07 – Bake ánh sáng cho web (chạy lại mỗi khi model thay đổi).

Chạy:
  blender -b blend/Chun_desk_v006.blend -P scripts/07_bake.py -- --out blend/Chun_desk_v007_baked.blend
          [--res 2048] [--samples 256]        (bản cuối: --res 4096 --samples 1024)

Làm gì:
  A5  Gộp đồ tĩnh thành vài mesh: STATIC_shell (tường/sàn/trần), STATIC_props (đồ trang trí không tương tác).
      Đồ tương tác (INTERACTIVE/...) giữ nguyên từng object + tên (web cần click/di chuyển).
  A6  UV thứ 2 "Lightmap" không chồng lấn, mỗi nhóm 1 atlas.
  A4  Bake COMBINED (diffuse trực tiếp + gián tiếp + phát sáng, không glossy) cho 2 mood (công tắc night = 0 / 1)
      -> vật liệu procedural được "nướng" luôn vào ảnh, web không còn mất màu.
  B12 Phong cảnh ngoài cửa -> 2 ảnh ngày/đêm.
Kết quả: blend/bake/<nhóm>_<day|night>.png (đã áp AgX như trong Blender, web hiển thị thẳng)
         + .exr (linear, dự phòng). File .blend xem trước: vật liệu baked, công tắc night trộn 2 ảnh.
Không bake: lá thẻ/alpha, màn hình, kính, mưa, phong cảnh, bóng đèn, khối sương.
"""
import argparse
import os
import sys
import time

import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--out", required=True)
ap.add_argument("--res", type=int, default=2048)
ap.add_argument("--samples", type=int, default=256)
args = ap.parse_args(argv)
OUT = os.path.abspath(args.out)
BAKE_DIR = os.path.join(os.path.dirname(OUT), "bake")
os.makedirs(BAKE_DIR, exist_ok=True)

D = bpy.data
sc = bpy.context.scene
vl = bpy.context.view_layer
D.use_autopack = False
T0 = time.time()


def say(*a):
    print(f"[07 {time.time() - T0:6.0f}s]", *a, flush=True)


# ---------------------------------------------------------------------------
# GPU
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
# Phân nhóm
EXCL_NAMES = {"window_backdrop", "window_glass", "window_rain_streaks", "ROOM_haze_volume", "monitor_screen",
              "ipad_screen", "tablet_active_area", "lamp_bulb"}
SHELL_NAMES = {"floor", "roof", "wall", "wall.001", "wall.002"}


def in_tree(obj, root_col):
    cols = {root_col.name} | {c.name for c in root_col.children_recursive}
    return any(c.name in cols for c in obj.users_collection)


_alpha_cache = {}


def image_is_cutout(img):
    """Ảnh có vùng trong suốt thật (lá thẻ) hay chỉ có kênh alpha đầy?"""
    if img.name not in _alpha_cache:
        cut = False
        if img.channels == 4 and img.size[0] > 0:
            import numpy as np
            px = np.empty(img.size[0] * img.size[1] * 4, np.float32)
            img.pixels.foreach_get(px)
            cut = float((px[3::4] < 0.5).mean()) > 0.02
        _alpha_cache[img.name] = cut
    return _alpha_cache[img.name]


def has_alpha(obj):
    for m in obj.data.materials:
        if not (m and m.node_tree):
            continue
        if m.name.startswith("MAT_plant_"):
            return True
        for n in m.node_tree.nodes:
            if n.type == "BSDF_PRINCIPLED" and n.inputs["Alpha"].is_linked:
                src = n.inputs["Alpha"].links[0].from_node
                if src.type != "TEX_IMAGE" or (src.image and image_is_cutout(src.image)):
                    return True
    return False


INTER = D.collections["INTERACTIVE"]
groups = {"shell": [], "props": [], "inter": [], "skip": []}
for o in sc.objects:
    if o.type != "MESH" or o.hide_render or not o.visible_get():
        continue
    if o.name in EXCL_NAMES or has_alpha(o):
        groups["skip"].append(o)
    elif o.name in SHELL_NAMES:
        groups["shell"].append(o)
    elif in_tree(o, INTER):
        groups["inter"].append(o)
    else:
        groups["props"].append(o)
say({k: len(v) for k, v in groups.items()})
say("skip:", [o.name for o in groups["skip"]])


def ctx(active, objs):
    return bpy.context.temp_override(active_object=active, object=active, selected_objects=objs,
                                     selected_editable_objects=objs)


def select_only(objs, active):
    for o in vl.objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    vl.objects.active = active


# ---------------------------------------------------------------------------
# A5. Gộp đồ tĩnh (mỗi nhóm 1 mesh). Vật liệu riêng từng mesh -> copy để không đụng nhóm khác.
def join_group(objs, name):
    for o in objs:
        if o.data.users > 1:
            o.data = o.data.copy()
        for c in list(o.children):  # con còn lại (vd. lá thẻ) giữ vị trí thế giới
            mw = c.matrix_world.copy()
            c.parent = None
            c.matrix_world = mw
        if o.parent and o.parent not in objs:
            mw = o.matrix_world.copy()
            o.parent = None
            o.matrix_world = mw
    vl.update()
    active = max(objs, key=lambda o: len(o.data.polygons))
    select_only(objs, active)
    with ctx(active, objs):
        bpy.ops.object.join()
    active.name = name
    active.data.name = name
    mw = active.matrix_world.copy()
    active.parent = None
    active.matrix_world = mw
    return active


shell = join_group(groups["shell"], "STATIC_shell")
props = join_group(groups["props"], "STATIC_props")
say("joined: shell", len(shell.data.polygons), "faces | props", len(props.data.polygons), "faces")
ATLAS = {"shell": [shell], "props": [props], "inter": groups["inter"]}

# Mỗi vật liệu chỉ thuộc 1 atlas (node ảnh bake là "active node" của vật liệu)
for gname, objs in ATLAS.items():
    for o in objs:
        for slot in o.material_slots:
            if slot.material:
                m = slot.material.copy()
                m.name = f"{slot.material.name}__{gname}"
                slot.material = m

# ---------------------------------------------------------------------------
# A6. UV "Lightmap"
def make_lightmap_uv(objs, margin):
    for o in objs:
        uvs = o.data.uv_layers
        lm = uvs.get("Lightmap") or uvs.new(name="Lightmap")
        uvs.active = lm  # bake + smart_project dùng UV đang active
    select_only(objs, objs[0])
    with ctx(objs[0], objs):
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=margin, area_weight=0.0, correct_aspect=True,
                                 scale_to_bounds=False)
        bpy.ops.uv.pack_islands(udim_source="CLOSEST_UDIM", rotate=True, margin_method="FRACTION", margin=margin)
        bpy.ops.object.mode_set(mode="OBJECT")


for gname, objs in ATLAS.items():
    make_lightmap_uv(objs, 0.004 if gname != "inter" else 0.006)
    say("lightmap UV:", gname, len(objs), "objects")

# ---------------------------------------------------------------------------
# A4. Bake 2 mood
for o in groups["skip"]:
    if o.name in ("ROOM_haze_volume",):
        o.hide_render = True  # sương không bake (web làm bằng hiệu ứng)
bk = sc.render.bake
bk.use_pass_direct = True
bk.use_pass_indirect = True
bk.use_pass_diffuse = True
bk.use_pass_glossy = False
bk.use_pass_transmission = False
bk.use_pass_emit = True
bk.margin = 8
bk.margin_type = "EXTEND"
bk.use_clear = True
bk.target = "IMAGE_TEXTURES"

BAKED = {}  # (gname, mood) -> image


def bake_group(gname, objs, mood):
    img = D.images.new(f"BAKE_{gname}_{mood}", args.res, args.res, alpha=False, float_buffer=True)
    nodes = []
    for o in objs:
        for slot in o.material_slots:
            m = slot.material
            if not m:
                continue
            m.use_nodes = True
            n = m.node_tree.nodes.get("__BAKE_TARGET") or m.node_tree.nodes.new("ShaderNodeTexImage")
            n.name = "__BAKE_TARGET"
            n.image = img
            m.node_tree.nodes.active = n
            nodes.append(n)
    select_only(objs, objs[0])
    with ctx(objs[0], objs):
        bpy.ops.object.bake(type="COMBINED", margin=8, use_clear=True)
    BAKED[(gname, mood)] = img
    base = os.path.join(BAKE_DIR, f"{gname}_{mood}")
    img.filepath_raw = base + ".exr"
    img.file_format = "OPEN_EXR"
    img.save()
    img.save_render(base + ".png", scene=sc)  # áp AgX + phơi sáng của mood -> giống Blender
    say("baked", gname, mood)


for mood, val in (("day", 0.0), ("night", 1.0)):
    sc["night"] = val
    sc.frame_set(sc.frame_current)
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_depth = "8"
    for gname, objs in ATLAS.items():
        bake_group(gname, objs, mood)

# ---------------------------------------------------------------------------
# B12. Phong cảnh ngoài cửa -> 2 ảnh
bd = D.objects["window_backdrop"]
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
# Thay vật liệu bằng vật liệu baked (xem trước = giống web): Emission(mix ngày/đêm theo công tắc)
for gname, objs in ATLAS.items():
    mat = D.materials.new(f"BAKED_{gname}")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    uv = nt.nodes.new("ShaderNodeUVMap")
    uv.uv_map = "Lightmap"
    tex = {}
    for mood in ("day", "night"):
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = BAKED[(gname, mood)]
        nt.links.new(uv.outputs[0], t.inputs["Vector"])
        tex[mood] = t
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    nt.links.new(tex["day"].outputs["Color"], [s for s in mix.inputs if s.type == "RGBA"][0])
    nt.links.new(tex["night"].outputs["Color"], [s for s in mix.inputs if s.type == "RGBA"][1])
    fc = mix.inputs["Factor"].driver_add("default_value")
    var = fc.driver.variables.new()
    var.name, var.type = "s", "SINGLE_PROP"
    var.targets[0].id_type, var.targets[0].id, var.targets[0].data_path = "SCENE", sc, '["night"]'
    fc.driver.expression = "s"
    em = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(next(s for s in mix.outputs if s.type == "RGBA"), em.inputs["Color"])
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    for o in objs:
        o.data.materials.clear()
        o.data.materials.append(mat)
        o["bake_group"] = gname  # web đọc: atlas nào
# ảnh baked trỏ tới file .exr (linear) để xem trước đúng màu
for img in BAKED.values():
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
