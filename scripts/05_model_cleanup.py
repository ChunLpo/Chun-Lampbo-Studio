"""
05 – Dọn model cho web (nhóm A) + thêm/đổi model (nhóm B).

Chạy:
  blender -b blend/Chun_desk_v004_options.blend -P scripts/05_model_cleanup.py -- --out blend/Chun_desk_v005.blend

A1  Màn hình Dell: mặt màn hình UV 0..1 (để web vẽ desktop lên).
A2  iPad: tách mặt màn hình thành `ipad_screen` (UV 0..1); Wacom: thêm `tablet_active_area` (UV 0..1, để cào lộ tranh).
A3  Transform sạch: áp dụng modifier, bỏ scale (kể cả scale âm) vào mesh, xoá empty rác Sketchfab/FBX.
A7  Bảng ghim: gom giấy + đinh ghim thành 4 nhóm PINBOARD_c1..c4.
A8  Đèn bàn: tách bóng đèn thành `lamp_bulb`.
B9  Công tắc tường: SWITCH_root / switch_plate / switch_rocker (bập bênh xoay quanh trục X).
B10 6 cuốn sách portfolio: book_01..06 (bìa trơn đánh số – thay bằng bìa dự án của Chun), xoá 4 sách cũ.
B11 Cây bình gốm + cây chậu: thay lá bằng thẻ lá (alpha card) – nhẹ, hợp stylized.
"""
import argparse
import math
import os
import random
import re
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--out", required=True)
args = ap.parse_args(argv)
OUT = os.path.abspath(args.out)
TEX = os.path.join(os.path.dirname(OUT), "textures")
os.makedirs(TEX, exist_ok=True)

D = bpy.data
sc = bpy.context.scene
D.use_autopack = False
random.seed(7)
LOG = []


def say(*a):
    s = " ".join(str(x) for x in a)
    LOG.append(s)
    print("[05]", s)


def col(name, parent):
    c = D.collections.get(name) or D.collections.new(name)
    if c.name not in parent.children:
        parent.children.link(c)
    return c


def link_only(obj, collection):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    collection.objects.link(obj)


def save_png(name, rgba, w, h):
    """rgba: (h, w, 4) float 0..1 (dòng 0 = dưới cùng)."""
    path = os.path.join(TEX, name + ".png")
    img = D.images.new(name, w, h, alpha=True)
    img.pixels.foreach_set(np.ascontiguousarray(rgba, dtype=np.float32).ravel())
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    D.images.remove(img)
    return D.images.load(path, check_existing=True)


def simple_mat(name, color=None, image=None, rough=0.6, alpha=False, emission=0.0, metal=0.0):
    m = D.materials.get(name) or D.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if color:
        b.inputs["Base Color"].default_value = (*color, 1)
    if image:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = image
        nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
        if alpha:
            nt.links.new(t.outputs["Alpha"], b.inputs["Alpha"])
            if hasattr(m, "surface_render_method"):
                m.surface_render_method = "DITHERED"
            m.use_backface_culling = False
        if emission:
            nt.links.new(t.outputs["Color"], b.inputs["Emission Color"])
            b.inputs["Emission Strength"].default_value = emission
    nt.links.new(b.outputs[0], out.inputs["Surface"])
    return m


# ===========================================================================
# A3. Transform sạch
# 1) modifier -> mesh thật (glTF cũng sẽ áp dụng; làm trước để scale đúng)
dg = bpy.context.evaluated_depsgraph_get()
n_mod = 0
for o in list(sc.objects):
    if o.type == "MESH" and o.modifiers:
        me = D.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        old = o.data
        o.modifiers.clear()
        o.data = me
        me.name = old.name
        n_mod += 1
say("applied modifiers on", n_mod, "objects")

# 2) mesh rỗng (0 mặt) -> xoá
for o in list(sc.objects):
    if o.type == "MESH" and len(o.data.polygons) == 0:
        D.objects.remove(o)

# 3) xoá empty rác, giữ nguyên vị trí con
JUNK = re.compile(r"(Sketchfab_model|\.fbx$|^RootNode|_low$|^Empty\.\d+$)")
for o in list(sc.objects):
    if o.type == "EMPTY" and JUNK.search(o.name):
        for ch in list(o.children):
            mw = ch.matrix_world.copy()
            ch.parent = o.parent
            ch.matrix_world = mw
        D.objects.remove(o)

