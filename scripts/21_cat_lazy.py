"""Mèo cho web từ bộ FBX của Chun: LazyCat (refs/fbx_Cat/LazyCat_anim.fbx) – 54 xương (mí mắt, hàm, tai, 7 đốt đuôi).

File gốc = 1 dải animation dài (Take 001, khung 2–1201, 24 fps). Script cắt thành các clip theo bảng CLIPS,
tự dò điểm nối cho clip lặp (khung đầu ≈ khung cuối -> không giật), đưa mèo về:
  - nhìn về +X (Blender) = +X (web), chân chạm z = 0, dài ~5.7 đơn vị (giống mèo tạm cũ -> CAT.scale giữ nguyên ~0.24)
  - vật liệu: Fur (thân), Eye (mắt) – texture gốc (cat1_v3.png) KHÔNG có trong thư mục -> web tô màu CAT.colors

Chạy (không cần mở file .blend):
  blender -b --factory-startup -P scripts/21_cat_lazy.py [-- --preview <thư mục>]
Ra: web/models/cat.glb
"""
import math
import os
import sys

import bpy
from bpy_extras import anim_utils
from mathutils import Matrix, Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_memo = os.path.join(ROOT, "cloud_path.txt")   # thư mục tài nguyên (OneDrive) – scripts/link_cloud.ps1
CLOUD = open(_memo, encoding="utf-8-sig").read().strip() if os.path.exists(_memo) else ROOT
SRC = os.path.join(CLOUD, "refs", "fbx_Cat", "LazyCat_anim.fbx")
OUT = os.path.join(ROOT, "web", "models", "cat.glb")
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PREVIEW = argv[argv.index("--preview") + 1] if "--preview" in argv else None
if "--out" in argv:  # xuất ra chỗ khác (không đụng web/models/cat.glb)
    OUT = argv[argv.index("--out") + 1]
BLEND = argv[argv.index("--blend") + 1] if "--blend" in argv else None  # tạo file .blend cho Chun làm animation
LENGTH = 5.7  # chiều dài mèo sau khi chuẩn hoá (đơn vị Blender)

# tên clip: (khung đầu, khung cuối, lặp?) – khung theo dải gốc. Clip lặp được dò lại điểm nối ±SEARCH khung.
# Tên dùng trong web/js/cat.js: Idle, Sleep, Lie, Eat, Stretch (= Wake), Beg (ăn mừng), ...
CLIPS = {
    "Idle":     (2, 124, True),      # đứng, nhìn quanh, vẫy đuôi
    "Reach":    (170, 240, False),   # đứng 2 chân với lên vồ
    "Lie":      (1100, 1160, True),  # nằm rạp, đầu gục (nằm trên ghế) – đoạn 362–404 trông như nằm nhưng thật ra thân nâng cao, chân duỗi -> bỏ
    "CurlDown": (404, 446, False),   # nằm -> đứng dậy -> cuộn tròn
    "Sleep":    (446, 512, True),    # cuộn tròn ngủ
    "Stretch":  (518, 610, False),   # thức dậy, vươn vai rồi đứng
    "Groom":    (722, 770, False),   # quay đầu liếm lông
    "Swat":     (806, 850, False),   # giơ tay vả
    "Beg":      (848, 912, False),   # đứng thẳng 2 chân (ăn mừng – tạm, chờ hoạt ảnh meme)
    "Eat":      (962, 1056, True),   # cúi đầu ăn
    "Loaf":     (1088, 1172, False), # nằm rạp
}
SEARCH = 10
IDLE_SEARCH = 40  # Idle: dò rộng hơn (đứng nhìn quanh – khó khớp đầu/cuối)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 24
bpy.ops.import_scene.fbx(filepath=SRC, use_anim=True)
arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
meshes = [o for o in bpy.data.objects if o.type == "MESH"]
src = arm.animation_data.action
# Blender 4.4+: fcurve nằm trong "channelbag" theo slot (action.fcurves không còn)
SRC_FC = list(anim_utils.action_get_channelbag_for_slot(src, arm.animation_data.action_slot).fcurves)
F0, F1 = int(src.frame_range[0]), int(src.frame_range[1])
PB = arm.pose.bones
short = lambda n: n.split(":")[-1]


# ---------- tư thế từng khung (để dò điểm nối clip lặp) ----------
def pose_vec(f):
    scene.frame_set(f)
    v = []
    for p in PB:
        q = p.matrix_basis.to_quaternion()
        v += [q.w, q.x, q.y, q.z]
    v += list(PB[0].matrix_basis.translation * 0.5)
    return v


