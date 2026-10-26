"""
Kiểm tra UV "Lightmap" có bị chồng giữa các vật trong 1 atlas không (chồng = 2 vật tranh cùng pixel -> vệt đen/sai sáng).
Chạy: blender -b <file>.blend -P scripts/diag_uv_overlap.py -- [atlas] [grid]
"""
import sys

import bpy
import numpy as np

a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ATLAS = a[0] if a else "props"
G = int(a[1]) if len(a) > 1 else 1024
owner = np.full((G, G), -1, np.int32)
clash = {}
names = []
for o in bpy.context.scene.objects:
    if o.type != "MESH" or o.get("lm_atlas") != ATLAS or "Lightmap" not in o.data.uv_layers:
        continue
    oid = len(names)
    names.append(o.name)
    me = o.data
    me.calc_loop_triangles()
    uv = np.empty(len(me.loops) * 2, np.float32)
    me.uv_layers["Lightmap"].data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 2) * G
    tri = np.empty(len(me.loop_triangles) * 3, np.int32)
    me.loop_triangles.foreach_get("loops", tri)
    mine = np.zeros((G, G), bool)
    for t in tri.reshape(-1, 3):
        p = uv[t]
        x0, y0 = np.floor(p.min(0)).astype(int)
        x1, y1 = np.ceil(p.max(0)).astype(int)
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, G - 1), min(y1, G - 1)
        if x1 < x0 or y1 < y0:
            continue
        ys, xs = np.mgrid[y0:y1 + 1, x0:x1 + 1]
        cx, cy = xs + 0.5, ys + 0.5
        (ax, ay), (bx, by), (qx, qy) = p
        d = (by - qy) * (ax - qx) + (qx - bx) * (ay - qy)
        if abs(d) < 1e-9:
            continue
        l1 = ((by - qy) * (cx - qx) + (qx - bx) * (cy - qy)) / d
        l2 = ((qy - ay) * (cx - qx) + (ax - qx) * (cy - qy)) / d
        inside = (l1 >= 0) & (l2 >= 0) & (l1 + l2 <= 1)
        mine[ys[inside], xs[inside]] = True
    other = owner[mine]
    for j in np.unique(other[other >= 0]):
        clash[(names[j], o.name)] = clash.get((names[j], o.name), 0) + int((other == j).sum())
    owner[mine & (owner < 0)] = oid
print(f"OVL atlas={ATLAS} objects={len(names)} grid={G} clashing pairs={len(clash)}")
for (a_, b_), n in sorted(clash.items(), key=lambda x: -x[1])[:20]:
    print(f"OVL {n:7d} cells  {a_}  <->  {b_}")
