"""
Render ảnh preview nhẹ (EEVEE, độ phân giải thấp) cho từng camera.

Cách chạy:
  blender -b <file.blend> -P scripts/render_preview.py -- --out renders/v000 [--cams camA,camB] [--res 960] [--samples 32]

Mặc định render tất cả camera. Ảnh lưu dạng JPG: <out>_<camera>.jpg
"""
import argparse
import os
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--out", required=True)
ap.add_argument("--cams", default="")
ap.add_argument("--res", type=int, default=960)
ap.add_argument("--samples", type=int, default=32)
ap.add_argument("--engine", default="EEVEE")
args = ap.parse_args(argv)

sc = bpy.context.scene
r = sc.render
r.engine = "BLENDER_EEVEE" if args.engine.upper().startswith("EEVEE") else "CYCLES"
if r.engine == "BLENDER_EEVEE":
    sc.eevee.taa_render_samples = args.samples
else:
    sc.cycles.samples = args.samples
    sc.cycles.use_denoising = True
r.resolution_x = args.res
r.resolution_y = round(args.res * 9 / 16)
r.resolution_percentage = 100
r.image_settings.file_format = "JPEG"
r.image_settings.quality = 88

cams = [c for c in args.cams.split(",") if c] or [o.name for o in sc.objects if o.type == "CAMERA"]
out_dir = os.path.dirname(bpy.path.abspath("//") if args.out.startswith("//") else args.out)
os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
for name in cams:
    cam = bpy.data.objects.get(name)
    if cam is None or cam.type != "CAMERA":
        print("SKIP camera", name)
        continue
    sc.camera = cam
    safe = "".join(ch if ch.isalnum() else "_" for ch in name)
    r.filepath = os.path.abspath(f"{args.out}_{safe}.jpg")
    bpy.ops.render.render(write_still=True)
    print("WROTE", r.filepath)
