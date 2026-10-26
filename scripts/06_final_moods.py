"""
06 – Gắn mood đã chốt vào CÔNG TẮC ngày/đêm.
  Ngày = phương án 2 (Nắng xiên rõ khối), Đêm = phương án 6 (Đêm mưa mơ màng, nền ngoài cửa tối hơn chút).

Chạy:
  blender -b blend/Chun_desk_v005.blend -P scripts/06_final_moods.py -- --out blend/Chun_desk_v006.blend

Công tắc: Scene > Custom Properties > "night" (0 = Ngày, 1 = Đêm). Mọi đèn, phong cảnh, sương, mưa,
grade màu và nút gạt trên tường (switch_rocker) đều nối driver vào công tắc này.
Chỉnh mood: sửa scripts/mood_presets.py (phương án 2 và 6) rồi chạy lại script này.
"""
import argparse
import copy
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mood_presets import OPTIONS  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--out", required=True)
ap.add_argument("--night-sky", type=float, default=0.78, help="hệ số tối nền đêm (1 = như phương án 6)")
args = ap.parse_args(argv)
OUT = os.path.abspath(args.out)

D = bpy.data
sc = bpy.context.scene
SWITCH = "night"

DAY = copy.deepcopy(OPTIONS[2])
NIGHT = copy.deepcopy(OPTIONS[6])
k = args.night_sky
for key in ("top", "horizon", "cloud", "far", "mid", "near", "trees"):
    NIGHT["sky"][key] = tuple(c * k for c in NIGHT["sky"][key])


def lin(c):
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def rim(s, key):
    return tuple(min(1.0, 0.5 * a + 0.5 * h) for a, h in zip(s[key], s["horizon"]))


# ---------------------------------------------------------------------------
# Danh sách kênh: (struct, thuộc tính, index | -1, hàm lấy giá trị từ preset)
CH = []


def add(struct, prop, getter, n=1, conv=None):
    if struct is None:
        print("[06] skip", prop)
        return
    for i in range(n):
        idx = i if n > 1 else -1
        f = (lambda o, g=getter, i=i, n=n, cv=conv: ((cv(g(o)) if cv else g(o))[i] if n > 1 else (cv(g(o)) if cv else g(o))))
        CH.append((struct, prop, idx, f))


L = lambda n: D.objects[n].data if n in D.objects else None  # noqa: E731
add(L("LIGHT_sun"), "color", lambda o: o["sun"]["color"], 3)
add(L("LIGHT_sun"), "energy", lambda o: o["sun"]["strength"])
add(L("LIGHT_sun_patch"), "color", lambda o: o["patch"]["color"], 3)
add(L("LIGHT_sun_patch"), "energy", lambda o: o["patch"]["power"])
for name, key in (("LIGHT_window", "window"), ("LIGHT_ceiling_soft", "ceiling"), ("LIGHT_fill_cool", "fill")):
    add(L(name), "color", lambda o, k=key: o[k]["color"], 3)
    add(L(name), "energy", lambda o, k=key: o[k]["power"])
add(L("LIGHT_desk_lamp"), "temperature", lambda o: o["lamp"]["k"])
add(L("LIGHT_desk_lamp"), "energy", lambda o: o["lamp"]["power"])
add(L("LIGHT_desk_lamp_glow"), "energy", lambda o: o["lamp"]["glow"])
add(L("LIGHT_monitor"), "energy", lambda o: o["monitor"][1])
add(L("LIGHT_room_lamp"), "energy", lambda o: o["room"][0])

