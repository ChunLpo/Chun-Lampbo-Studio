"""
01 – Tối ưu + sắp xếp scene cho nhẹ và dễ đọc.

Chạy:
  blender -b Chun_desk.blend -P scripts/01_optimize.py -- --out blend/Chun_desk_v001.blend

Làm gì:
  1. Sắp collection: INTERACTIVE (DESK / CHAIR / WINDOW), ROOM (đồ tĩnh), LIGHTS, CAMERAS.
  2. Đổi tên các object tương tác cho dễ hiểu (desk_*, chair, monitor_*, window_*...).
  3. Giảm đa giác các mesh quá nặng (Decimate, áp dụng luôn).
  4. Texture: thu nhỏ tối đa 1024px, xuất ra blend/textures/ (JPG, PNG nếu có alpha), bỏ đóng gói trong .blend.
  5. Dọn dữ liệu thừa, lưu nén.
File gốc KHÔNG bị ghi đè.
"""
import argparse
import os
import re
import sys

import bpy
import numpy as np

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--out", required=True)
ap.add_argument("--max-tex", type=int, default=1024)
args = ap.parse_args(argv)

OUT = os.path.abspath(args.out)
OUT_DIR = os.path.dirname(OUT)
TEX_DIR = os.path.join(OUT_DIR, "textures")
os.makedirs(TEX_DIR, exist_ok=True)

D = bpy.data
sc = bpy.context.scene
log = []
D.use_autopack = False  # texture để ngoài file, không tự đóng gói


def say(*a):
    msg = " ".join(str(x) for x in a)
    log.append(msg)
    print("[01]", msg)


def total_polys():
    return sum(len(o.data.polygons) for o in sc.objects if o.type == "MESH")


say("polys before:", total_polys())

# ---------------------------------------------------------------------------
# 1. Collections
root = sc.collection


def get_col(name, parent):
    c = D.collections.get(name) or D.collections.new(name)
    if c.name not in parent.children:
        parent.children.link(c)
    return c


def reparent_col(col, new_parent):
    for p in [root] + list(D.collections):
        if col.name in p.children and p != new_parent:
            p.children.unlink(col)
    if col.name not in new_parent.children:
        new_parent.children.link(col)


def move_obj(obj, col, recursive=True):
    objs = [obj] + (list(obj.children_recursive) if recursive else [])
    for o in objs:
        for c in list(o.users_collection):
            c.objects.unlink(o)
        col.objects.link(o)


INTERACTIVE = get_col("INTERACTIVE", root)
ROOM = get_col("ROOM", root)
LIGHTS = get_col("LIGHTS", root)
CAMERAS = get_col("CAMERAS", root)

desk = D.collections["Office Table Desk"]
desk.name = "DESK"
reparent_col(desk, INTERACTIVE)

win = D.collections["Window"]
win.name = "WINDOW"
reparent_col(win, INTERACTIVE)

CHAIR = get_col("CHAIR", INTERACTIVE)
if "Office Chair" in D.objects:
    move_obj(D.objects["Office Chair"], CHAIR)

# Wacom empty was not linked to any collection
wacom = D.objects.get("Wacom Drawing Tablet")
if wacom and not wacom.users_collection:
    desk.objects.link(wacom)

# Window backdrop painting -> WINDOW
if "Plane" in D.objects:
    move_obj(D.objects["Plane"], win, recursive=False)

for name in ["RoomItem", "shelf", "Wall", "Pinned-Up Papers"]:
    c = D.collections.get(name)
    if c:
        reparent_col(c, ROOM)
D.collections["RoomItem"].name = "ROOM_items"
D.collections["shelf"].name = "ROOM_shelf"
D.collections["Wall"].name = "ROOM_walls"
D.collections["Pinned-Up Papers"].name = "ROOM_pinboard"

lc = D.collections.get("light camera")
if lc:
    for o in list(lc.objects):
        if o.type == "CAMERA":
            move_obj(o, CAMERAS, recursive=False)
        elif o.type == "LIGHT":
            move_obj(o, LIGHTS, recursive=False)
        else:
            move_obj(o, D.collections["ROOM_items"])
    D.collections.remove(lc)

