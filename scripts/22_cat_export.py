"""Xuất mèo từ file Chun làm animation (cat_anim.blend) ra web – mọi action trong file thành clip.

  blender -b "<CLOUD>\\blend\\cat_anim.blend" -P scripts/22_cat_export.py [-- --out <file.glb>] [--sheet <thư mục>]

  --out    mặc định web/models/cat.glb
  --sheet  render ảnh duyệt: mỗi clip 4 khung (đầu, 1/3, 2/3, cuối) nền trơn, góc CAM_meme + 1 sheet ghép
Hướng dẫn quy trình: Note/cat-anim-guide.md
"""
import math
import os
import sys

import bpy

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = argv[argv.index("--out") + 1] if "--out" in argv else os.path.join(ROOT, "web", "models", "cat.glb")
SHEET = argv[argv.index("--sheet") + 1] if "--sheet" in argv else None

scene = bpy.context.scene
arm = bpy.data.objects.get("CatRig") or next(o for o in bpy.data.objects if o.type == "ARMATURE")
meshes = [o for o in bpy.data.objects if o.type == "MESH" and o.parent == arm]
acts = [a for a in bpy.data.actions if a.slots]
print("Clip:")
for a in acts:
    print(f"  {a.name:16s} khung {int(a.frame_range[0])}-{int(a.frame_range[1])}" + ("  (lặp)" if a.use_cyclic else ""))

# ---------- xuất ----------
arm.animation_data.action = None
bpy.ops.object.mode_set(mode="OBJECT") if bpy.context.object and bpy.context.object.mode != "OBJECT" else None
bpy.ops.object.select_all(action="DESELECT")
for o in [arm] + meshes:
    o.select_set(True)
bpy.context.view_layer.objects.active = arm
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=OUT, export_format="GLB", use_selection=True,
    export_animations=True, export_animation_mode="ACTIONS", export_force_sampling=True,
    export_def_bones=False, export_yup=True, export_skins=True, export_morph=False,
    export_materials="EXPORT", export_cameras=False, export_lights=False,
)
print("CAT ->", OUT, os.path.getsize(OUT) // 1024, "KB")

# ---------- ảnh duyệt ----------
if SHEET:
    import numpy as np
    os.makedirs(SHEET, exist_ok=True)
    for o in bpy.data.objects:
        if o.name.startswith("REF_"):
            o.hide_render = True
    sc = scene
    sc.render.engine = "BLENDER_WORKBENCH"
    sc.display.shading.light = "STUDIO"
    sc.display.shading.color_type = "MATERIAL"
    sc.display.shading.show_object_outline = True
    sc.display.shading.show_cavity = True
    wd = bpy.data.worlds.new("bg")
    wd.color = (0.82, 0.8, 0.76)
    sc.world = wd
    sc.render.resolution_x, sc.render.resolution_y = 300, 300
    sc.render.use_stamp = True
    for a in dir(sc.render):
        if a.startswith("use_stamp_") and isinstance(getattr(sc.render, a), bool):
            setattr(sc.render, a, False)
    sc.render.use_stamp_note = True
    sc.render.stamp_font_size = 18
    sc.render.stamp_background = (1, 1, 1, 0)
    sc.render.stamp_foreground = (0.15, 0.15, 0.15, 1)
    sc.camera = bpy.data.objects.get("CAM_meme") or sc.camera
    files = []
    for a in acts:
        arm.animation_data.action = a
        arm.animation_data.action_slot = a.slots[0]
        f0, f1 = int(a.frame_range[0]), int(a.frame_range[1])
        for f in sorted({f0, f0 + (f1 - f0) // 3, f0 + 2 * (f1 - f0) // 3, f1}):
            sc.frame_set(f)
            sc.render.stamp_note_text = f"{a.name}  {f}/{f1}"
            p = os.path.join(SHEET, f"{a.name}_{f:03d}.png")
            sc.render.filepath = p
            bpy.ops.render.render(write_still=True)
            files.append(p)
    # ghép: mỗi hàng 4 khung = 1 clip
    tiles = [np.array(bpy.data.images.load(p).pixels[:]).reshape(300, 300, 4) for p in files]
    rows = [tiles[i:i + 4] + [np.ones((300, 300, 4))] * (4 - len(tiles[i:i + 4])) for i in range(0, len(tiles), 4)]
    img = np.concatenate([np.concatenate(r, axis=1) for r in reversed(rows)], axis=0)
    o = bpy.data.images.new("sheet", img.shape[1], img.shape[0])
    o.pixels = img.ravel()
    o.filepath_raw = os.path.join(SHEET, "_sheet.png")
    o.file_format = "PNG"
    o.save()
    print("SHEET ->", o.filepath_raw)