cache = {}
def pv(f):
    if f not in cache:
        cache[f] = pose_vec(f)
    return cache[f]


def dist(a, b):
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(pv(a), pv(b))))


def best_loop(a, b, r=SEARCH):
    best = (dist(a, b), a, b)
    for da in range(-r, r + 1, 2):
        for db in range(-r, r + 1, 2):
            x, y = a + da, b + db
            if y - x < 24 or x < F0 or y > F1:
                continue
            d = dist(x, y)
            if d < best[0]:
                best = (d, x, y)
    return best


# ---------- hướng + cỡ + mặt đất ----------
scene.frame_set(CLIPS["Idle"][0])
bpy.context.view_layer.update()
head = arm.matrix_world @ next(p for p in PB if short(p.name) == "Head_M").head
tail = arm.matrix_world @ next(p for p in PB if short(p.name) == "Tail0_M").head
fwd = Vector((head.x - tail.x, head.y - tail.y, 0)).normalized()
yaw = math.atan2(fwd.y, fwd.x)
dg = bpy.context.evaluated_depsgraph_get()
pts = []
for m in meshes:
    e = m.evaluated_get(dg)
    pts += [e.matrix_world @ v.co for v in e.data.vertices]
xs = [Matrix.Rotation(-yaw, 4, "Z") @ p for p in pts]
length = max(p.x for p in xs) - min(p.x for p in xs)
k = LENGTH / length
zmin = min(p.z for p in pts)
print(f"LazyCat: yaw {math.degrees(yaw):.1f}°, length {length:.4f} -> scale x{k:.1f}, ground z {zmin:.4f}")
# gốc mới: xoay về +X, phóng to, hạ chân xuống z=0 (áp lên armature – mesh là con của armature)
fix = Matrix.Scale(k, 4) @ Matrix.Rotation(-yaw, 4, "Z") @ Matrix.Translation((0, 0, -zmin))
arm.matrix_world = fix @ arm.matrix_world
bpy.context.view_layer.update()
# "apply" phần XOAY vào armature (FBX từ Maya có xoay 90° -> glTF bị dựng đứng mèo). KHÔNG apply scale:
# chuyển động dời xương gốc (pose location) không được nhân theo -> giữ scale ở nút armature (đều 3 trục, glTF xuất đúng)
bpy.ops.object.select_all(action="DESELECT")
arm.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.transform_apply(location=True, rotation=True, scale=False)

# ---------- vật liệu: tách thân / mắt ----------
fur = bpy.data.materials.new("Fur"); fur.diffuse_color = (0.55, 0.5, 0.45, 1)
eye = bpy.data.materials.new("Eye"); eye.diffuse_color = (0.05, 0.05, 0.05, 1)
for m in meshes:
    m.data.materials.clear()
    m.data.materials.append(eye if "eye" in m.name.lower() else fur)
    m.name = "CatEye_" + m.name.split("_")[-1] if "eye" in m.name.lower() else "CatBody"

# ---------- cắt clip ----------
# Dải gốc: mèo xoay người + đi chỗ khác giữa các động tác -> mỗi clip được "chuẩn hoá" ở khung đầu:
# thân mèo (đầu - gốc đuôi) nhìn về +X, xương gốc về x = y = 0 (giữ chuyển động tương đối trong clip).
# Đo hết trên dải gốc TRƯỚC (action gốc đang gán), sau đó mới tạo action từng clip.
ROOT_PB = next(p for p in PB if short(p.name) == "Root_M")
HEAD_PB = next(p for p in PB if short(p.name) == "Head_M")
TAIL_PB = next(p for p in PB if short(p.name) == "Tail0_M")
EYES = [p for p in PB if short(p.name) in ("Eye_L", "Eye_R")]
root_prefix = f'pose.bones["{ROOT_PB.name}"].'
plan = {}
for name, (a, b, loop) in CLIPS.items():
    if loop:
        d, a, b = best_loop(a, b, IDLE_SEARCH if name == "Idle" else SEARCH)
        print(f"  {name}: loop {a}-{b} (lệch {d:.3f})")
    else:
        print(f"  {name}: {a}-{b}")
    # hướng = hướng MẶT (giữa 2 mắt - khớp đầu), trung bình cả clip -> cả lúc gục đầu / đứng 2 chân, mặt vẫn nhìn +X
    acc = Vector((0, 0, 0))
    for f in range(a, b + 1, 2):
        scene.frame_set(f)
        eye = (EYES[0].head + EYES[1].head) / 2
        v = eye - HEAD_PB.head
        v.z = 0
        if v.length > 1e-6:
            acc += v.normalized()
    yaw = math.atan2(acc.y, acc.x)
    scene.frame_set(a)
    rt = ROOT_PB.matrix.translation
    C = Matrix.Rotation(-yaw, 4, "Z") @ Matrix.Translation((-rt.x, -rt.y, 0))
    mats = []
    for f in range(a, b + 1):
        scene.frame_set(f)
        mats.append(C @ ROOT_PB.matrix)
    # tại chỗ: trừ phần đi thẳng từ đầu -> cuối clip (mèo trên web đứng yên trong hộc / trên ghế); giữ lắc lư nhỏ
    end = mats[-1].translation.copy()
    for i, m in enumerate(mats):
        t = i / max(1, len(mats) - 1)
        m.translation.x -= end.x * t
        m.translation.y -= end.y * t
    plan[name] = (a, b, loop, mats)
    print(f"      hướng ban đầu {math.degrees(yaw):.0f}° -> 0°")