# loose objects in scene root -> ROOM_items
for o in list(root.objects):
    move_obj(o, D.collections["ROOM_items"], recursive=False)

# ---------------------------------------------------------------------------
# 2. Rename interactive objects
RENAME = {
    # desk
    "Office Table Desk": "DESK_root", "table": "desk_table", "connect": "desk_frame",
    "Drawer": "desk_drawer_1", "Drawer1": "desk_drawer_2", "Drawer2": "desk_drawer_3", "Drawer3": "desk_drawer_side",
    "Apple Macintosh keyboard": "keyboard",
    "Study Table Lamp Metal": "LAMP_root", "Table Lamp": "lamp",
    "Wacom Drawing Tablet": "TABLET_root", "PenHolder.001": "drawing_tablet", "PenButtons": "pen_buttons", "PenNib": "pen_nib",
    "Dell monitor 24 inch S2421HN": "MONITOR_root", "screen": "monitor_screen", "Housing": "monitor_housing",
    "Bezel": "monitor_bezel", "Stand": "monitor_stand", "base": "monitor_base", "base.002": "monitor_base_2",
    "suport": "monitor_support", "Bolt.002": "monitor_bolt", "Cylinder.001": "monitor_hinge", "Logo ": "monitor_logo",
    "p2 jack": "monitor_jack_audio", "Power jack": "monitor_jack_power", "usb": "monitor_usb_1", "usb2": "monitor_usb_2",
    "Mug with clay coated texture": "MUG_root", "Cylinder.008": "mug", "Cylinder.009": "mug_coffee",
    "Potted plant basil": "BASIL_root",
    "Individual Book Collection 1": "BOOKS_root", "factfullness": "book_factfulness", "green": "book_green",
    "how to": "book_howto", "sapiens": "book_sapiens",
    "Small notebook with pen": "NOTEBOOK_root", "Circle.001": "notebook", "Cylinder.002": "notebook_pen",
    "Folder HUD Interface": "FOLDER_root", "Paper_2": "folder_paper", "Folder_main": "folder_main", "Folder_secondary": "folder_back",
    "IPad Tablet": "ipad", "Cube": "ipad_body",
    "Wireless Mouse": "MOUSE_root", "Wheel": "mouse_wheel", "Top": "mouse_top", "Base.001": "mouse_base",
    # chair
    "Office Chair": "CHAIR_root", "Office Chair_REX": "chair",
    # window
    "window": "window_frame", "Plane": "window_backdrop", "G-cactus_gasteria_1": "window_cactus",
    "Decor Shelf": "WINDOW_SHELF_root", "Vintage Yellow Retro Radio": "RADIO_root", "radio": "radio", "button": "radio_button",
    # cameras / lights
    "mainscreen camera": "CAM_front", "camera2": "CAM_threequarter", "Spot": "LIGHT_old_spot",
}
for old, new in RENAME.items():
    o = D.objects.get(old)
    if o:
        o.name = new
say("renamed objects:", sum(1 for n in RENAME.values() if n in D.objects))

# ---------------------------------------------------------------------------
# 3. Decimate heavy meshes (apply)
DECIMATE = {  # object name -> target ratio
    "plant.001": 0.04,        # cây trong bình gốm (590k)
    "notebook": 0.08,         # sổ trên bàn (193k)
    "1 livro_.003": 0.05,     # sách trên kệ cửa sổ (159k)
    "Base LEAF.335": 0.12,    # dây lá treo (100k)
    "plant": 0.15,            # cây chậu (82k)
    "Sofa": 0.35,             # sofa (45k)
}
for name, ratio in DECIMATE.items():
    o = D.objects.get(name)
    if not o or o.type != "MESH":
        say("decimate skip", name)
        continue
    before = len(o.data.polygons)
    if o.data.users > 1:
        o.data = o.data.copy()
    mod = o.modifiers.new("DECIMATE_opt", "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = ratio
    mod.use_collapse_triangulate = False
    with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o]):
        # make sure decimate is first so it doesn't wait on other modifiers
        bpy.ops.object.modifier_move_to_index(modifier=mod.name, index=0)
        bpy.ops.object.modifier_apply(modifier=mod.name)
    say(f"decimate {name}: {before} -> {len(o.data.polygons)}")

