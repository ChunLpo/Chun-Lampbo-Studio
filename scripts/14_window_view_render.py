"""Render khung cảnh ngoài cửa sổ từ window_view.blend của Chun – cách rẻ nhất: vài ảnh panorama mờ, ít mẫu.

Mỗi mood render 1 panorama (equirect, có cả trời) từ vị trí Camera.001:
  day        : giữ nguyên đèn + trời của Chun (2 đèn mặt trời trong "Day", world "Dramatic Twilight Sunset Landscape")
  night      : tắt "Day", trời "Night" rất tối, kính cửa sổ toà nhà (Material.004) sáng đèn ngẫu nhiên,
               đèn đường nhỏ ở đỉnh cột light_pole (phạm vi sáng hẹp)
  night_off  : như night nhưng tắt đèn -> lớp đèn = night - night_off (web cho đèn "thở" nhẹ)
Không lưu đè window_view.blend. World "Night" lấy từ refs/Window/render/night_world_src.blend nếu file không có.

Chạy:  blender -b window_view.blend -P scripts/14_window_view_render.py -- [--preview] [--samples 16] [--width 3072]
Ghi:   web/textures/window/city_day.jpg, city_night.jpg, city_night_lights.jpg, window.json
"""
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
opt = lambda k, d: type(d)(argv[argv.index(k) + 1]) if k in argv else d
PREVIEW = "--preview" in argv
SAMPLES = opt("--samples", 8 if PREVIEW else 16)
WIDTH = opt("--width", 1024 if PREVIEW else 3072)
NIGHT_SKY = opt("--night-sky", 0.06)        # trời đêm (x độ sáng world Night của Chun)
STREET_W = opt("--street", 25.0)            # công suất đèn đường (nhỏ = phạm vi sáng hẹp)
WINDOW_ON = opt("--windows-on", 0.55)       # tỉ lệ cửa sổ sáng đèn
WINDOW_EM = opt("--window-em", 2.2)         # độ sáng kính cửa sổ
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_memo = os.path.join(ROOT, "cloud_path.txt")   # thư mục tài nguyên (OneDrive: blend, refs, renders) – scripts/link_cloud.ps1
CLOUD = open(_memo, encoding="utf-8-sig").read().strip() if os.path.exists(_memo) else ROOT
RAW = os.path.join(CLOUD, "refs", "Window", "render")
WEB = os.path.join(ROOT, "web", "textures", "window")
os.makedirs(RAW, exist_ok=True); os.makedirs(WEB, exist_ok=True)

D = bpy.data
sc = bpy.context.scene
ORIG_ASPECT = sc.render.resolution_x / sc.render.resolution_y

# ---------------- render ----------------
prefs = bpy.context.preferences.addons["cycles"].preferences
for t in ("OPTIX", "CUDA"):
    try:
        prefs.compute_device_type = t; prefs.get_devices()
        if any(d.type == t for d in prefs.devices):
            for d in prefs.devices: d.use = d.type == t
            break
    except TypeError:
        continue
sc.render.engine = "CYCLES"
sc.cycles.device = "GPU"
sc.cycles.samples = SAMPLES
sc.cycles.use_adaptive_sampling = True
sc.cycles.use_denoising = True
sc.cycles.sample_clamp_indirect = 5.0
sc.cycles.max_bounces = 4
sc.render.resolution_x, sc.render.resolution_y = WIDTH, WIDTH // 2
sc.render.resolution_percentage = 100
sc.render.film_transparent = False
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGB"

# ---------------- camera panorama tại Camera.001, giữ thăng bằng ----------------
src = D.objects["Camera.001"]
fwd = src.matrix_world.to_quaternion() @ Vector((0, 0, -1))
yaw = math.atan2(fwd.y, fwd.x)
PITCH_DEG = math.degrees(math.asin(max(-1, min(1, fwd.z))))
HFOV_DEG = math.degrees(2 * math.atan(src.data.sensor_width / 2 / src.data.lens))
cd = D.cameras.new("pano_cam")
cd.type = "PANO"
try:
    cd.panorama_type = "EQUIRECTANGULAR"
except AttributeError:
    cd.cycles.panorama_type = "EQUIRECTANGULAR"
cd.clip_start, cd.clip_end = 0.1, 3000
cam = D.objects.new("pano_cam", cd)
sc.collection.objects.link(cam)
cam.location = src.matrix_world.translation
cam.rotation_euler = (math.pi / 2, 0, yaw - math.pi / 2)
sc.camera = cam

# ---------------- trời ----------------
day_world = sc.world
night_world = D.worlds.get("Night")
if not night_world:
    # dựng lại trời đêm của Chun từ HDRI "galactic-night-horizon" (BlenderKit) – cùng xoay 142° như bản cũ
    import glob
    hdr = glob.glob(os.path.expanduser(r"~\blenderkit_data\hdrs\galactic-night-h*\*.exr"))
    night_world = D.worlds.new("Night"); night_world.use_nodes = True
    nt_w = night_world.node_tree
    bg = next(n for n in nt_w.nodes if n.type == "BACKGROUND")
    bg.inputs["Strength"].default_value = 3.8
    if hdr:
        env = nt_w.nodes.new("ShaderNodeTexEnvironment"); env.image = D.images.load(hdr[0])
        tc = nt_w.nodes.new("ShaderNodeTexCoord"); mp = nt_w.nodes.new("ShaderNodeMapping")
        mp.inputs["Rotation"].default_value[2] = 2.4836
        nt_w.links.new(tc.outputs["Generated"], mp.inputs["Vector"]); nt_w.links.new(mp.outputs[0], env.inputs["Vector"])
        nt_w.links.new(env.outputs[0], bg.inputs["Color"])
    else:
        bg.inputs["Color"].default_value = (0.01, 0.015, 0.04, 1)
