"""Mèo TẠM cho web (placeholder) – mèo lowpoly Quaternius (CC0) + các chuyển động tự tạo.

Chạy:
  blender -b --disable-autoexec "<CLOUD>\\assets\\cat\\Cat_Quaternius.blend" -P scripts/19_cat_placeholder.py
  (thêm  -- --preview <thư mục>  để render ảnh kiểm tra từng chuyển động)

Ra: web/models/cat.glb – 1 armature + mesh, các clip:
  Idle, Walking (có sẵn của Quaternius), Sleep (cuộn tròn ngủ, loop), Lie (nằm trên ghế, loop),
  Jump (nhảy 1 lần, không có root motion – web tự di chuyển theo đường cong), Stretch (vươn vai), Eat (ăn, loop).
Mèo nhìn về +X (Blender) = +X (web). Đơn vị gốc: mèo dài ~5.7 – web thu nhỏ bằng CAT.scale trong config.js.

Khi Chun có mèo riêng: gắn mesh vào cùng armature (giữ tên xương + tên clip) hoặc làm rig mới
nhưng GIỮ TÊN CLIP như trên -> web không cần sửa.
"""
import math
import os
import sys

import bpy
from mathutils import Quaternion, Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "web", "models", "cat.glb")
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PREVIEW = argv[argv.index("--preview") + 1] if "--preview" in argv else None

scene = bpy.context.scene
scene.render.fps = 24
arm = bpy.data.objects["CatArmature"]
mesh = bpy.data.objects["Cat"]
PB = arm.pose.bones
REST = {b.name: b.matrix_local.to_quaternion() for b in arm.data.bones}
AX = {"X": Vector((1, 0, 0)), "Y": Vector((0, 1, 0)), "Z": Vector((0, 0, 1))}

# Tên xương (Quaternius đặt tên số) -> tên dễ hiểu
HIP, CHEST, NECK, HEAD = "Bone", "Bone.001", "Bone.002", "Bone.003"
TAIL = ["Bone.004", "Bone.005", "Bone.006", "Bone.007"]
IK = {"fr": "IKFrontRight", "fl": "IKFrontLeft", "br": "IKBackRight", "bl": "IKBackLeft"}
# Quy ước góc (trục của armature, mèo nhìn +X, +Z lên, +Y = bên trái mèo):
#   ("Y", +) = cúi mũi xuống | ("Y", -) = ngẩng lên | ("Z", +) = quay sang trái | ("X", +) = nghiêng


def q_arm(name, rots):
    q = Quaternion()
    for ax, deg in rots:
        q = Quaternion(AX[ax], math.radians(deg)) @ q
    r = REST[name]
    return r.inverted() @ q @ r


def v_arm(name, v):
    return REST[name].inverted() @ Vector(v)


def apply(spec):
    """spec: root=(dx,dy,dz) dời thân | rot={xương: [(trục, độ)]} | ik={fr/fl/br/bl: (dx,dy,dz)} | feet=(dx,dy,dz) cho cả 4 chân"""
    for p in PB:
        p.location = (0, 0, 0)
        p.rotation_quaternion = (1, 0, 0, 0)
        p.scale = (1, 1, 1)
    PB[HIP].location = v_arm(HIP, spec.get("root", (0, 0, 0)))
    for n, rots in spec.get("rot", {}).items():
        PB[n].rotation_quaternion = q_arm(n, rots)
    feet = spec.get("feet")
    for k, n in IK.items():
        d = Vector(spec.get("ik", {}).get(k, (0, 0, 0)))
        if feet:
            d += Vector(feet)
        PB[n].location = v_arm(n, d)


def merge(*specs):
    out = {"root": Vector((0, 0, 0)), "rot": {}, "ik": {}}
    for s in specs:
        out["root"] += Vector(s.get("root", (0, 0, 0)))
        for n, r in s.get("rot", {}).items():
            out["rot"].setdefault(n, []).extend(r)
        for k, v in s.get("ik", {}).items():
            out["ik"][k] = tuple(Vector(out["ik"].get(k, (0, 0, 0))) + Vector(v))
        if "feet" in s:
            for k in IK:
                out["ik"][k] = tuple(Vector(out["ik"].get(k, (0, 0, 0))) + Vector(s["feet"]))
    out["root"] = tuple(out["root"])
    return out


