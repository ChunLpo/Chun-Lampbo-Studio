"""
Chẩn đoán lightmap: liệt kê vật bake ra quá tối (đen) – lấy mẫu tại TÂM từng mặt (theo diện tích).
Chạy: blender -b blend/Chun_desk_v007_baked.blend -P scripts/diag_lightmap.py -- [atlas,...] [mood]
"""
import sys

import bpy
import numpy as np

a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ATLASES = (a[0] if a else "props,desk,glossy").split(",")
MOOD = a[1] if len(a) > 1 else "day"
D = bpy.data

for ATLAS in ATLASES:
    try:
        img = D.images.load(bpy.path.abspath(f"//bake/lm_{ATLAS}_{MOOD}.exr"))
    except RuntimeError:
        print("DIAG missing", ATLAS)
        continue
    W, H = img.size
    if W < 64:
        print("DIAG placeholder", ATLAS)
        continue
    px = np.empty(W * H * 4, np.float32)
    img.pixels.foreach_get(px)
    lum = px.reshape(H, W, 4)[..., :3] @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    rows = []
    for o in bpy.context.scene.objects:
        if o.type != "MESH" or o.get("lm_atlas") != ATLAS or "Lightmap" not in o.data.uv_layers:
            continue
        me = o.data
        uv = np.empty(len(me.loops) * 2, np.float32)
        me.uv_layers["Lightmap"].data.foreach_get("uv", uv)
        uv = uv.reshape(-1, 2)
        start = np.empty(len(me.polygons), np.int64)
        total = np.empty(len(me.polygons), np.int64)
        area = np.empty(len(me.polygons), np.float32)
        me.polygons.foreach_get("loop_start", start)
        me.polygons.foreach_get("loop_total", total)
        me.polygons.foreach_get("area", area)
        cen = np.add.reduceat(uv, start) / total[:, None]  # tâm mỗi mặt trên UV
        xs = np.clip((cen[:, 0] * W).astype(int), 0, W - 1)
        ys = np.clip((cen[:, 1] * H).astype(int), 0, H - 1)
        v = lum[ys, xs]
        w = area / max(area.sum(), 1e-9)
        dark = float((w * (v < 0.01)).sum())  # % diện tích gần như đen
        rows.append((dark, float(np.average(v, weights=w + 1e-12)), o.name, len(me.polygons),
                     sorted({m.name.split("__")[0] for m in me.materials if m})[:3]))
    rows.sort(reverse=True)
    print(f"DIAG ===== {ATLAS} {MOOD}: {len(rows)} objects")
    for r in rows[:18]:
        print(f"DIAG dark={r[0]*100:5.1f}%  mean={r[1]:.3f}  {r[2]:<28} faces={r[3]:<6} {r[4]}")
