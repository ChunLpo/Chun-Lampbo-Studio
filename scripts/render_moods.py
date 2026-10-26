"""
Render nhanh mọi mood × camera + ghép 1 tấm tổng (contact sheet) để duyệt.

Chạy:
  blender -b blend/Chun_desk_v002.blend -P scripts/render_moods.py -- --out renders/v002
      [--moods golden,dusk,morning] [--cams CAM_hero,CAM_front] [--res 960] [--samples 48]

Kết quả: renders/v002_<mood>_<cam>.jpg  và  renders/v002_SHEET.jpg
"""
import argparse
import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import moods  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--out", required=True)
ap.add_argument("--moods", default="day,night")
ap.add_argument("--cams", default="CAM_front,CAM_hero,CAM_close")
ap.add_argument("--res", type=int, default=960)
ap.add_argument("--samples", type=int, default=48)
ap.add_argument("--engine", default="EEVEE")
args = ap.parse_args(argv)

sc = bpy.context.scene
r = sc.render
if args.engine.upper().startswith("EEVEE"):
    r.engine = "BLENDER_EEVEE"
    sc.eevee.taa_render_samples = args.samples
else:
    r.engine = "CYCLES"
    sc.cycles.samples = args.samples
r.resolution_x = args.res
r.resolution_y = round(args.res * 9 / 16)
r.resolution_percentage = 100
r.image_settings.file_format = "JPEG"
r.image_settings.quality = 88

out = os.path.abspath(args.out)
os.makedirs(os.path.dirname(out), exist_ok=True)
mood_list = [m for m in args.moods.split(",") if m]
cam_list = [c for c in args.cams.split(",") if c and c in bpy.data.objects]
grid = []
for m in mood_list:
    moods.set_mood(m)
    row = []
    for c in cam_list:
        sc.camera = bpy.data.objects[c]
        r.filepath = f"{out}_{m}_{c}.jpg"
        bpy.ops.render.render(write_still=True)
        print("WROTE", r.filepath)
        row.append(r.filepath)
    grid.append(row)

# contact sheet (half size thumbnails)
tw, th = args.res // 2, round(args.res * 9 / 16) // 2
pad = 6
H = len(grid) * (th + pad) + pad
W = len(cam_list) * (tw + pad) + pad
sheet = np.full((H, W, 4), 0.08, np.float32)
sheet[..., 3] = 1
for i, row in enumerate(grid):
    for j, path in enumerate(row):
        im = bpy.data.images.load(path)
        im.scale(tw, th)
        px = np.empty(tw * th * 4, np.float32)
        im.pixels.foreach_get(px)
        px = px.reshape(th, tw, 4)
        y0 = H - (i + 1) * (th + pad)  # images are bottom-up
        x0 = pad + j * (tw + pad)
        sheet[y0:y0 + th, x0:x0 + tw] = px
        bpy.data.images.remove(im)
img = bpy.data.images.new("SHEET", W, H, alpha=False)
img.pixels.foreach_set(sheet.ravel())
img.filepath_raw = f"{out}_SHEET.jpg"
img.file_format = "JPEG"
img.save()
print("WROTE", img.filepath_raw, "rows =", mood_list, "cols =", cam_list)