wn = sc.world.node_tree.nodes
add(wn["Background"].inputs[0], "default_value", lambda o: o["world"]["color"], 3)
add(wn["Background"].inputs[1], "default_value", lambda o: o["world"]["strength"])
add(D.materials["MAT_room_haze"].node_tree.nodes["HAZE"].inputs["Density"], "default_value", lambda o: o["haze"])
add(D.materials["MON_screen_emit"].node_tree.nodes["Emission"].inputs[1], "default_value", lambda o: o["monitor"][0])
ip = next((n for n in D.materials["MAT_ipad_screen"].node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None) \
    if "MAT_ipad_screen" in D.materials else None
add(ip.inputs["Emission Strength"] if ip else None, "default_value", lambda o: o["monitor"][0] * 0.6)
add(D.materials["Material.010"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"], "default_value",
    lambda o: o["room"][1])
for mat in ("MAT_window_rain", "MAT_rain_streaks"):
    add(D.materials[mat].node_tree.nodes["RAIN_amount"].outputs[0], "default_value", lambda o: o["rain"])
add(sc.view_settings, "exposure", lambda o: o["exposure"])

bd = D.materials["MAT_backdrop_land"].node_tree.nodes
for key in ("top", "horizon", "cloud", "glow", "far", "mid", "near", "trees"):
    add(bd[f"BD_{key}"].outputs[0], "default_value", lambda o, k=key: o["sky"][k], 3, conv=lin)
for key in ("far", "mid", "near", "trees"):
    add(bd[f"BD_{key}_rim"].outputs[0], "default_value", lambda o, k=key: rim(o["sky"], k), 3, conv=lin)
add(bd["BD_cloud_amt"].outputs[0], "default_value", lambda o: o["sky"]["cloud_amt"])
add(bd["BD_glow_x"].outputs[0], "default_value", lambda o: o["sky"]["glow_pos"][0])
add(bd["BD_glow_z"].outputs[0], "default_value", lambda o: o["sky"]["glow_pos"][1])
add(bd["BD_glow_r"].outputs[0], "default_value", lambda o: o["sky"]["glow_r"])
add(bd["BD_lights"].outputs[0], "default_value", lambda o: o["sky"]["lights"])
add(bd["BD_strength"].outputs[0], "default_value", lambda o: o["sky"]["strength"] * (0.85 if o is NIGHT else 1.0))

comp = sc.compositing_node_group
cb = comp.nodes["GRADE"]
for key in ("lift", "gamma", "gain"):
    sock = next(s for s in cb.inputs if s.name == key.capitalize() and s.type == "RGBA")
    add(sock, "default_value", lambda o, k=key: o["grade"][k], 3)
add(comp.nodes["SAT"].inputs["Saturation"], "default_value", lambda o: o["grade"]["sat"])
add(comp.nodes["GLARE"].inputs["Strength"], "default_value", lambda o: o["grade"]["bloom"])

# ---------------------------------------------------------------------------
# Giá trị tĩnh dùng chung (hướng nắng, vị trí vệt nắng, độ mềm bóng) = phương án 2
s = DAY["sun"]
el, az = math.radians(s["el"]), math.radians(s["az"])
d = Vector((math.cos(el) * math.cos(az), -abs(math.cos(el) * math.sin(az)), -math.sin(el)))
D.objects["LIGHT_sun"].rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
L("LIGHT_sun").angle = math.radians(s["angle"])
p = DAY["patch"]
pp, pt = Vector(p.get("pos", (6.5, 4.0, 6.8))), Vector(p.get("target", (-0.5, -0.3, 2.5)))
D.objects["LIGHT_sun_patch"].location = pp
D.objects["LIGHT_sun_patch"].rotation_euler = (pt - pp).to_track_quat("-Z", "Y").to_euler()
L("LIGHT_sun_patch").shadow_soft_size = p["soft"]
L("LIGHT_desk_lamp").use_temperature = True
wn["MOOD_haze"].inputs["Density"].default_value = 0.0
# phong cảnh ngoài cửa chỉ để nhìn, không chiếu sáng vào phòng (ánh sáng ngày do nắng, đêm do đèn bàn)
bdo = D.objects.get("window_backdrop")
if bdo:
    bdo.visible_diffuse = False
    bdo.visible_volume_scatter = False
sc.view_settings.look = "AgX - Medium High Contrast"  # look không nội suy được -> dùng chung, bù bằng grade

# ---------------------------------------------------------------------------
# Công tắc + driver
if SWITCH not in sc:
    sc[SWITCH] = 0.0
sc.id_properties_ui(SWITCH).update(min=0.0, max=1.0, soft_min=0.0, soft_max=1.0, step=10,
                                   description="Công tắc mood: 0 = Ngày (phương án 2), 1 = Đêm mưa (phương án 6)")


def drive(struct, prop, idx, dval, nval):
    try:
        struct.driver_remove(prop, idx)
    except TypeError:
        pass
    fc = struct.driver_add(prop, idx)
    drv = fc.driver
    drv.type = "SCRIPTED"
    for v in list(drv.variables):
        drv.variables.remove(v)
    var = drv.variables.new()
    var.name = "s"
    var.type = "SINGLE_PROP"
    var.targets[0].id_type = "SCENE"
    var.targets[0].id = sc
    var.targets[0].data_path = f'["{SWITCH}"]'
    drv.expression = f"{dval:.6g} + ({nval:.6g} - {dval:.6g}) * s"


for struct, prop, idx, f in CH:
    drive(struct, prop, idx, float(f(DAY)), float(f(NIGHT)))
rk = D.objects.get("switch_rocker")
if rk:
    drive(rk, "rotation_euler", 0, math.radians(8), math.radians(-8))
print("[06] drivers:", len(CH) + (1 if rk else 0))

sc[SWITCH] = 0.0
sc.camera = D.objects["CAM_front"]
sc.frame_set(sc.frame_current)
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True, relative_remap=True)
if os.path.exists(OUT + "1"):
    os.remove(OUT + "1")
print("[06] saved", OUT)
