"""Sửa theo góp ý Chun (v006b -> v006c), trước lần bake chất lượng cao:
  1. Hộc kéo trên bên phải (desk_drawer_1) + cửa tủ trái (desk_drawer_side) lẹm vào mặt bàn
     -> thu chiều cao (giữ đáy) cho đỉnh nằm dưới mặt bàn 2 mm.
  2. iPad đâm vào bậu cửa sổ + chậu xương rồng -> đẩy sang phải (và ra trước một chút).
  3. Công tắc ngày/đêm chuyển thành nút trên giao diện web -> ẩn công tắc 3D (bake lại sẽ hết vết bóng trên tường).

Chạy:  blender -b blend/Chun_desk_v006b.blend -P scripts/10_fixes.py
"""
import os

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_memo = os.path.join(ROOT, "cloud_path.txt")   # thư mục tài nguyên (OneDrive: blend, refs, renders) – scripts/link_cloud.ps1
CLOUD = open(_memo, encoding="utf-8-sig").read().strip() if os.path.exists(_memo) else ROOT
OUT = os.path.join(CLOUD, "blend", "Chun_desk_v006c.blend")
IPAD_MOVE = Vector((0.25, 0.0, 0.0))    # Blender: x sang phải (tránh chậu xương rồng sau lưng)
GAP = 0.002

sc = bpy.context.scene
dg = bpy.context.evaluated_depsgraph_get()


def world_bbox(o):
    cs = [o.matrix_world @ Vector(c) for c in o.bound_box]
    return Vector([min(c[i] for c in cs) for i in range(3)]), Vector([max(c[i] for c in cs) for i in range(3)])


def tree(o):
    me = o.evaluated_get(dg).to_mesh()
    t = BVHTree.FromPolygons([o.matrix_world @ v.co for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
    o.evaluated_get(dg).to_mesh_clear()
    return t


def overlaps(o, names):
    t = tree(o)
    return {n: len(t.overlap(tree(bpy.data.objects[n]))) for n in names if n in bpy.data.objects}


# 1. hộc tủ: thu chiều cao theo trục Z thế giới, giữ đáy
table = bpy.data.objects["desk_table"]
for n in ("desk_drawer_1", "desk_drawer_side"):
    o = bpy.data.objects[n]
    lo, hi = world_bbox(o)
    # mặt dưới mặt bàn ngay trên hộc: điểm thấp nhất của desk_table trong phạm vi x/y của hộc
    me = table.evaluated_get(dg).to_mesh()
    zs = [(table.matrix_world @ v.co).z for v in me.vertices]
    pts = [table.matrix_world @ v.co for v in me.vertices]
    under = [p.z for p in pts if lo.x - 0.05 <= p.x <= hi.x + 0.05 and lo.y - 0.05 <= p.y <= hi.y + 0.05 and p.z > lo.z + 0.3]
    table.evaluated_get(dg).to_mesh_clear()
    top_limit = (min(under) if under else min(zs)) - GAP
    if hi.z <= top_limit:
        print("[10]", n, "không lẹm")
        continue
    k = (top_limit - lo.z) / (hi.z - lo.z)
    # scale quanh đáy: dời gốc tạm bằng cách sửa vertex trong không gian thế giới
    mw = o.matrix_world.copy()
    inv = mw.inverted()
    for v in o.data.vertices:
        w = mw @ v.co
        w.z = lo.z + (w.z - lo.z) * k
        v.co = inv @ w
    o.data.update()
    print(f"[10] {n}: cao {hi.z - lo.z:.3f} -> {top_limit - lo.z:.3f} (x{k:.3f})")

# 2. iPad
ipad = bpy.data.objects["ipad"]
ORIG_IPAD = ipad.location.copy()
ipad.location += IPAD_MOVE
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
# (không đẩy ra trước: sẽ đè bảng vẽ Wacom; chân đế chạm bậu cửa nằm khuất sau bàn)
print("[10] iPad dời tổng:", tuple(round(v, 3) for v in (ipad.location - ORIG_IPAD)))

# 4. khung cửa sổ: mặt trước thanh trên / cột trái / bậu bị lật pháp tuyến (quay vào tường)
#    -> bake ra đen, khung 2 màu. Tính lại pháp tuyến hướng ra ngoài.
import bmesh
wf = bpy.data.objects["window_frame"]
bm = bmesh.new()
bm.from_mesh(wf.data)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.to_mesh(wf.data)
bm.free()
wf.data.update()
nm = wf.matrix_world.to_3x3().inverted().transposed()
room_side = [p for p in wf.data.polygons if abs((nm @ p.normal).normalized().y) > 0.9 and (wf.matrix_world @ p.center).y < 1.0]
print("[10] khung cửa: mặt phía phòng hướng -y:", sum((nm @ p.normal).y < 0 for p in room_side), "/", len(room_side))

# 5. bỏ chữ DELL: miếng logo riêng + ảnh logo trộn trong vật liệu vỏ màn hình
lg = bpy.data.objects.get("monitor_logo")
if lg:
    lg.hide_set(True)
    lg.hide_render = True
mat = bpy.data.materials.get("metallic paint.logo")
if mat:
    nt = mat.node_tree
    logo_img = next((n for n in nt.nodes if n.type == "TEX_IMAGE" and n.image and "dell" in n.image.name.lower()), None)
    if logo_img:
        # cắt mọi dây đi ra từ ảnh logo và các nút ngay sau nó (HSV -> Mix Shader Fac / Bump / Invert)
        downstream = {logo_img} | {l.to_node for l in nt.links if l.from_node == logo_img and l.to_node.type == "HUE_SAT"}
        for l in [l for l in nt.links if l.from_node in downstream]:
            to = l.to_socket
            nt.links.remove(l)
            if to.node.type == "MIX_SHADER" and to.name == "Fac":
                to.default_value = 0.0          # chỉ còn lớp sơn
            elif to.node.type == "BUMP":
                to.default_value = 0.0
            elif to.node.type == "INVERT":
                to.default_value = (0, 0, 0, 1)  # như vùng không có logo
    print("[10] bỏ logo DELL:", bool(lg), bool(mat and logo_img))

# 3. ẩn công tắc 3D (08_export_web bỏ qua vật ẩn; 07_bake không bake vật ẩn)
sw = bpy.data.objects.get("SWITCH_root")
if sw:
    for o in [sw] + list(sw.children_recursive):
        o.hide_set(True)
        o.hide_render = True
    print("[10] ẩn công tắc:", [sw.name] + [c.name for c in sw.children_recursive])

bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
for n in ("desk_drawer_1", "desk_drawer_side"):
    print("[10] kiểm tra", n, overlaps(bpy.data.objects[n], ["desk_table"]))
for o in [ipad] + list(ipad.children_recursive):
    if o.type == "MESH":
        print("[10] kiểm tra", o.name, overlaps(o, ["window_frame", "window_cactus", "monitor_bezel", "monitor_housing", "drawing_tablet"]))

bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=False)
print("[10] saved", OUT)
