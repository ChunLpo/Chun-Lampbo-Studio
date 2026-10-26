"""
08 – Xuất phòng đã bake (lightmap) sang web.

Chạy:
  blender -b blend/Chun_desk_v007_baked.blend -P scripts/08_export_web.py -- --web web

Làm gì (không lưu đè file .blend):
  - Đồ đã bake: giữ đúng 2 UV [UV gốc, "Lightmap"] -> GLB TEXCOORD_0 / TEXCOORD_1.
    Vật liệu dựng lại = Principled với ảnh màu gốc (hoặc màu phẳng); extras: lm_atlas, albedo_bake.
  - Đồ không bake (lá, màn hình, tablet, iPad...): vật liệu đơn giản có ảnh màu.
  - Bỏ khối sương, đèn; giữ camera (CAM_front...).
  - Ghi web/models/room.glb (nén Draco) + chép blend/bake/{lm_*,albedo_*,backdrop_*}.png -> web/textures/bake/.
"""
import argparse
import glob
import os
import shutil
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--web", default="web")
args = ap.parse_args(argv)
WEB = os.path.abspath(args.web)
BLEND_DIR = os.path.dirname(bpy.data.filepath)
for sub in ("models", os.path.join("textures", "bake"), os.path.join("textures", "content")):
    os.makedirs(os.path.join(WEB, sub), exist_ok=True)

D = bpy.data
sc = bpy.context.scene
sc["night"] = 0.0
sc.frame_set(sc.frame_current)

for n in ("ROOM_haze_volume",):
    if n in D.objects:
        D.objects.remove(D.objects[n])
# kính trong khung ảnh: trên web chỉ che ảnh (không bake) -> bỏ
for o in [o for o in D.objects if o.name.startswith("Glass.")]:
    D.objects.remove(o)
# vật đang bị ẩn (biểu tượng con mắt) trong Blender -> không đưa lên web (trừ phong cảnh ngoài cửa)
for o in [o for o in sc.objects if o.type == "MESH" and o.hide_get() and o.name != "window_backdrop"]:
    print("[08] skip hidden:", o.name)
    D.objects.remove(o)

# ---------------------------------------------------------------------------
# LIGHT PROBE cho vật KHÔNG bake (lá, màn hình...) và phần lá trong vật đã bake:
# bắn tia quanh vật, đọc ánh sáng lightmap nơi tia chạm -> trung bình = ánh sáng ngày/đêm tại chỗ đó.
import json  # noqa: E402
import re  # noqa: E402

import numpy as np  # noqa: E402
from mathutils import Vector  # noqa: E402

_LM = {}


def lm_pixels(atlas, mood):
    key = (atlas, mood)
    if key not in _LM:
        try:
            img = D.images.load(bpy.path.abspath(f"//bake/lm_{atlas}_{mood}.exr"), check_existing=True)
            px = np.empty(img.size[0] * img.size[1] * 4, np.float32)
            img.pixels.foreach_get(px)
            _LM[key] = px.reshape(img.size[1], img.size[0], 4)[..., :3]
        except RuntimeError:
            _LM[key] = None
    return _LM[key]


def three_name(n):
    """Tên node sau khi GLTFLoader làm sạch (PropertyBinding.sanitizeNodeName)."""
    return re.sub(r"[\[\]\.:/]", "", re.sub(r"\s", "_", n))


DIRS = []
for i in range(26):  # phân bố đều trên mặt cầu (fibonacci)
    z = 1 - 2 * (i + 0.5) / 26
    r = (1 - z * z) ** 0.5
    t = i * 2.399963
    DIRS.append(Vector((r * np.cos(t), r * np.sin(t), z)))
dg = bpy.context.evaluated_depsgraph_get()


def probe(o):
    c = o.matrix_world @ (sum((Vector(v) for v in o.bound_box), Vector()) / 8)
    acc = {"day": np.zeros(3), "night": np.zeros(3)}
    n = 0
    for d in DIRS:
        origin, ob, a = c.copy(), None, None
        for _ in range(6):  # đi xuyên qua lá / kính / vật không bake cho tới bề mặt đã bake
            hit, loc, nor, idx, hob, _ = sc.ray_cast(dg, origin, d, distance=8.0)
            if not hit:
                break
            hob = hob.original
            if hob.type == "MESH" and hob.get("lm_atlas") and "Lightmap" in hob.data.uv_layers \
                    and idx < len(hob.data.polygons):
                ob, a = hob, hob["lm_atlas"]
                break
            origin = loc + d * 0.002
        if ob is None:
            continue
        p = ob.data.polygons[idx]
        uvs = ob.data.uv_layers["Lightmap"].data
        u = sum(uvs[li].uv[0] for li in p.loop_indices) / p.loop_total
        v = sum(uvs[li].uv[1] for li in p.loop_indices) / p.loop_total
        ok = False
        for mood in ("day", "night"):
            px = lm_pixels(a, mood)
            if px is None:
                continue
            h, w = px.shape[:2]
            acc[mood] += px[min(int(v * h), h - 1), min(int(u * w), w - 1)]
            ok = True
        n += ok
    if n == 0:
        return None
    return {m: [round(float(x), 4) for x in acc[m] / n] for m in acc}


