"""Sửa thẳng trên file final (Chun: không tạo thêm file .blend, lưu đè blend/Chun_desk_v008_final.blend).
  1. Bút Wacom (pen_buttons + pen_nib) nâng lên / lùi ra khỏi mặt bàn + sách.
  2. Công tắc ngày/đêm vật lý: hiện lại, đặt sát mặt tường tại vị trí SWITCH_root Chun đã đặt.
  3. Tách 2 núm radio (radio_button) thành radio_knob_L / radio_knob_R (núm trái bật/tắt, núm phải đổi bài).
Không cần bake lại: các vật này có lightmap riêng (bút, núm) hoặc lấy ánh sáng tại chỗ (công tắc).

Chạy:  blender -b blend/Chun_desk_v008_final.blend -P scripts/11_final_edits.py
"""
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

D = bpy.data
WALL_FRONT_Y = None  # tính từ mặt tường


def world_bbox(o):
    cs = [o.matrix_world @ Vector(c) for c in o.bound_box]
    return Vector([min(c[i] for c in cs) for i in range(3)]), Vector([max(c[i] for c in cs) for i in range(3)])


def tree(o):
    dg = bpy.context.evaluated_depsgraph_get()
    me = o.evaluated_get(dg).to_mesh()
    t = BVHTree.FromPolygons([o.matrix_world @ v.co for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
    o.evaluated_get(dg).to_mesh_clear()
    return t


def hits(o, others):
    t = tree(o)
    out = []
    for x in others:
        a0, a1 = world_bbox(o)
        b0, b1 = world_bbox(x)
        if any(a1[i] < b0[i] or b1[i] < a0[i] for i in range(3)):
            continue
        if t.overlap(tree(x)):
            out.append(x.name)
    return out


# ---------------------------------------------------------------- 1. bút Wacom
pen = D.objects.get("pen_buttons")
nib = D.objects.get("pen_nib")
if pen:
    near = [o for o in bpy.context.scene.objects if o.type == "MESH" and o.visible_get() and o not in (pen, nib)
            and (o.name.startswith("book_") or o.name in ("desk_table", "drawing_tablet") or "book" in o.name.lower())]
    moved = Vector()
    for _ in range(12):  # nâng từng 5 mm, tối đa 6 cm
        h = hits(pen, near)
        if not h:
            break
        step = Vector((0, 0, 0.005))
        pen.location += step
        if nib and not nib.parent:
            nib.location += step
        moved += step
        bpy.context.view_layer.update()
    for _ in range(20):  # còn chạm sách -> lùi sang trái (x-) từng 1 cm
        h = [n for n in hits(pen, near) if "book" in n.lower()]
        if not h:
            break
        step = Vector((-0.01, 0, 0))
        pen.location += step
        if nib and not nib.parent:
            nib.location += step
        moved += step
        bpy.context.view_layer.update()
    print("[11] bút dời", tuple(round(v, 3) for v in moved), "còn chạm:", hits(pen, near))

# ---------------------------------------------------------------- 2. công tắc
wall = D.objects["wall"]
WALL_FRONT_Y = world_bbox(wall)[0].y
root = D.objects.get("SWITCH_root")
if root:
    kids = [c for c in root.children_recursive]
    for c in kids:
        c.hide_set(False)
        c.hide_render = False
    bpy.context.view_layer.update()
    back = max(world_bbox(c)[1].y for c in kids if c.type == "MESH")
    root.location.y += (WALL_FRONT_Y - 0.002) - back  # mặt sau tấm công tắc chạm mặt tường
    bpy.context.view_layer.update()
    print("[11] công tắc tại", tuple(round(v, 3) for v in root.matrix_world.translation),
          "mặt sau y", round(max(world_bbox(c)[1].y for c in kids if c.type == "MESH"), 3), "tường y", round(WALL_FRONT_Y, 3))

# ---------------------------------------------------------------- 3. tách núm radio
rb = D.objects.get("radio_button")
if rb and not D.objects.get("radio_knob_L"):
    bpy.ops.object.select_all(action="DESELECT")
    rb.hide_set(False)
    rb.select_set(True)
    bpy.context.view_layer.objects.active = rb
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.separate(type="LOOSE")
    bpy.ops.object.mode_set(mode="OBJECT")
    parts = [o for o in bpy.context.selected_objects]
    for o in parts:
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")  # gốc giữa núm -> phóng to/nổi lên tại chỗ
    parts.sort(key=lambda o: o.matrix_world.translation.x)
    parts[0].name = "radio_knob_L"
    parts[-1].name = "radio_knob_R"
    print("[11] núm radio:", [(o.name, round(o.matrix_world.translation.x, 3)) for o in parts])

bpy.ops.wm.save_mainfile(compress=True)
print("[11] saved (ghi đè)", bpy.data.filepath)
