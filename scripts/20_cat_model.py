"""Nặn con mèo đen (kiểu mèo trong meme vỗ tay) bằng script – lưới tứ giác, có vòng cạnh ở khớp để chuyển động mượt.

Chạy:  blender -b --factory-startup -P scripts/20_cat_model.py [-- --preview <thư mục>]
Ra:    <CLOUD>/blend/cat.blend   (mèo: Cat_body + Cat_eyes)
       <CLOUD>/assets/cat/cat_fur.png  (texture lông 1024 – Chun vẽ thêm lên file này)

Hướng: mèo nhìn +X, +Z lên, đứng trên z = 0 (cùng kích thước mèo tạm Quaternius -> CAT.scale giữ nguyên).
Cách dựng: thân + chân + đuôi + cổ = Skin modifier (ống tứ giác, mỗi đỉnh khung = 1 vòng cạnh),
đầu = khối cầu tứ giác nắn mõm/má, tai = chóp, mắt = cầu màu + đồng tử + đốm sáng.
Sửa dáng: chỉnh bảng SKELETON / HEAD / EYE bên dưới rồi chạy lại.
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_memo = os.path.join(ROOT, "cloud_path.txt")
CLOUD = open(_memo, encoding="utf-8-sig").read().strip() if os.path.exists(_memo) else ROOT
OUT_BLEND = os.path.join(CLOUD, "blend", "cat.blend")
OUT_TEX = os.path.join(CLOUD, "assets", "cat", "cat_fur.png")
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PREVIEW = argv[argv.index("--preview") + 1] if "--preview" in argv else None

# ---------------- màu ----------------
FUR = (0.022, 0.021, 0.026)        # lông đen hơi lạnh
NOSE = (0.06, 0.035, 0.04)
IRIS = (0.9, 0.58, 0.03)           # mắt vàng hổ phách (như mèo trong clip)
IRIS_RIM = (0.42, 0.33, 0.04)
PUPIL = (0.005, 0.005, 0.006)
SHINE = (1.0, 1.0, 1.0)

# ---------------- khung thân (Skin modifier) ----------------
# Mỗi chuỗi = 1 ống riêng (không rẽ nhánh -> không gãy góc). Chân / đuôi bắt đầu từ BÊN TRONG thân.
# điểm: (x, y, z), bán kính (ngang, đứng). Chuỗi có tên kết thúc ".L" được lật sang bên phải (.R)
CHAINS = {
    "torso": [((-1.5, 0, 1.72), (0.36, 0.4)), ((-1.05, 0, 1.68), (0.62, 0.6)), ((-0.2, 0, 1.72), (0.7, 0.7)), ((0.58, 0, 1.8), (0.64, 0.68)),
              ((1.02, 0, 2.15), (0.47, 0.47)), ((1.3, 0, 2.5), (0.38, 0.38)), ((1.55, 0, 2.75), (0.3, 0.3))],
    "arm.L": [((0.62, 0.24, 1.75), (0.3, 0.3)), ((0.72, 0.38, 1.42), (0.28, 0.3)), ((0.7, 0.4, 0.8), (0.19, 0.19)),
              ((0.75, 0.4, 0.26), (0.14, 0.14)), ((0.9, 0.4, 0.1), (0.18, 0.1))],
    "leg.L": [((-0.92, 0.26, 1.72), (0.38, 0.38)), ((-0.95, 0.4, 1.35), (0.37, 0.4)), ((-0.7, 0.42, 0.85), (0.22, 0.23)),
              ((-1.15, 0.42, 0.38), (0.14, 0.14)), ((-0.92, 0.42, 0.1), (0.18, 0.1))],
    "tail": [((-1.35, 0, 1.85), (0.2, 0.2)), ((-1.8, 0, 2.0), (0.16, 0.16)), ((-2.15, 0, 2.5), (0.145, 0.145)),
             ((-2.35, 0, 3.05), (0.13, 0.13)), ((-2.35, 0, 3.6), (0.11, 0.11)), ((-2.2, 0, 4.0), (0.08, 0.08)),
             ((-2.0, 0, 4.15), (0.04, 0.04))],
}

HEAD_C = Vector((1.72, 0, 2.86))   # tâm đầu
HEAD_R = Vector((0.6, 0.7, 0.56))  # bán kính (dài, rộng, cao)
EYE = {"pos": Vector((0.43, 0.28, 0.08)), "r": 0.15}  # so với tâm đầu (bên trái; bên phải lật Y)


def clean_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, rough=0.6, tex=None, emit=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = rough
    if emit:
        bsdf.inputs["Emission Color"].default_value = (*color, 1)
        bsdf.inputs["Emission Strength"].default_value = emit
    if tex:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = tex
        nt.links.new(t.outputs["Color"], bsdf.inputs["Base Color"])
    m.diffuse_color = (*color, 1)
    return m


def skin_chain(name, pts):
    me = bpy.data.meshes.new(name)
    me.from_pydata([p for p, _ in pts], [(i, i + 1) for i in range(len(pts) - 1)], [])
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    skin = ob.modifiers.new("skin", "SKIN")
    skin.use_smooth_shade = True
    for i, (_, r) in enumerate(pts):
        sv = me.skin_vertices[0].data[i]
        sv.radius = r
        sv.use_root = i == 0
    sub = ob.modifiers.new("sub", "SUBSURF")
    sub.levels = 1
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.modifier_apply(modifier="skin")
    bpy.ops.object.modifier_apply(modifier="sub")
    return ob


def body_parts():
    out = []
    for name, pts in CHAINS.items():
        out.append(skin_chain(name, pts))
        if name.endswith(".L"):
            out.append(skin_chain(name[:-2] + ".R", [((p[0], -p[1], p[2]), r) for p, r in pts]))
    return out


def quad_sphere(name, subdiv=3):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.0)
    for _ in range(subdiv):
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True)
    for v in bm.verts:
        v.co = v.co.normalized()
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return me


def head_mesh():
    me = quad_sphere("CatHead", 3)
    for v in me.vertices:
        p = v.co.copy()          # trên mặt cầu bán kính 1
        front = max(0.0, p.x)
        low = max(0.0, -p.z)
        # má phồng ở nửa dưới, đỉnh đầu hơi dẹt
        p.y *= 1.0 + 0.1 * low
        if p.z > 0:
            p.z *= 0.92
        # mõm: phần trước-dưới nhô ra, ngắn và tròn (mèo stylized)
        m = front ** 3 * (1 - abs(p.y) * 1.3) * max(0.0, 1 - (p.z + 0.25) ** 2 * 3)
        p.x += 0.22 * max(0.0, m)
        # cằm nhỏ, hàm dưới thu lại
        if p.z < -0.6:
            p.x -= 0.08 * (-p.z - 0.6) * 4
        v.co = Vector((p.x * HEAD_R.x, p.y * HEAD_R.y, p.z * HEAD_R.z)) + HEAD_C
    ob = bpy.data.objects.new("Cat_head", me)
    bpy.context.scene.collection.objects.link(ob)
    for f in me.polygons:
        f.use_smooth = True
    return ob


def cone(name, r, h, seg=8):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=0.0, depth=h)
    bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > 1e-4], cuts=2)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    for f in me.polygons:
        f.use_smooth = True
    return ob


def ears():
    out = []
    for s in (1, -1):
        e = cone("Cat_ear", 0.3, 0.56)
        e.data.transform(Matrix.Diagonal((1.0, 1.0, 1.0, 1.0)) @ Matrix.Scale(0.55, 4, Vector((1, 0, 0))))  # dẹt theo trục trước-sau
        e.rotation_euler = (math.radians(-14 * s), math.radians(-8), math.radians(10 * s))
        e.location = HEAD_C + Vector((-0.04, 0.36 * s, HEAD_R.z * 0.8))
        out.append(e)
    return out


def nose():
    me = quad_sphere("CatNose", 2)
    me.transform(Matrix.Diagonal((0.05, 0.075, 0.045, 1)))
    ob = bpy.data.objects.new("Cat_nose", me)
    bpy.context.scene.collection.objects.link(ob)
    # đặt trên chóp mõm
    tip = max((v.co for v in bpy.data.objects["Cat_head"].data.vertices if abs(v.co.y) < 0.05), key=lambda c: c.x)
    ob.location = Vector((tip.x - 0.02, 0, tip.z + 0.06))
    for f in me.polygons:
        f.use_smooth = True
    return ob


def eyes(mats):
    parts = []
    for s in (1, -1):
        c = HEAD_C + Vector((EYE["pos"].x, EYE["pos"].y * s, EYE["pos"].z))
        look = Vector((1.0, 0.42 * s, 0.05)).normalized()  # mắt nhìn hơi chéo ra ngoài
        rot = look.to_track_quat("X", "Z").to_matrix().to_4x4()
        r = EYE["r"]
        for nm, scl, off, mat in (
            ("ball", (r, r, r), 0.0, "Iris"),
            ("pupil", (r * 0.3, r * 0.38, r * 0.62), r * 0.84, "Pupil"),
            ("shine", (r * 0.12, r * 0.18, r * 0.18), r * 0.9, "Shine"),
        ):
            me = quad_sphere("eye_" + nm, 2)
            me.transform(Matrix.Diagonal((*scl, 1)))
            ob = bpy.data.objects.new("eye_" + nm, me)
            bpy.context.scene.collection.objects.link(ob)
            m = Matrix.Translation(c) @ rot
            if nm == "shine":
                m = m @ Matrix.Translation(Vector((off, 0.3 * r * s * 0 + 0.25 * r, 0.35 * r)))
            else:
                m = m @ Matrix.Translation(Vector((off, 0, 0)))
            ob.matrix_world = m
            ob.data.materials.append(mats[mat])
            for f in me.polygons:
                f.use_smooth = True
            parts.append(ob)
    # vòng màu đậm quanh tròng: tô các mặt phía sau của cầu mắt (khuất trong đầu) -> không cần
    return parts


def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = name
    o.data.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return o


def uv_and_texture(ob, mat):
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.02)
    bpy.ops.object.mode_set(mode="OBJECT")


def fur_texture():
    os.makedirs(os.path.dirname(OUT_TEX), exist_ok=True)
    if os.path.exists(OUT_TEX):            # Chun đã vẽ -> giữ nguyên, không ghi đè
        return bpy.data.images.load(OUT_TEX)
    img = bpy.data.images.new("cat_fur", 1024, 1024)
    lin = [c ** (1 / 2.2) for c in FUR]   # ảnh sRGB
    img.pixels = [*lin, 1.0] * (1024 * 1024)
    img.filepath_raw = OUT_TEX
    img.file_format = "PNG"
    img.save()
    return img


def preview(folder):
    os.makedirs(folder, exist_ok=True)
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in {e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items} else "BLENDER_EEVEE"
    sc.render.resolution_x, sc.render.resolution_y = 640, 640
    world = bpy.data.worlds.new("w")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.52, 0.5, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 1.0
    sc.world = world
    for nm, loc, energy in (("key", (6, -5, 8), 900), ("rim", (-6, 4, 6), 500)):
        ld = bpy.data.lights.new(nm, "AREA")
        ld.energy, ld.size = energy, 4
        lo = bpy.data.objects.new(nm, ld)
        lo.location = loc
        lo.rotation_euler = (Vector((0.4, 0, 2.2)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        sc.collection.objects.link(lo)
    cd = bpy.data.cameras.new("cam")
    cd.lens = 70
    cam = bpy.data.objects.new("cam", cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    views = {"front34": (7.5, -9.0, 4.2), "side": (0.2, -14.0, 2.4), "front": (13.0, 0.0, 3.0), "face": (6.0, -2.2, 3.4)}
    for nm, loc in views.items():
        tgt = HEAD_C if nm == "face" else Vector((0.1, 0, 1.9))
        cam.location = loc
        cam.rotation_euler = (tgt - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        cd.lens = 120 if nm == "face" else 70
        sc.render.filepath = os.path.join(folder, f"cat_{nm}.png")
        bpy.ops.render.render(write_still=True)
    # lưới (wireframe) để kiểm tra vòng cạnh
    sc.render.engine = "BLENDER_WORKBENCH"
    sc.display.shading.show_object_outline = False
    sc.display.shading.light = "MATCAP"
    for o in sc.objects:
        if o.type == "MESH":
            w = o.modifiers.new("wf", "WIREFRAME")
            w.thickness = 0.008
            w.use_replace = False
    cam.location = (0.2, -14.0, 2.4)
    cam.rotation_euler = (Vector((0.0, 0, 2.1)) - Vector(cam.location)).to_track_quat("-Z", "Y").to_euler()
    cd.lens = 70
    sc.render.filepath = os.path.join(folder, "cat_wire.png")
    bpy.ops.render.render(write_still=True)
    for o in sc.objects:
        if o.type == "MESH" and "wf" in o.modifiers:
            o.modifiers.remove(o.modifiers["wf"])


def main():
    clean_scene()
    tex = fur_texture()
    mats = {
        "Fur": make_mat("Fur", FUR, 0.75, tex),
        "Nose": make_mat("Nose", NOSE, 0.4),
        "Iris": make_mat("Iris", IRIS, 0.15, emit=0.05),
        "Pupil": make_mat("Pupil", PUPIL, 0.1),
        "Shine": make_mat("Shine", SHINE, 0.1, emit=1.0),
    }
    head = head_mesh()
    parts = [*body_parts(), head, *ears()]
    nz = nose()
    for o in parts:
        o.data.materials.clear()
        o.data.materials.append(mats["Fur"])
    nz.data.materials.append(mats["Nose"])
    cat = join(parts + [nz], "Cat_body")
    uv_and_texture(cat, mats["Fur"])
    eye = join(eyes(mats), "Cat_eyes")
    tris = sum(len(p.vertices) - 2 for p in cat.data.polygons) + sum(len(p.vertices) - 2 for p in eye.data.polygons)
    quads = sum(1 for p in cat.data.polygons if len(p.vertices) == 4)
    print(f"CATMODEL body faces={len(cat.data.polygons)} quads={quads} tris_total={tris} dims={tuple(round(d, 2) for d in cat.dimensions)}")
    os.makedirs(os.path.dirname(OUT_BLEND), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
    print("CATMODEL saved", OUT_BLEND)
    if PREVIEW:
        preview(PREVIEW)  # sau khi lưu: đèn / camera xem trước không vào file


main()