def make_action(name, keys, loop=False):
    """keys: [(frame, spec)]"""
    act = bpy.data.actions.get(name)
    if act:
        bpy.data.actions.remove(act)
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    arm.animation_data_create()
    arm.animation_data.action = act
    for f, spec in keys:  # loop: khung cuối = khung đầu (đã ghi sẵn trong keys)
        apply(spec)
        for p in PB:
            p.keyframe_insert("location", frame=f)
            p.keyframe_insert("rotation_quaternion", frame=f)
            p.keyframe_insert("scale", frame=f)
    act.frame_range = (keys[0][0], keys[-1][0])
    act.use_frame_range = True
    act.use_cyclic = loop
    return act


def tail(base, curl, side=0.0):
    """đuôi: base = góc gốc đuôi (âm = hạ xuống sau), curl = cong dần (độ mỗi đốt, quanh trục Z), side = lệch ngang gốc"""
    return {TAIL[0]: [("Y", base), ("Z", side)], TAIL[1]: [("Z", curl)], TAIL[2]: [("Z", curl * 1.2)], TAIL[3]: [("Z", curl * 1.4)]}


def rot(**kw):
    m = {"hip": HIP, "chest": CHEST, "neck": NECK, "head": HEAD}
    return {m[k]: v for k, v in kw.items()}


# ---------------- các tư thế ----------------
# Nằm kiểu "ổ bánh mì" trên ghế: thân hạ sát mặt ghế, chân gập dưới thân, đầu ngẩng, đuôi vòng sang trái
LIE = merge(
    {"root": (0.0, 0, -1.45)},
    {"rot": rot(chest=[("Y", 4)], neck=[("Y", -12)], head=[("Y", 6)])},
    {"ik": {"fr": (0.55, 0.05, 0), "fl": (0.75, -0.05, 0), "br": (0.65, 0.1, 0), "bl": (0.65, -0.1, 0)}},
    {"rot": tail(-85, 35, 35)},
)
LIE_IN = merge(LIE, {"root": (0, 0, -0.05)}, {"rot": rot(chest=[("Y", 1.5)])})  # hít vào (ngực phồng nhẹ)

# Ngủ cuộn tròn: thân cong sang trái, đầu gục vào đuôi
SLEEP = merge(
    {"root": (0.1, 0, -1.6)},
    {"rot": rot(hip=[("Z", -18)], chest=[("Z", 38), ("Y", 4)], neck=[("Z", 40), ("Y", 25)], head=[("Y", 30), ("X", 15)])},
    {"ik": {"fr": (0.0, 0.2, 0), "fl": (0.1, 0.0, 0), "br": (0.85, 0.25, 0), "bl": (0.85, 0.0, 0)}},
    {"rot": tail(-95, 30, 85)},
)
SLEEP_IN = merge(SLEEP, {"root": (0, 0, 0.04)}, {"rot": rot(chest=[("Y", -1.5)])})

STAND = {}
# nhảy
CROUCH = merge({"root": (-0.15, 0, -0.6)}, {"rot": rot(chest=[("Y", 6)], neck=[("Y", -10)], head=[("Y", -8)])}, {"rot": tail(-20, 5)})
LAUNCH = merge({"root": (0.25, 0, 0.25)}, {"rot": rot(hip=[("Y", -22)], neck=[("Y", 8)], head=[("Y", 10)])},
               {"ik": {"fr": (1.0, 0, 1.1), "fl": (1.1, 0, 1.0), "br": (-0.9, 0, 0.35), "bl": (-0.85, 0, 0.3)}}, {"rot": tail(-45, 0)})
TUCK = merge({"root": (0, 0, 0.1)}, {"rot": rot(hip=[("Y", -4)], head=[("Y", 6)])},
             {"ik": {"fr": (0.25, 0, 1.0), "fl": (0.35, 0, 0.95), "br": (0.45, 0, 1.0), "bl": (0.4, 0, 0.95)}}, {"rot": tail(-35, 0)})
REACH = merge({"rot": rot(hip=[("Y", 14)], neck=[("Y", -14)])},
              {"ik": {"fr": (0.45, 0, 0.0), "fl": (0.35, 0, 0.05), "br": (0.25, 0, 0.9), "bl": (0.2, 0, 0.85)}}, {"rot": tail(-30, 0)})
LAND = merge({"root": (0, 0, -0.45)}, {"rot": rot(chest=[("Y", 5)], neck=[("Y", -8)])}, {"rot": tail(-25, 0)})

# vươn vai: chổng mông, chân trước duỗi dài, ngực sát đất -> rồi duỗi chân sau
BOW = merge({"root": (-0.1, 0, -0.25)}, {"rot": rot(hip=[("Y", 18)], chest=[("Y", 10)], neck=[("Y", -38)], head=[("Y", -6)])},
            {"ik": {"fr": (1.15, 0, 0), "fl": (1.25, 0, 0)}}, {"rot": tail(-10, 0, 0)})
