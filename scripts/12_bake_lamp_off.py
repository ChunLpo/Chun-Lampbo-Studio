"""Bake ÁNH SÁNG RIÊNG của đèn bàn (mọi nguồn sáng khác tắt) – 1 bộ lightmap nhỏ dùng chung ngày + đêm.
Web: đèn tắt = lightmap hiện có − k × ánh sáng đèn   (k = 1 ban đêm, = tỉ lệ công suất đèn ban ngày)
-> không cần bake lại cả phòng, web chỉ nặng thêm vài MB.

Chạy:  blender -b blend/Chun_desk_v008_final.blend -P scripts/12_bake_lamp_off.py -- [--samples 256] [--only desk]
Ghi:   blend/bake/lm_<atlas>_lamp.png (+ .exr) -> chép sang web/textures/bake/ ; in ra hệ số ngày (LAMP.dayK)
File .blend KHÔNG được lưu (chỉ đọc).
"""
import argparse
import os
import shutil
import sys
import time

import bpy
import numpy as np

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--samples", type=int, default=1024)  # nhiều mẫu -> hết lốm đốm (tường, giấy ghim)
ap.add_argument("--only", default="")
args = ap.parse_args(argv)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_memo = os.path.join(ROOT, "cloud_path.txt")   # thư mục tài nguyên (OneDrive: blend, refs, renders) – scripts/link_cloud.ps1
CLOUD = open(_memo, encoding="utf-8-sig").read().strip() if os.path.exists(_memo) else ROOT
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from denoise_util import denoise_exr  # noqa: E402

BAKE_DIR = os.path.join(CLOUD, "blend", "bake")
WEB_DIR = os.path.join(ROOT, "web", "textures", "bake")
# ánh sáng đèn mềm -> độ phân giải thấp là đủ; mặt bàn cao hơn để mép vũng sáng không nhoè
RES = {"shell": 1024, "props": 1024, "decor": 2048, "desk": 2048, "movable": 1024, "glossy": 1024}  # decor (giấy ghim...) nhiều mảnh nhỏ -> 2048
LM_SCALE, LM_POW = 16.0, 4.0
LAMP_LIGHTS = ("LIGHT_desk_lamp", "LIGHT_desk_lamp_glow")
KEEP_MESH = {"lamp_bulb"}  # bóng đèn phát sáng = một phần ánh sáng đèn
ONLY = {s for s in args.only.split(",") if s}
D = bpy.data
sc = bpy.context.scene
vl = bpy.context.view_layer
D.use_autopack = False
T0 = time.time()


def say(*a):
    print(f"[12 {time.time() - T0:6.0f}s]", *a, flush=True)


# ---------------------------------------------------------------- GPU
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

# ---------------------------------------------------------------- khôi phục vật liệu gốc (07 đã nối Emission xem trước)
SHADERS = {"BSDF_PRINCIPLED", "MIX_SHADER", "ADD_SHADER", "BSDF_DIFFUSE", "BSDF_TRANSLUCENT", "EMISSION"}
fixed = 0
for m in D.materials:
    if "__" not in m.name or not m.node_tree:
        continue
    nt = m.node_tree
    out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL" and n.is_active_output), None)
    if not out or not out.inputs["Surface"].is_linked:
        continue
    cur = out.inputs["Surface"].links[0].from_node
    if cur.type != "EMISSION" or not cur.inputs["Color"].is_linked:
        continue
    dangling = [n for n in nt.nodes if n.type in SHADERS and n is not cur and not any(o.is_linked for o in n.outputs)]
    if not dangling:
        continue
    src = next((n for n in dangling if n.type == "MIX_SHADER"), None) or next(
        (n for n in dangling if n.type == "BSDF_PRINCIPLED"), dangling[0])
    nt.links.new(src.outputs[0], out.inputs["Surface"])
    fixed += 1
say("khôi phục vật liệu:", fixed)

# ---------------------------------------------------------------- công suất đèn ngày / đêm (driver theo scene["night"])
# (driver chỉ được tính lúc render -> đọc .energy trong script không đúng; tính thẳng từ công thức driver)
def lamp_energy(s):
    out = {}
    for n in LAMP_LIGHTS:
        d = D.objects[n].data
        f = next((f for f in (d.animation_data.drivers if d.animation_data else []) if f.data_path == "energy"), None)
        out[n] = float(eval(f.driver.expression, {"__builtins__": {}}, {f.driver.variables[0].name: s})) if f else d.energy
    return out


E_day = lamp_energy(0.0)
E_night = lamp_energy(1.0)
spot = LAMP_LIGHTS[0]
day_k = E_day[spot] / max(E_night[spot], 1e-6)
say("công suất đèn ngày", E_day, "đêm", E_night, "-> LAMP.dayK =", round(day_k, 4))

