"""Tạo file .blend để Chun làm animation cho LazyCat (chạy bên trong scripts/21_cat_lazy.py khi có --blend <đường dẫn>).

  blender -b --factory-startup -P scripts/21_cat_lazy.py -- --out <tạm>.glb --blend "<CLOUD>\\blend\\cat_anim.blend"

Dùng biến của 21_cat_lazy.py: arm, meshes, scene, PB, short, CLIPS, ROOT, CLOUD, BLEND.
Thêm: nhóm xương có màu, 6 action "win" trống (khung đầu = dáng đứng của Reach), video meme tham chiếu, camera góc meme,
ghi chú (Note/cat-anim-guide.md -> Text "HUONG_DAN").
"""
import shutil

if os.path.exists(BLEND) and "--force" not in argv:  # KHÔNG ghi đè file Chun đang làm animation
    raise SystemExit(f"Đã có {BLEND} – Chun có thể đang làm animation trong đó. Muốn tạo lại từ đầu: thêm --force")

# ---------- tên + màu xem trong viewport ----------
arm.name = "CatRig"
arm.data.name = "CatRig"
arm.data.display_type = "OCTAHEDRAL"
arm.show_in_front = True


def view_mat(name, col):
    m = bpy.data.materials.get(name)
    if not m:
        return
    m.diffuse_color = (*col, 1)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    if b:
        b.inputs["Base Color"].default_value = (*col, 1)
        b.inputs["Roughness"].default_value = 0.8


view_mat("Fur", (0.12, 0.11, 0.13))
view_mat("Eye", (0.95, 0.6, 0.05))

# ---------- nhóm xương (Bone Collections) + màu ----------
GROUPS = [  # (tên nhóm, màu theme, hàm chọn xương theo tên ngắn)
    ("1 Thân", "THEME09", lambda n: n in ("Root_M", "BackA_M", "BackB_M", "Chest_M")),
    ("2 Cổ + đầu", "THEME04", lambda n: n in ("Neck_M", "NeckPart1_M", "NeckPart2_M", "Head_M", "Hair_M")),
    ("3 Mặt", "THEME06", lambda n: n in ("Jaw_M", "Eye_L", "Eye_R", "Ear_L", "Ear_R") or n.startswith("bn_")
     or n in ("Eye_L_up", "Eye_L_d", "Eye_R_up", "Eye_R_d")),
    ("4 Tay trái", "THEME03", lambda n: n.endswith("_L") and (n.startswith("front") or n.startswith("Scapula"))),
    ("5 Tay phải", "THEME01", lambda n: n.endswith("_R") and (n.startswith("front") or n.startswith("Scapula"))),
    ("6 Chân trái", "THEME03", lambda n: n.endswith("_L") and (n.startswith("back") or n.startswith("Rump"))),
    ("7 Chân phải", "THEME01", lambda n: n.endswith("_R") and (n.startswith("back") or n.startswith("Rump"))),
    ("8 Đuôi", "THEME07", lambda n: n.startswith("Tail")),
]
for c in list(arm.data.collections):
    arm.data.collections.remove(c)
cols = {name: arm.data.collections.new(name) for name, _, _ in GROUPS}
ends = arm.data.collections.new("9 Đầu mút")
for b in arm.data.bones:
    n = short(b.name)
    for name, theme, pick in GROUPS:
        if pick(n):
            cols[name].assign(b)
            b.color.palette = theme
            break
    else:
        ends.assign(b)  # JawEnd, EarEnd, Eye1… – xương đầu mút, không cần đụng
ends.is_visible = False

# ---------- 6 action "win" ----------
WIN = [  # (tên, khung cuối, lặp, ghi chú)
    ("Win_StandUp", 24, False, "đứng 4 chân -> đứng thẳng 2 chân, tay đưa ra trước ngực (nháp từ Reach)"),
    ("Win_Clap", 58, True, "há miệng cười, vỗ tay ~6 cái, 1-2 lần dang rộng – LẶP"),
    ("Win_Shush", 54, False, "che miệng -> cúi đầu 2 tay che mặt -> ngẩng lên, tay vẫn che miệng"),
    ("Win_PawOffer", 30, False, "đưa 1 tay thẳng ra trước mời bắt tay"),
    ("Win_PawHold", 48, True, "giữ tay đưa ra, thở nhẹ, đuôi vẫy – LẶP"),
    ("Win_Handshake", 24, False, "tay lắc lên xuống 2-3 lần"),
]
SRC_CLIP, STAND_F = "Reach", 23  # dáng đứng 2 chân khởi đầu: Reach khung 23 (mặt + thân cùng hướng ra trước)


def capture(act, f):
    arm.animation_data.action = act
    arm.animation_data.action_slot = act.slots[0]
    scene.frame_set(f)
    return {p.name: (p.location.copy(), p.rotation_quaternion.copy(), p.scale.copy()) for p in PB}


def key_pose(pose, f):
    for p in PB:
        p.location, p.rotation_quaternion, p.scale = pose[p.name]
        p.keyframe_insert("location", frame=f, group=p.name)
        p.keyframe_insert("rotation_quaternion", frame=f, group=p.name)
        p.keyframe_insert("scale", frame=f, group=p.name)


beg = bpy.data.actions[SRC_CLIP]
bn = lambda n: next(p for p in PB if short(p.name) == n)
ROOT_B = bn("Root_M")