BOW2 = merge(BOW, {"rot": rot(neck=[("Y", -6)], head=[("Y", -14)])})            # há miệng ngáp (ngẩng thêm)
REAR = merge({"root": (0.35, 0, -0.2)}, {"rot": rot(hip=[("Y", -4)], neck=[("Y", -10)])},
             {"ik": {"br": (-0.9, 0, 0.12), "bl": (-0.2, 0, 0)}}, {"rot": tail(-30, 0)})

# ăn: cúi người, đầu chúi xuống bát, nhai
EAT_A = merge({"root": (0.05, 0, -0.55)}, {"rot": rot(hip=[("Y", 8)], chest=[("Y", 10)], neck=[("Y", 50)], head=[("Y", 18)])},
              {"ik": {"br": (0.35, 0, 0), "bl": (0.35, 0, 0)}}, {"rot": tail(-60, 18, 15)})
EAT_B = merge(EAT_A, {"rot": rot(head=[("Y", -9)], neck=[("Y", -3)])}, {"rot": {TAIL[3]: [("Z", -20)]}})


def build():
    make_action("Lie", [(0, LIE), (36, LIE_IN), (60, merge(LIE, {"rot": {TAIL[3]: [("Z", 25)]}})), (96, LIE)])
    make_action("Sleep", [(0, SLEEP), (48, SLEEP_IN), (96, SLEEP)])
    make_action("Jump", [(0, STAND), (8, CROUCH), (12, LAUNCH), (17, TUCK), (22, REACH), (26, LAND), (34, STAND)])
    make_action("Stretch", [(0, STAND), (14, BOW), (34, BOW2), (44, BOW), (54, REAR), (68, REAR), (80, STAND)])
    make_action("Eat", [(0, EAT_A), (6, EAT_B), (12, EAT_A), (18, EAT_B), (24, EAT_A), (30, EAT_B), (36, EAT_A), (48, EAT_A)])
    for a in ("Lie", "Sleep", "Eat"):
        act = bpy.data.actions[a]
        for layer in act.layers:
            for st in layer.strips:
                for cb in st.channelbags:
                    for fc in cb.fcurves:
                        fc.modifiers.new("CYCLES")
    arm.animation_data.action = None
    for t in list(arm.animation_data.nla_tracks):
        arm.animation_data.nla_tracks.remove(t)
    for a in bpy.data.actions:
        a.use_fake_user = True


def materials():
    cols = {"Grey": (0.05, 0.05, 0.06), "White": (0.82, 0.8, 0.76), "Pink": (0.85, 0.48, 0.52)}
    for m in mesh.data.materials:
        m.use_nodes = True
        nt = m.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.inputs["Base Color"].default_value = (*cols.get(m.name, (0.5, 0.5, 0.5)), 1)
        bsdf.inputs["Roughness"].default_value = 0.9
        nt.links.new(bsdf.outputs[0], out.inputs[0])


def preview(folder):
    os.makedirs(folder, exist_ok=True)
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "MATERIAL"
    scene.render.resolution_x, scene.render.resolution_y = 520, 360
    cam_data = bpy.data.cameras.new("pv")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 8.5
    cam = bpy.data.objects.new("pv", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    shots = {"Lie": [0, 36], "Sleep": [0], "Jump": [8, 12, 17, 22, 26], "Stretch": [14, 54], "Eat": [0, 6]}
    for side, loc, r in (("side", (0.3, -16, 2.0), (math.pi / 2, 0, 0)), ("top", (0.3, 0, 16), (0, 0, 0))):
        cam.location = loc
        cam.rotation_euler = r
        for a, frames in shots.items():
            arm.animation_data.action = bpy.data.actions[a]
            for f in frames:
                scene.frame_set(f)
                scene.render.filepath = os.path.join(folder, f"{a}_{f:02d}_{side}.png")
                bpy.ops.render.render(write_still=True)
    arm.animation_data.action = None


def export():
    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True)
    mesh.select_set(True)
    bpy.context.view_layer.objects.active = arm
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=OUT, export_format="GLB", use_selection=True,
        export_animations=True, export_animation_mode="ACTIONS", export_force_sampling=True,
        export_def_bones=True, export_yup=True, export_skins=True, export_morph=False,
        export_materials="EXPORT", export_cameras=False, export_lights=False,
    )
    print("CAT ->", OUT, os.path.getsize(OUT) // 1024, "KB")


materials()
build()
if PREVIEW:
    preview(PREVIEW)
export()