# ---------------------------------------------------------------- chỉ để lại đèn bàn (cấu hình ban đêm)
for o in D.objects:
    if o.type == "LIGHT":
        if o.data.animation_data:
            for f in o.data.animation_data.drivers:
                f.mute = True
        if o.name not in LAMP_LIGHTS:
            o.data.energy = 0.0
for n, e in E_night.items():
    D.objects[n].data.energy = e
black = D.worlds.new("__black")
black.use_nodes = False
black.color = (0, 0, 0)
sc.world = black  # trời / môi trường = đen


def emissive(o):
    for s in o.material_slots:
        m = s.material
        if not (m and m.node_tree):
            continue
        out = next((n for n in m.node_tree.nodes if n.type == "OUTPUT_MATERIAL" and n.is_active_output), None)
        if out and out.inputs["Surface"].is_linked and out.inputs["Surface"].links[0].from_node.type == "EMISSION":
            return True
        for n in m.node_tree.nodes:
            if n.type == "BSDF_PRINCIPLED" and n.inputs["Emission Strength"].default_value > 0 and (
                    n.inputs["Emission Color"].is_linked or any(n.inputs["Emission Color"].default_value[:3])):
                return True
    return False


# màn hình, iPad, phong cảnh ngoài cửa... đang phát sáng -> giấu khi bake (trừ bóng đèn bàn)
FORCE_OFF = {"monitor_screen", "ipad_screen", "tablet_active_area", "window_backdrop", "window_glass", "window_rain_streaks"}
off_mesh = [o for o in sc.objects if o.type == "MESH" and not o.hide_render and o.name not in KEEP_MESH
            and (o.name in FORCE_OFF or ("Lightmap" not in o.data.uv_layers and emissive(o)))]
for o in off_mesh:
    o.hide_render = True
say("giấu vật phát sáng:", [o.name for o in off_mesh])

# ---------------------------------------------------------------- nhóm atlas theo tên vật liệu "<tên>__<atlas>"
ATLAS = {k: [] for k in RES}
for o in sc.objects:
    if o.type != "MESH" or o.hide_render or not o.visible_get() or "Lightmap" not in o.data.uv_layers:
        continue
    a = next((s.material.name.split("__")[1] for s in o.material_slots if s.material and "__" in s.material.name), None)
    if a in ATLAS:
        ATLAS[a].append(o)
        o.data.uv_layers.active = o.data.uv_layers["Lightmap"]
say({k: len(v) for k, v in ATLAS.items()})


def in_tree(obj, col):
    names = {col.name} | {c.name for c in col.children_recursive}
    return any(c.name in names for c in obj.users_collection)


DESK = D.collections["DESK"]


def save_encoded(img, path):
    w, h = img.size
    px = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(px)
    px = px.reshape(-1, 4)
    px[:, :3] = np.power(np.clip(px[:, :3] / LM_SCALE, 0, 1), 1 / LM_POW)
    px[:, 3] = 1
    out = D.images.new("__save", w, h, alpha=False)
    out.pixels.foreach_set(px.ravel())
    out.filepath_raw = path
    out.file_format = "PNG"
    out.save()
    D.images.remove(out)


def bake(gname, objs, tag):
    res = RES[gname]
    img = D.images.new(tag, res, res, alpha=False, float_buffer=True)
    for o in objs:
        for slot in o.material_slots:
            m = slot.material
            if not m:
                continue
            n = m.node_tree.nodes.get("__BAKE_TARGET") or m.node_tree.nodes.new("ShaderNodeTexImage")
            n.name = "__BAKE_TARGET"
            n.image = img
            m.node_tree.nodes.active = n
    for o in vl.objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    vl.objects.active = objs[0]
    with bpy.context.temp_override(active_object=objs[0], object=objs[0], selected_objects=objs, selected_editable_objects=objs):
        bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, margin=4, use_clear=True)
    raw = os.path.join(BAKE_DIR, tag + "_raw.exr")
    exr = os.path.join(BAKE_DIR, tag + ".exr")
    img.filepath_raw = raw
    img.file_format = "OPEN_EXR"
    img.save()
    denoise_exr(raw, exr)
    D.images.remove(img)
    img = D.images.load(exr, check_existing=False)
    png = os.path.join(BAKE_DIR, tag + ".png")
    save_encoded(img, png)
    D.images.remove(img)
    shutil.copy2(png, os.path.join(WEB_DIR, tag + ".png"))
    say("baked", tag, res, "px")


MOVABLE = ATLAS["movable"]
for gname, objs in ATLAS.items():
    if not objs or (ONLY and gname not in ONLY):
        continue
    hidden = (MOVABLE + [o for o in ATLAS["glossy"] if in_tree(o, DESK)]) if gname == "desk" else []
    for o in hidden:
        o.hide_render = True
    bake(gname, objs, f"lm_{gname}_lamp")
    for o in hidden:
        o.hide_render = False
say("xong – LAMP.dayK =", round(day_k, 4), "(không lưu .blend)")