# 4) dồn scale (và scale âm) vào mesh; object chỉ còn vị trí + xoay
for o in sc.objects:
    if o.type == "MESH" and o.data.users > 1:
        o.data = o.data.copy()
old_w = {o.name: o.matrix_world.copy() for o in sc.objects}
new_w = {}
for o in sc.objects:
    if o.type in ("MESH", "EMPTY"):
        loc, rot, _s = old_w[o.name].decompose()
        new_w[o.name] = Matrix.LocRotScale(loc, rot, Vector((1, 1, 1)))


def depth(o):
    d = 0
    while o.parent:
        d, o = d + 1, o.parent
    return d


n_fix = 0
objs = list(sc.objects)
for d in range(max(depth(o) for o in objs) + 1):
    for o in [o for o in objs if depth(o) == d]:
        if o.name not in new_w:
            if o.parent:  # đèn/camera con: giữ vị trí cũ
                o.matrix_world = old_w[o.name]
            continue
        W, M = new_w[o.name], old_w[o.name]
        if o.type == "MESH":
            T = W.inverted() @ M
            if not all(abs(T[i][j] - (1.0 if i == j else 0.0)) < 1e-5 for i in range(4) for j in range(4)):
                o.data.transform(T)
                if T.determinant() < 0:
                    o.data.flip_normals()
                o.data.update()
                n_fix += 1
        elif o.type == "EMPTY":
            s = M.to_scale()
            o.empty_display_size *= max(1e-3, min(50.0, abs(s.x)))
        o.matrix_world = W
    bpy.context.view_layer.update()  # cha phải cập nhật xong rồi mới đặt con
# kiểm tra: vị trí thế giới không đổi
drift = max(((o.matrix_world.translation - old_w[o.name].translation).length for o in objs if o.name in old_w), default=0)
say("baked scale into", n_fix, "meshes; max position drift", round(drift, 5))


# ===========================================================================
def split_faces(obj, mat_names, new_name):
    """Tách các mặt có vật liệu trong mat_names thành object mới (cùng parent/vị trí)."""
    idx = {i for i, m in enumerate(obj.data.materials) if m and m.name in mat_names}
    if not idx:
        return None
    me2 = obj.data.copy()
    me2.name = new_name
    for me, keep in ((me2, True), (obj.data, False)):
        bm = bmesh.new()
        bm.from_mesh(me)
        dead = [f for f in bm.faces if (f.material_index in idx) != keep]
        bmesh.ops.delete(bm, geom=dead, context="FACES")
        loose = [v for v in bm.verts if not v.link_faces]
        bmesh.ops.delete(bm, geom=loose, context="VERTS")
        bm.to_mesh(me)
        bm.free()
    o2 = D.objects.new(new_name, me2)
    for c in obj.users_collection:
        c.objects.link(o2)
    o2.parent = obj.parent
    o2.matrix_world = obj.matrix_world.copy()
    return o2


def planar_uv(obj):
    """UV 0..1 theo mặt phẳng của mesh (u = ngang, v = hướng lên trên thế giới)."""
    me = obj.data
    mw = obj.matrix_world
    n = Vector()
    for p in me.polygons:
        n += p.normal * p.area
    n = (mw.to_3x3() @ n).normalized()
    up = Vector((0, 0, 1))
    if abs(n.dot(up)) > 0.9:  # mặt nằm ngang (tablet): v = hướng ra xa camera (+Y)
        up = Vector((0, 1, 0))
    v_ax = (up - n * up.dot(n)).normalized()
    u_ax = v_ax.cross(n).normalized()
    if u_ax.x < 0:
        u_ax = -u_ax
    pts = [mw @ v.co for v in me.vertices]
    us = [p.dot(u_ax) for p in pts]
    vs = [p.dot(v_ax) for p in pts]
    u0, u1, v0, v1 = min(us), max(us), min(vs), max(vs)
    if not me.uv_layers:
        me.uv_layers.new(name="UVMap")
    uv = me.uv_layers.active.data
    for poly in me.polygons:
        for li in poly.loop_indices:
            p = mw @ me.vertices[me.loops[li].vertex_index].co
            uv[li].uv = ((p.dot(u_ax) - u0) / max(1e-6, u1 - u0), (p.dot(v_ax) - v0) / max(1e-6, v1 - v0))