def set_pose(pose):
    arm.animation_data.action = None
    for p in PB:
        p.location, p.rotation_quaternion, p.scale = (x.copy() for x in pose[p.name])
    bpy.context.view_layer.update()


def turned(pose, deg):
    """xoay cả mèo quanh trục đứng (qua xương gốc) – Beg gốc đứng 2 chân thì bụng quay ngang"""
    set_pose(pose)
    M = ROOT_B.matrix.copy()
    h = M.translation.copy()
    ROOT_B.matrix = Matrix.Translation(h) @ Matrix.Rotation(math.radians(deg), 4, "Z") @ Matrix.Translation(-h) @ M
    bpy.context.view_layer.update()
    out = dict(pose)
    out[ROOT_B.name] = (ROOT_B.location.copy(), ROOT_B.rotation_quaternion.copy(), ROOT_B.scale.copy())
    return out


stand = capture(beg, STAND_F)
set_pose(stand)
_l, _r = bn("frontHip_L").head, bn("frontHip_R").head
_up = (bn("Chest_M").head - ROOT_B.head).normalized()
_lat = (_l - _r) - _up * (_l - _r).dot(_up)
_belly = _up.cross(_lat.normalized())
if _belly.dot((_l + _r) / 2 - bn("Chest_M").head) < 0:
    _belly = -_belly
TURN = -math.degrees(math.atan2(_belly.y, _belly.x))   # bụng -> +X
print(f"  dáng đứng: xoay {TURN:.0f}° cho mèo quay mặt ra trước")
stand = turned(stand, TURN)
draft = [(round(f * 24 / STAND_F), turned(capture(beg, f), TURN)) for f in range(0, STAND_F + 1, 4)] + [(24, stand)]
for name, end, loop, note in WIN:
    old = bpy.data.actions.get(name)
    if old:
        bpy.data.actions.remove(old)
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    act["ghi_chu"] = note
    arm.animation_data.action = act
    arm.animation_data.action_slot = None
    if name == "Win_StandUp":
        for f, pose in draft:
            key_pose(pose, f)
    else:
        key_pose(stand, 0)
        key_pose(stand, end)
    act.frame_range = (0, end)
    act.use_frame_range = True
    act.use_cyclic = loop
for a in bpy.data.actions:
    a.use_fake_user = True  # không bị Blender dọn mất khi lưu

# ---------- video meme tham chiếu ----------
VID_SRC = r"C:\Users\admin\Downloads\Clapping-cat-meme-SnapYT.App.mp4"
VID = os.path.join(CLOUD, "refs", "cat_meme", "clapping_cat_meme.mp4")
os.makedirs(os.path.dirname(VID), exist_ok=True)
if not os.path.exists(VID) and os.path.exists(VID_SRC):
    shutil.copy(VID_SRC, VID)
k = 1.0                                       # mèo dài ~5.7 đơn vị (21_cat_lazy.py đã chuẩn hoá)
H = 4.5                                       # chiều cao tấm video
if os.path.exists(VID):
    img = bpy.data.images.load(VID)
    img.source = "MOVIE"
    bpy.ops.mesh.primitive_plane_add(size=1)
    pl = bpy.context.active_object
    pl.name = "REF_meme_video"
    pl.scale = (H * 16 / 9, H, 1)
    pl.rotation_euler = (math.radians(90), 0, math.radians(90))   # dựng đứng, mặt hướng +X (cùng hướng mặt mèo)
    pl.location = (-2.0 * k, -5.5 * k, H / 2)
    m = bpy.data.materials.new("REF_video")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    tx = nt.nodes.new("ShaderNodeTexImage")
    tx.image = img
    tx.image_user.frame_duration = 192
    tx.image_user.use_auto_refresh = True
    tx.image_user.use_cyclic = True
    nt.links.new(tx.outputs["Color"], em.inputs["Color"])
    nt.links.new(em.outputs[0], out.inputs[0])
    pl.data.materials.append(m)
    pl.hide_render = True
    pl.hide_select = True   # không lỡ chọn / dời

# ---------- camera góc meme (trên cao nhìn xuống, mèo ngẩng mặt) ----------
cd = bpy.data.cameras.new("CAM_meme")
cd.lens = 50
cam = bpy.data.objects.new("CAM_meme", cd)
scene.collection.objects.link(cam)
tgt = Vector((0.3, 0, 3.0))
cam.location = tgt + Vector((14.0, -2.0, 8.0))
cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
scene.camera = cam

# ---------- ghi chú ----------
guide = os.path.join(ROOT, "Note", "cat-anim-guide.md")
t = bpy.data.texts.new("HUONG_DAN")
t.from_string(open(guide, encoding="utf-8").read() if os.path.exists(guide) else "Xem Note/cat-anim-guide.md")

# ---------- lưu ----------
scene.render.fps = 24
scene.frame_start, scene.frame_end = 0, 60
arm.animation_data.action = bpy.data.actions["Win_StandUp"]
arm.animation_data.action_slot = bpy.data.actions["Win_StandUp"].slots[0]
scene.frame_set(0)
bpy.ops.object.select_all(action="DESELECT")
arm.select_set(True)
bpy.context.view_layer.objects.active = arm
os.makedirs(os.path.dirname(BLEND), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=BLEND, compress=True)
print("BLEND ->", BLEND, os.path.getsize(BLEND) // 1024, "KB")
