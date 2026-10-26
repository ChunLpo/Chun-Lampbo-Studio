"""
06b – Đặt tranh tạm vào 8 khung ảnh trên tường trái (ảnh gốc trong khung bị mất từ file ban đầu).
Thay bằng tranh của Chun: đổi danh sách ART bên dưới rồi chạy lại.

Chạy:
  blender -b blend/Chun_desk_v006.blend -P scripts/06b_frame_art.py -- --out blend/Chun_desk_v006b.blend
"""
import argparse
import glob
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--out", required=True)
args = ap.parse_args(argv)
OUT = os.path.abspath(args.out)
PROJ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_memo = os.path.join(PROJ, "cloud_path.txt")   # thư mục tài nguyên (OneDrive: blend, refs, renders) – scripts/link_cloud.ps1
CLOUD = open(_memo, encoding="utf-8-sig").read().strip() if os.path.exists(_memo) else PROJ
TEX = os.path.join(os.path.dirname(OUT), "textures")

D = bpy.data
D.use_autopack = False

# tranh tạm: ảnh ref Midjourney + vài ref mood (thay bằng tranh của Chun)
ART = sorted(glob.glob(os.path.join(CLOUD, "refs", "MOOD", "midjourney_example", "*.png")))
ART += [os.path.join(CLOUD, "refs", "MOOD", n) for n in
        ("13d5cfdd5e10a4a9314f665195592922.jpg", "dc8b7a1f45d35919e47587c2dfe47575.jpg",
         "930e7d429af309e49b6a4c5105847efb.jpg")]
ART = [a for a in ART if os.path.exists(a)]


def load_art(i, src):
    """Thu nhỏ ≤1024px, lưu blend/textures/frame_art_N.jpg."""
    img = D.images.load(src, check_existing=False)
    w, h = img.size
    s = min(1.0, 1024 / max(w, h))
    if s < 1:
        img.scale(int(w * s), int(h * s))
    dst = os.path.join(TEX, f"frame_art_{i}.jpg")
    img.filepath_raw = dst
    img.file_format = "JPEG"
    img.save()
    D.images.remove(img)
    return D.images.load(dst)


def planar_uv(o, img_aspect):
    """UV 0..1 phủ mặt ảnh, cắt giữa ảnh cho đúng tỉ lệ khung."""
    me = o.data
    n = sum((p.normal * p.area for p in me.polygons), Vector()).normalized()
    up = Vector((0, 0, 1)) if abs(n.z) < 0.9 else Vector((0, 1, 0))
    v_ax = (up - n * up.dot(n)).normalized()
    u_ax = v_ax.cross(n).normalized()
    co = [v.co for v in me.vertices]
    us, vs = [c.dot(u_ax) for c in co], [c.dot(v_ax) for c in co]
    u0, u1, v0, v1 = min(us), max(us), min(vs), max(vs)
    fw, fh = max(1e-6, u1 - u0), max(1e-6, v1 - v0)
    # "cover": giữ tỉ lệ ảnh, cắt phần thừa
    frame_aspect = fw / fh
    su, sv = (1.0, frame_aspect / img_aspect) if img_aspect > frame_aspect else (img_aspect / frame_aspect, 1.0)
    if not me.uv_layers:
        me.uv_layers.new(name="UVMap")
    uv = me.uv_layers.active.data
    for p in me.polygons:
        for li in p.loop_indices:
            c = me.vertices[me.loops[li].vertex_index].co
            u = (c.dot(u_ax) - u0) / fw
            v = (c.dot(v_ax) - v0) / fh
            uv[li].uv = (0.5 + (u - 0.5) * su, 0.5 + (v - 0.5) * sv)


frames = sorted([o for o in D.objects if o.type == "MESH" and o.name.startswith("img-")], key=lambda o: o.name)
for i, o in enumerate(frames):
    src = ART[i % len(ART)]
    img = load_art(i + 1, src)
    m = D.materials.new(f"MAT_frame_art_{i + 1}")
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Roughness"].default_value = 0.7
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = img
    nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    o.data.materials.clear()
    o.data.materials.append(m)
    planar_uv(o, img.size[0] / max(1, img.size[1]))
    print("[06b]", o.name, "<-", os.path.basename(src))

bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True, relative_remap=True)
bpy.ops.file.make_paths_relative()
bpy.ops.wm.save_mainfile(compress=True)
if os.path.exists(OUT + "1"):
    os.remove(OUT + "1")
print("[06b] saved", OUT, "frames:", len(frames))