# A1. Màn hình Dell
scr = D.objects["monitor_screen"]
planar_uv(scr)
m = D.materials.get("MON_screen_emit")
if m:
    nt = m.node_tree
    tex = next(n for n in nt.nodes if n.type == "TEX_IMAGE")
    for n in [n for n in nt.nodes if n.type in ("TEX_COORD", "SEPXYZ", "SEPARATE_XYZ", "COMBXYZ", "COMBINE_XYZ")]:
        nt.nodes.remove(n)
    uvn = nt.nodes.new("ShaderNodeUVMap")
    nt.links.new(uvn.outputs[0], tex.inputs["Vector"])
say("monitor_screen UV 0..1")

# A2. iPad
ipad_body = D.objects.get("ipad_body")
ipad_scr = split_faces(ipad_body, {"Layar"}, "ipad_screen") if ipad_body else None
if ipad_scr:
    planar_uv(ipad_scr)
    art = D.images.get("screen_art_placeholder.png") or D.images.load(os.path.join(TEX, "screen_art_placeholder.png"))
    mat = simple_mat("MAT_ipad_screen", image=art, rough=0.15, emission=1.0)
    ipad_scr.data.materials.clear()
    ipad_scr.data.materials.append(mat)
    say("ipad_screen faces:", len(ipad_scr.data.polygons))

# A2. Wacom: vùng vẽ (mặt phẳng nổi 2mm trên mặt tablet)
tab = D.objects["drawing_tablet"]
mw = tab.matrix_world
# mặt trên chính = độ cao có tổng diện tích mặt hướng lên lớn nhất
up = [p for p in tab.data.polygons if (mw.to_3x3() @ p.normal).normalized().z > 0.95]
by_z = {}
for p in up:
    k = round(p.center.z / 0.004)
    by_z[k] = by_z.get(k, 0.0) + p.area
zk = max(by_z, key=by_z.get)
co = np.empty(len(tab.data.vertices) * 3, np.float32)
tab.data.vertices.foreach_get("co", co)
co = co.reshape(-1, 3)
x0, x1 = float(co[:, 0].min()), float(co[:, 0].max())
y0, y1 = float(co[:, 1].min()), float(co[:, 1].max())
zl = max(p.center.z for p in up if round(p.center.z / 0.004) == zk) + 0.004
# vùng vẽ ≈ 78% x 80% mặt trên, lệch phải (phím bấm nằm bên trái)
cx, cy = x0 + (x1 - x0) * 0.56, (y0 + y1) / 2
hw, hh = (x1 - x0) * 0.36, (y1 - y0) * 0.38
inside = (np.abs(co[:, 0] - cx) < hw) & (np.abs(co[:, 1] - cy) < hh)
if inside.any():
    zl = float(co[inside, 2].max()) + 0.003  # nằm ngay trên mặt cao nhất trong vùng vẽ
me = D.meshes.new("tablet_active_area")
me.from_pydata([(cx - hw, cy - hh, zl), (cx + hw, cy - hh, zl), (cx + hw, cy + hh, zl), (cx - hw, cy + hh, zl)], [], [(0, 1, 2, 3)])
me.uv_layers.new(name="UVMap")
for li, uv in zip(range(4), [(0, 0), (1, 0), (1, 1), (0, 1)]):
    me.uv_layers[0].data[li].uv = uv
area = D.objects.new("tablet_active_area", me)
for c in tab.users_collection:
    c.objects.link(area)
area.parent = tab
area.matrix_parent_inverse = Matrix()
paper = np.ones((256, 384, 4), np.float32)
paper[..., :3] = (0.93, 0.90, 0.84)
art = D.images.get("screen_art_placeholder.png") or D.images.load(os.path.join(TEX, "screen_art_placeholder.png"))
area.data.materials.append(simple_mat("MAT_tablet_art", image=art, rough=0.4))
say("tablet_active_area", round(hw * 2, 2), "x", round(hh * 2, 2))