# Cap subdivision levels (render = viewport, max 1)
for o in sc.objects:
    for m in o.modifiers:
        if m.type == "SUBSURF":
            m.levels = min(m.levels, 1)
            m.render_levels = min(m.render_levels, max(m.levels, 1))

say("polys after:", total_polys())

# ---------------------------------------------------------------------------
# 4. Textures
bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)

used_names = set()


def safe_name(img):
    base = os.path.splitext(bpy.path.basename(img.filepath) or img.name)[0] or img.name
    base = re.sub(r"[^A-Za-z0-9_\-]+", "_", base).strip("_")[:60] or "tex"
    n, i = base, 1
    while n.lower() in used_names:
        i += 1
        n = f"{base}_{i}"
    used_names.add(n.lower())
    return n


exported = 0
for img in list(D.images):
    if img.source != "FILE" or img.type != "IMAGE":
        continue
    if not img.packed_file and not os.path.exists(bpy.path.abspath(img.filepath)):
        say("missing image", img.name)
        continue
    w, h = img.size
    if w == 0 or h == 0:
        continue
    m = args.max_tex
    if max(w, h) > m:
        s = m / max(w, h)
        img.scale(max(1, int(w * s)), max(1, int(h * s)))
    w, h = img.size
    ch = img.channels
    px = np.empty(w * h * ch, dtype=np.float32)
    img.pixels.foreach_get(px)
    px = px.reshape(-1, ch)
    if ch == 1:
        px = np.repeat(px, 3, axis=1)
    if px.shape[1] == 3:
        px = np.concatenate([px, np.ones((px.shape[0], 1), np.float32)], axis=1)
    elif px.shape[1] == 2:
        px = np.concatenate([np.repeat(px[:, :1], 3, axis=1), px[:, 1:2]], axis=1)
    has_alpha = float(px[:, 3].min()) < 0.98
    noncolor = img.colorspace_settings.name in ("Non-Color", "Raw", "Linear Rec.709") or img.colorspace_settings.is_data
    if img.is_float and not noncolor:
        # float buffer is linear -> encode to sRGB for an 8-bit file
        rgb = np.clip(px[:, :3], 0, 1)
        px[:, :3] = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * np.power(rgb, 1 / 2.4) - 0.055)
    px = np.clip(px, 0, 1)
    ext = "png" if has_alpha else "jpg"
    path = os.path.join(TEX_DIR, f"{safe_name(img)}.{ext}")
    tmp = D.images.new("__tmp_export", w, h, alpha=True, float_buffer=False)
    tmp.pixels.foreach_set(px.ravel())
    tmp.filepath_raw = path
    tmp.file_format = "PNG" if has_alpha else "JPEG"
    sc.render.image_settings.quality = 88
    tmp.save()
    D.images.remove(tmp)
    new = D.images.load(path)
    new.name = img.name + "_opt"
    try:
        new.colorspace_settings.name = "Non-Color" if noncolor else "sRGB"
    except TypeError:
        pass
    new.alpha_mode = img.alpha_mode
    img.user_remap(new)
    D.images.remove(img)
    exported += 1
say("textures exported:", exported, "->", TEX_DIR)

# ---------------------------------------------------------------------------
# 5. Clean + save (paths relative to the NEW file location)
bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True, relative_remap=True)
bpy.ops.file.make_paths_relative()
bpy.ops.wm.save_mainfile(compress=True)
say("saved", OUT, round(os.path.getsize(OUT) / 1e6, 1), "MB")
with open(os.path.join(OUT_DIR, "v001_optimize_log.txt"), "w", encoding="utf-8") as f:
    f.write("\n".join(log))