# giá trị kênh của xương gốc sau khi chuẩn hoá (đặt pose.matrix -> đọc lại location / rotation)
def root_values(mat):
    ROOT_PB.matrix = mat
    return {"location": list(ROOT_PB.location), "rotation_quaternion": list(ROOT_PB.rotation_quaternion),
            "rotation_euler": list(ROOT_PB.rotation_euler), "scale": list(ROOT_PB.scale)}

for name, (a, b, loop, mats) in plan.items():
    n = b - a + 1
    rootv = [root_values(m) for m in mats]
    act = bpy.data.actions.new(name)
    arm.animation_data.action = act  # (bắt buộc trước fcurve_ensure_for_datablock – tạo slot cho armature)
    for fc in SRC_FC:
        nf = act.fcurve_ensure_for_datablock(arm, fc.data_path, index=fc.array_index, group_name=fc.group.name if fc.group else "")
        is_root = fc.data_path.startswith(root_prefix)
        prop = fc.data_path[len(root_prefix):] if is_root else None
        get = (lambda i: rootv[i][prop][fc.array_index]) if is_root else (lambda i: fc.evaluate(a + i))
        nf.keyframe_points.add(n)
        for i in range(n):
            val = get(i)
            K = 8  # clip lặp: 8 khung cuối hoà dần về khung đầu -> chỗ nối không giật
            if loop and i > n - 1 - K:
                w = (i - (n - 1 - K)) / K
                val = (1 - w) * val + w * get(i - (n - 1))
            nf.keyframe_points[i].co = (i, val)
            nf.keyframe_points[i].interpolation = "LINEAR"
    act.use_fake_user = True
    arm.animation_data.action = src  # trả lại action gốc cho clip sau (root_values dùng pose đang đánh giá)
arm.animation_data.action = None
bpy.data.actions.remove(src)

# ---------- xuất ----------
bpy.ops.object.select_all(action="DESELECT")
for o in [arm] + meshes:
    o.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=OUT, export_format="GLB", use_selection=True,
    export_animations=True, export_animation_mode="ACTIONS", export_force_sampling=True,
    export_def_bones=False, export_yup=True, export_skins=True, export_morph=False,
    export_materials="EXPORT", export_cameras=False, export_lights=False,
)
print("CAT ->", OUT, os.path.getsize(OUT) // 1024, "KB")
if "--check" in argv:
    exec(open(argv[argv.index("--check") + 1]).read())
if BLEND:  # file làm animation: nhóm xương, clip "win" trống, video tham chiếu, camera, ghi chú (scripts/cat_blend_prep.py)
    exec(open(os.path.join(ROOT, "scripts", "cat_blend_prep.py"), encoding="utf-8").read())

# ---------- ảnh kiểm tra từng clip (tuỳ chọn) ----------
if PREVIEW:
    os.makedirs(PREVIEW, exist_ok=True)
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.render.resolution_x, scene.render.resolution_y = 360, 280
    cd = bpy.data.cameras.new("cam"); cd.type = "ORTHO"; cd.ortho_scale = 9
    cam = bpy.data.objects.new("cam", cd)
    scene.collection.objects.link(cam); scene.camera = cam
    cam.location = (3, -14, 5); cam.rotation_euler = (math.radians(75), 0, math.radians(12))  # nhìn ngang hơi chếch, mèo nhìn sang phải (+X)
    for name in CLIPS:
        act = bpy.data.actions[name]
        arm.animation_data.action = act
        arm.animation_data.action_slot = act.slots[0]
        n = int(act.frame_range[1])
        for t in (0, n // 2):
            scene.frame_set(t)
            scene.render.filepath = os.path.join(PREVIEW, f"{name}_{t:03d}.png")
            bpy.ops.render.render(write_still=True)