PROBE_SKIP = {"window_backdrop", "window_glass", "window_rain_streaks", "monitor_screen", "ipad_screen",
              "tablet_active_area", "lamp_bulb"}
probes = {}
for o in sc.objects:
    if o.type != "MESH" or o.name in PROBE_SKIP:
        continue
    needs = "lm_atlas" not in o or any(
        m and m.node_tree and any(n.type == "BSDF_PRINCIPLED" and n.inputs["Alpha"].is_linked for n in m.node_tree.nodes)
        for m in o.data.materials)
    if needs:
        pr = probe(o)
        if pr:
            probes[three_name(o.name)] = pr
print(f"[08] light probes: {len(probes)}")

BAKE_PREFIX = ("lm_", "albedo_", "BAKE_")


def is_bake_image(img):
    return img.name.startswith(BAKE_PREFIX) or os.path.basename(img.filepath).startswith(BAKE_PREFIX)


def color_image(mat):
    if not (mat and mat.node_tree):
        return None
    imgs = [n.image for n in mat.node_tree.nodes
            if n.type == "TEX_IMAGE" and n.image and not is_bake_image(n.image)]
    for img in imgs:
        if img.colorspace_settings.name != "Non-Color":
            return img
    return None


def base_color_value(mat):
    b = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None) if mat and mat.node_tree else None
    return tuple(b.inputs["Base Color"].default_value[:3]) if b else (0.8, 0.8, 0.8)


def mat_has_alpha(mat):
    return bool(mat and mat.node_tree and any(
        n.type == "BSDF_PRINCIPLED" and n.inputs["Alpha"].is_linked for n in mat.node_tree.nodes))


def plain(name, image=None, alpha=False, color=(1, 1, 1), props=None):
    m = D.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    b.inputs["Base Color"].default_value = (*color, 1)
    if image:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = image
        nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
        if alpha:
            nt.links.new(t.outputs["Alpha"], b.inputs["Alpha"])
    nt.links.new(b.outputs[0], o.inputs["Surface"])
    for k, v in (props or {}).items():
        m[k] = v
    return m


cache = {}
n_b = n_u = 0
for o in sc.objects:
    if o.type != "MESH":
        continue
    baked = "lm_atlas" in o
    if baked:
        uvs = o.data.uv_layers
        render = next((u for u in uvs if u.active_render), uvs[0])
        for u in [u for u in uvs if u.name not in (render.name, "Lightmap")]:
            uvs.remove(u)
        n_b += 1
    else:
        n_u += 1
    for slot in o.material_slots:
        src = slot.material
        if not src:
            continue
        if src.name not in cache:
            if baked or "lm_atlas" in src:
                proc = int(src.get("albedo_bake", 0))
                cut = mat_has_alpha(src)  # lá/nhãn trong suốt -> web hiển thị như lá (+ light probe), không dùng lightmap
                img = None if (proc and not cut) else color_image(src)
                props = {"lm_atlas": src.get("lm_atlas", o.get("lm_atlas", "")), "albedo_bake": proc,
                         "alpha_cut": int(cut)}
                for k in ("glossy", "roughness", "metallic"):
                    if k in src:
                        props[k] = src[k]
                cache[src.name] = plain(f"WEB_{src.name}", img, cut,
                                        (1, 1, 1) if (img or proc) else base_color_value(src), props)
            else:
                cache[src.name] = plain(f"WEB_{src.name}", color_image(src), mat_has_alpha(src), base_color_value(src)
                                        if not color_image(src) else (1, 1, 1))
        slot.material = cache[src.name]
print(f"[08] baked objects: {n_b}, unbaked objects: {n_u}")

out = os.path.join(WEB, "models", "room.glb")
bpy.ops.export_scene.gltf(
    filepath=out,
    export_format="GLB",
    use_renderable=True,
    export_extras=True,
    export_cameras=True,
    export_lights=False,
    export_apply=True,
    export_yup=True,
    export_texcoords=True,
    export_normals=True,
    export_materials="EXPORT",
    export_image_format="AUTO",
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6,
)
print("[08] wrote", out, round(os.path.getsize(out) / 1e6, 1), "MB")

with open(os.path.join(WEB, "textures", "bake", "probes.json"), "w", encoding="utf-8") as f:
    json.dump(probes, f, ensure_ascii=False)
for pat in ("lm_*.png", "albedo_*.png", "backdrop_*.png"):
    for f in glob.glob(os.path.join(BLEND_DIR, "bake", pat)):
        shutil.copy2(f, os.path.join(WEB, "textures", "bake", os.path.basename(f)))
art = os.path.join(BLEND_DIR, "textures", "screen_art_placeholder.png")
if os.path.exists(art):
    shutil.copy2(art, os.path.join(WEB, "textures", "content", "tablet_art.png"))
print("[08] copied bake textures")