for n in night_world.node_tree.nodes:
    if n.type == "BACKGROUND":
        n.inputs["Strength"].default_value *= NIGHT_SKY
print("[14] worlds day:", day_world.name, "night:", night_world.name)

# ---------------- đèn ----------------
day_col = D.collections.get("Day")
win = D.materials.get("Material.004")   # kính cửa sổ các toà nhà
wb = next(n for n in win.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
# sáng ngẫu nhiên theo từng toà nhà: Object Info Random > ngưỡng -> phát sáng ấm (lệch màu nhẹ)
nt = win.node_tree
oi = nt.nodes.new("ShaderNodeObjectInfo")
gt = nt.nodes.new("ShaderNodeMath"); gt.operation = "GREATER_THAN"; gt.inputs[1].default_value = 1 - WINDOW_ON
mul = nt.nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"
nt.links.new(oi.outputs["Random"], gt.inputs[0])
nt.links.new(gt.outputs[0], mul.inputs[0])
ramp = nt.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].color = (1.0, 0.62, 0.32, 1)   # cam ấm
ramp.color_ramp.elements[1].color = (1.0, 0.82, 0.55, 1)   # vàng nhạt
nt.links.new(oi.outputs["Random"], ramp.inputs[0])
nt.links.new(ramp.outputs[0], wb.inputs["Emission Color"])
nt.links.new(mul.outputs[0], wb.inputs["Emission Strength"])

street = []
bulb = D.materials.new("street_bulb"); bulb.use_nodes = True
bb = next(n for n in bulb.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
bb.inputs["Base Color"].default_value = (1, 0.75, 0.45, 1)
bb.inputs["Emission Color"].default_value = (1, 0.7, 0.4, 1)
bb.inputs["Emission Strength"].default_value = 12
for o in list(sc.objects):
    if o.type != "MESH" or not o.name.startswith("light_pole"):
        continue
    cs = [o.matrix_world @ Vector(c) for c in o.bound_box]
    top = max(c.z for c in cs); cx = sum(c.x for c in cs) / 8; cy = sum(c.y for c in cs) / 8
    ld = D.lights.new("street_light", "SPOT")       # đèn rọi xuống -> vùng sáng hẹp dưới chân cột
    ld.energy = STREET_W; ld.color = (1.0, 0.7, 0.4); ld.spot_size = math.radians(70); ld.spot_blend = 0.6
    ld.shadow_soft_size = 0.3
    lo = D.objects.new("street_light", ld); lo.location = (cx, cy, top - 0.3)   # spot mặc định rọi -Z (xuống)
    sc.collection.objects.link(lo)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.15, location=(cx, cy, top - 0.22), segments=10, ring_count=6)
    s = bpy.context.active_object; s.data.materials.append(bulb)
    street += [lo, s]
print("[14] street lights", len(street) // 2)


def set_mood(mood, lights_on=True):
    day = mood == "day"
    if day_col:
        for o in day_col.objects: o.hide_render = not day
    mul.inputs[1].default_value = WINDOW_EM if (not day and lights_on) else 0.0
    for o in street: o.hide_render = day or not lights_on
    sc.world = day_world if day else night_world


def render(name):
    sc.render.filepath = os.path.join(RAW, f"{name}.png")
    bpy.ops.render.render(write_still=True)
    print("[14] rendered", sc.render.filepath)


set_mood("day"); render("pano_day")
set_mood("night", True); render("pano_night")
set_mood("night", False); render("pano_night_off")

# ---------------- xuất cho web ----------------
def load(name):
    im = D.images.load(os.path.join(RAW, name)); w, h = im.size
    a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); D.images.remove(im)
    return a.reshape(h, w, 4)[..., :3]


def save(arr, name, quality=80):
    h, w, _ = arr.shape
    im = D.images.new(name, w, h)
    im.pixels.foreach_set(np.concatenate([np.clip(arr, 0, 1), np.ones((h, w, 1))], axis=2).astype(np.float32).ravel())
    im.filepath_raw = os.path.join(WEB, name); im.file_format = "JPEG"
    sc.render.image_settings.quality = quality
    im.save(); D.images.remove(im)
    print("[14] web", name)


day, night, off = load("pano_day.png"), load("pano_night.png"), load("pano_night_off.png")
save(day, "city_day.jpg"); save(night, "city_night.jpg")
lights = np.clip(night - off, 0, None)
k = max(1e-3, float(np.percentile(lights.max(axis=2), 99.8)))
save(lights / k, "city_night_lights.jpg")
meta = {"vTop": 0.0, "pitchDeg": float(PITCH_DEG), "hfovDeg": float(HFOV_DEG), "aspect": float(ORIG_ASPECT), "lightsScale": k}
with open(os.path.join(WEB, "window.json"), "w") as f: json.dump(meta, f, indent=2)
print("[14] meta", meta)
print("[14] xong (không lưu .blend)")