# ===========================================================================
# A7. Bảng ghim: 4 nhóm theo góc bảng
INTER = D.collections["INTERACTIVE"]
PIN = col("PINBOARD", INTER)
board = D.objects["BOARD"]
bc = board.matrix_world @ (sum((Vector(v) for v in board.bound_box), Vector()) / 8)
link_only(board, PIN)
board.name = "pinboard_board"
groups = {}
for o in list(D.collections["ROOM_pinboard"].objects):
    if not (o.name.startswith("Plane.0") or o.name.startswith("Push pin")):
        continue
    c = o.matrix_world @ (sum((Vector(v) for v in o.bound_box), Vector()) / 8)
    k = (1 if c.z > bc.z else 3) + (0 if c.x < bc.x else 1)  # 1 trên-trái, 2 trên-phải, 3 dưới-trái, 4 dưới-phải
    groups.setdefault(k, []).append(o)
for k in sorted(groups):
    root = D.objects.new(f"PINBOARD_c{k}", None)
    root.empty_display_size = 0.2
    PIN.objects.link(root)
    pts = [o.matrix_world.translation for o in groups[k]]
    root.location = sum(pts, Vector()) / len(pts)
    bpy.context.view_layer.update()  # empty nhóm phải có vị trí thật trước khi gắn con
    np_, nk = 0, 0
    for o in groups[k]:
        mwo = o.matrix_world.copy()
        link_only(o, PIN)
        o.parent = root
        o.matrix_world = mwo
        if o.name.startswith("Push"):
            nk += 1
            o.name = f"pin_c{k}_{nk:02d}"
        else:
            np_ += 1
            o.name = f"paper_c{k}_{np_:02d}"
    bpy.context.view_layer.update()
    say(f"PINBOARD_c{k}: {np_} papers, {nk} pins")
old_root = D.objects.get("Pinned-Up Papers")
if old_root and not old_root.children:
    D.objects.remove(old_root)

# A8. Đèn bàn: tách bóng đèn
lamp = D.objects["lamp"]
bulb = split_faces(lamp, {"lamp_light"}, "lamp_bulb")
say("lamp_bulb", "ok" if bulb else "MISSING")

# ===========================================================================
# B9. Công tắc tường – bên phải cửa sổ (bên trái bị bảng ghim + màn hình che khi nhìn chính diện)
DESKC = D.collections["DESK"]
SW = col("SWITCH", INTER)
WALL_Y = 1.08
sw_root = D.objects.new("SWITCH_root", None)
sw_root.empty_display_size = 0.15
SW.objects.link(sw_root)
sw_root.location = (4.30, WALL_Y, 3.00)  # dưới kệ trang trí (z 3.43+), không bị sách trên kệ che


def rounded_box(name, sx, sy, sz, bevel, segs=3):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz))
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=segs, affect="EDGES", profile=0.5)
    me = D.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    return me


plate = D.objects.new("switch_plate", rounded_box("switch_plate", 0.26, 0.035, 0.40, 0.012))
rocker = D.objects.new("switch_rocker", rounded_box("switch_rocker", 0.10, 0.04, 0.17, 0.012))
for o, y in ((plate, -0.0175), (rocker, -0.045)):
    SW.objects.link(o)
    o.parent = sw_root
    o.location = (0, y, 0)
rocker.rotation_euler = (math.radians(8), 0, 0)  # trạng thái "ngày"; đêm = -8°
plate.data.materials.append(simple_mat("MAT_switch_plate", color=(0.86, 0.83, 0.76), rough=0.45))
rocker.data.materials.append(simple_mat("MAT_switch_rocker", color=(0.80, 0.77, 0.70), rough=0.35))
say("switch at", tuple(sw_root.location))

# ===========================================================================
# B10. 6 cuốn sách portfolio
BOOK_COLORS = [  # sRGB: bìa / dải nhấn
    ((0.42, 0.52, 0.38), (0.86, 0.78, 0.55)),   # xanh rêu
    ((0.70, 0.36, 0.26), (0.95, 0.86, 0.68)),   # đất nung
    ((0.86, 0.66, 0.30), (0.36, 0.26, 0.18)),   # mù tạt
    ((0.22, 0.29, 0.40), (0.88, 0.80, 0.62)),   # xanh than
    ((0.90, 0.86, 0.76), (0.62, 0.34, 0.26)),   # kem
    ((0.48, 0.33, 0.42), (0.92, 0.82, 0.70)),   # mận
]
SEG = {"1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc"}


def lin(c):
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def draw_digit(img, ch, x0, y0, s, color):
    dw, dh = 7 * s, 12 * s
    segs = {"a": (x0, y0 + dh - s, dw, s), "d": (x0, y0, dw, s), "g": (x0, y0 + dh // 2 - s // 2, dw, s),
            "f": (x0, y0 + dh // 2, s, dh // 2), "b": (x0 + dw - s, y0 + dh // 2, s, dh // 2),
            "e": (x0, y0, s, dh // 2), "c": (x0 + dw - s, y0, s, dh // 2)}
    for k in SEG[ch]:
        x, y, w, h = segs[k]
        img[y:y + h, x:x + w, :3] = color


def jacket(i, cover, accent):
    """Ảnh bìa 512x384: [bìa sau | gáy | bìa trước] theo chiều ngang (sRGB, lưu PNG)."""
    W, H = 512, 384
    img = np.ones((H, W, 4), np.float32)
    img[..., :3] = cover
    rng = np.random.default_rng(i)
    img[..., :3] *= (0.96 + 0.04 * rng.random((H, W, 1)))  # vân giấy nhẹ
    sp0, sp1 = int(W * 0.45), int(W * 0.55)
    img[:, sp0:sp1, :3] *= 0.86  # gáy sẫm hơn
    for a, b in ((int(H * 0.16), int(H * 0.21)), (int(H * 0.80), int(H * 0.84))):
        img[a:b, :, :3] = accent  # 2 dải nhấn chạy quanh bìa
    s = 6
    draw_digit(img, str(i), sp0 + (sp1 - sp0 - 7 * s) // 2, int(H * 0.40), s, accent)        # số trên gáy
    draw_digit(img, str(i), int(W * 0.775) - 7 * 4, int(H * 0.45), 8, accent)               # số trên bìa trước
    return save_png(f"book_{i:02d}_cover", img, W, H)


pages_px = np.ones((64, 64, 4), np.float32)
pages_px[..., :3] = (0.93, 0.89, 0.80)
pages_px[::3, :, :3] = (0.86, 0.82, 0.73)
pages_img = save_png("book_pages", pages_px, 64, 64)
MAT_PAGES = simple_mat("MAT_book_pages", image=pages_img, rough=0.8)


def book_mesh(name, t, w, h):
    """Hộp sách: x = độ dày, y = bề rộng bìa (gáy ở -Y, hướng camera), z = cao. Gốc ở đáy-giữa."""
    xs, ys = (-t / 2, t / 2), (-w / 2, w / 2)
    V = [(x, y, z) for z in (0, h) for y in ys for x in xs]
    # chỉ số: v = z*4 + y*2 + x
    def q(a, b, c, d):
        return (a, b, c, d)
    F = {
        "back": q(0, 2, 6, 4),    # -X (bìa sau)
        "spine": q(0, 4, 5, 1),   # -Y (gáy)
        "front": q(1, 5, 7, 3),   # +X (bìa trước)
        "fore": q(2, 3, 7, 6),    # +Y (mép giấy)
        "top": q(4, 6, 7, 5),
        "bottom": q(0, 1, 3, 2),
    }
    me = D.meshes.new(name)
    me.from_pydata(V, [], list(F.values()))
    me.update()
    me.uv_layers.new(name="UVMap")
    uv = me.uv_layers[0].data
    regions = {  # (u0,u1) trên ảnh bìa; chiều v = chiều cao
        "back": (0.0, 0.45), "spine": (0.45, 0.55), "front": (0.55, 1.0)}
    for pi, key in enumerate(F):
        poly = me.polygons[pi]
        poly.material_index = 0 if key in regions else 1
        for li in poly.loop_indices:
            co = V[me.loops[li].vertex_index]
            if key in regions:
                u0, u1 = regions[key]
                if key == "spine":
                    a = (co[0] + t / 2) / t
                elif key == "back":
                    a = 1 - (co[1] + w / 2) / w
                else:
                    a = (co[1] + w / 2) / w
                uv[li].uv = (u0 + (u1 - u0) * a, co[2] / h)
            elif key == "fore":
                uv[li].uv = ((co[0] + t / 2) / t, co[2] / h)
            else:
                uv[li].uv = ((co[0] + t / 2) / t, (co[1] + w / 2) / w)
    # mặt lệch hướng -> đảo cho đúng
    me.normals_split_custom_set_from_vertices if False else None
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    return me


old_books = D.objects.get("BOOKS_root")
anchor = Vector((1.86, 0.18, 2.52))
if old_books:
    anchor = Vector((old_books.matrix_world.translation.x, 0.18, 2.52))
    for ch in list(old_books.children_recursive):
        D.objects.remove(ch)
    D.objects.remove(old_books)
BOOKS = col("BOOKS", INTER)
broot = D.objects.new("BOOKS_root", None)
broot.empty_display_size = 0.3
BOOKS.objects.link(broot)
broot.location = (1.86, 0.20, 2.525)
N_BOOKS = 4  # Chun chốt: 4 quyển
dims = [(0.15, 0.70, 1.02), (0.12, 0.66, 0.94), (0.17, 0.72, 1.05), (0.11, 0.62, 0.88), (0.14, 0.68, 0.98), (0.13, 0.64, 0.92)][:N_BOOKS]
x = -sum(d[0] for d in dims) / 2 - 0.012 * (N_BOOKS - 1) / 2
for i, ((t, w, h), (cov, acc)) in enumerate(zip(dims, BOOK_COLORS), start=1):
    me = book_mesh(f"book_{i:02d}", t, w, h)
    o = D.objects.new(f"book_{i:02d}", me)
    BOOKS.objects.link(o)
    o.parent = broot
    o.location = (x + t / 2, random.uniform(-0.03, 0.03), 0)
    o.rotation_euler = (0, 0, math.radians(random.uniform(-2.5, 2.5)))
    x += t + 0.012
    jm = simple_mat(f"MAT_book_{i:02d}_cover", image=jacket(i, cov, acc), rough=0.55)
    me.materials.append(jm)
    me.materials.append(MAT_PAGES)
say(f"books: {N_BOOKS} created")

# ===========================================================================
# B11. Cây: thay lá bằng thẻ lá
def leaf_texture(name, base, tip, seed):
    W, H = 256, 512
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    v = yy / (H - 1)                 # 0 cuống -> 1 ngọn
    u = (xx / (W - 1) - 0.5) * 2     # -1..1
    half = np.clip(np.sin(np.clip(v, 0, 1) * math.pi), 0, 1) ** 0.8 * (0.92 - 0.25 * v)  # dáng lá thuôn
    a = np.clip((half - np.abs(u)) * 40, 0, 1)
    rib = np.clip(1 - np.abs(u) * 30, 0, 1) * 0.25
    t = v[..., None]
    col_ = np.array(base)[None, None] * (1 - t) + np.array(tip)[None, None] * t
    shade = 0.82 + 0.18 * (1 - np.abs(u))[..., None]
    img = np.zeros((H, W, 4), np.float32)
    img[..., :3] = np.clip(col_ * shade + rib[..., None], 0, 1)
    img[..., 3] = a
    return save_png(name, img, W, H)


def avg_color(obj, mat_name, fallback):
    m = D.materials.get(mat_name)
    if m and m.node_tree:
        for n in m.node_tree.nodes:
            if n.type == "TEX_IMAGE" and n.image and n.image.size[0] > 0:
                px = np.empty(n.image.size[0] * n.image.size[1] * n.image.channels, np.float32)
                n.image.pixels.foreach_get(px)
                px = px.reshape(-1, n.image.channels)
                if n.image.channels == 4:
                    px = px[px[:, 3] > 0.5]
                c = px[:, :3].mean(0)
                return tuple(float(x) for x in c)
    return fallback


def cardify(obj, foliage_mats, count, leaf_len, name, base, tip):
    idx = [i for i, m in enumerate(obj.data.materials) if m and m.name in foliage_mats]
    if not idx:
        say("cardify skip", obj.name)
        return
    mw = obj.matrix_world
    polys = [p for p in obj.data.polygons if p.material_index in idx]
    areas = np.array([p.area for p in polys], np.float64)
    picks = np.random.default_rng(3).choice(len(polys), size=count, p=areas / areas.sum())
    centre = mw @ (sum((Vector(v) for v in obj.bound_box), Vector()) / 8)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    for k in picks:
        p = polys[k]
        pos = mw @ p.center
        n = (mw.to_3x3() @ p.normal).normalized()
        out = (pos - centre)
        out.z *= 0.4
        out = out.normalized() if out.length > 1e-4 else Vector((0, 0, 1))
        axis = (out * 0.7 + Vector((0, 0, 0.5)) + Vector([random.uniform(-0.35, 0.35) for _ in range(3)])).normalized()
        side = axis.cross(n if abs(axis.dot(n)) < 0.95 else Vector((0, 0, 1))).normalized()
        L = leaf_len * random.uniform(0.75, 1.25)
        Wd = L * 0.5
        base_pt = pos - axis * L * 0.15
        q = [base_pt - side * Wd / 2, base_pt + side * Wd / 2, base_pt + side * Wd / 2 + axis * L, base_pt - side * Wd / 2 + axis * L]
        vs = [bm.verts.new(mw.inverted() @ c) for c in q]
        f = bm.faces.new(vs)
        for loop, uv in zip(f.loops, [(0, 0), (1, 0), (1, 1), (0, 1)]):
            loop[uvl].uv = uv
        f.smooth = True
    me = D.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    leaves = D.objects.new(name, me)
    for c in obj.users_collection:
        c.objects.link(leaves)
    leaves.parent = obj.parent
    leaves.matrix_world = obj.matrix_world.copy()
    img = leaf_texture(name + "_tex", base, tip, 1)
    me.materials.append(simple_mat("MAT_" + name, image=img, rough=0.55, alpha=True))
    # xoá lá cũ khỏi mesh gốc (giữ chậu/bình)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    dead = [f for f in bm.faces if f.material_index in idx]
    bmesh.ops.delete(bm, geom=dead, context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.to_mesh(obj.data)
    bm.free()
    say(f"cardify {obj.name}: {len(polys)} leaf faces -> {count} cards; pot faces {len(obj.data.polygons)}")


for oname, mats, cnt, L, nm in (("plant.001", {"plant"}, 260, 0.20, "plant_vase_leaves"),
                                ("plant", {"plant.001"}, 200, 0.22, "plant_pot_leaves")):
    o = D.objects.get(oname)
    if o:
        c = avg_color(o, next(iter(mats)), (0.25, 0.4, 0.18))
        base = tuple(min(1, x * 0.75) for x in c)
        tip = tuple(min(1, x * 1.25 + 0.05) for x in c)
        cardify(o, mats, cnt, L, nm, base, tip)

# bình gốm vẫn quá dày -> giảm thêm (bình trơn, mất ít chi tiết)
vase = D.objects.get("plant.001")
if vase and len(vase.data.polygons) > 6000:
    mod = vase.modifiers.new("dec", "DECIMATE")
    mod.ratio = 6000 / len(vase.data.polygons)
    dg = bpy.context.evaluated_depsgraph_get()
    me = D.meshes.new_from_object(vase.evaluated_get(dg), depsgraph=dg)
    vase.modifiers.clear()
    vase.data = me
    say("vase decimated ->", len(me.polygons))
if vase:
    vase.name = "plant_vase"

# ===========================================================================
total = sum(len(o.data.polygons) for o in sc.objects if o.type == "MESH" and not o.hide_render)
say("total faces:", total, "| meshes:", sum(1 for o in sc.objects if o.type == "MESH"))
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True, relative_remap=True)
bpy.ops.file.make_paths_relative()
bpy.ops.wm.save_mainfile(compress=True)
if os.path.exists(OUT + "1"):
    os.remove(OUT + "1")
with open(os.path.join(os.path.dirname(OUT), "v005_cleanup_log.txt"), "w", encoding="utf-8") as f:
    f.write("\n".join(LOG))
say("saved", OUT)
