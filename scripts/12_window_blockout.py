"""Dựng khối (blockout) phố ngoài cửa sổ – chỉ màu base + ánh sáng đơn giản – làm nền để Chun vẽ đè.
Dựa trên ảnh mẫu refs/Window/Day|Night (phố châu Á: đường chạy vào xa, nhà thấp có ban công, bồn nước,
cột điện + dây, cao tầng phía xa).

Camera CAM_window_view đặt đúng mắt người xem trên web (CAM_front), nhìn vuông góc vào tấm nền sau cửa sổ:
ảnh render ra KHỚP 1:1 với ảnh nền 4096x2184 (window_backdrop) và lưới refs/window_view/window_grid.png.

Chạy:  blender -b --factory-startup -P scripts/12_window_blockout.py -- [--scale 0.25] [--modes day,night] [--no-save]
Ghi:   blend/window_view_blockout.blend  (file riêng, KHÔNG đụng file bàn làm việc)
       renders/window_view/blockout_<day|night>.png
"""
import math
import os
import random
import sys

import bpy

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_memo = os.path.join(ROOT, "cloud_path.txt")   # thư mục tài nguyên (OneDrive: blend, refs, renders) – scripts/link_cloud.ps1
CLOUD = open(_memo, encoding="utf-8-sig").read().strip() if os.path.exists(_memo) else ROOT
args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
opt = {"scale": 1.0, "modes": "day,night", "save": True}
for i, a in enumerate(args):
    if a == "--scale": opt["scale"] = float(args[i + 1])
    if a == "--modes": opt["modes"] = args[i + 1]
    if a == "--no-save": opt["save"] = False

# ---------------- số đo (toạ độ Blender: x phải, y ra xa, z lên) ----------------
EYE = (0.833, -10.671, 5.23)       # mắt người xem (CAM_front trên web)
PLANE_Y = 5.907                    # tấm nền sau cửa sổ
PLANE_X = (-11.25, 11.25)
PLANE_Z = (-2.0, 10.0)
U = 2.8                            # đơn vị cảnh / 1 mét (phòng cao 7.6 ~ 2.7 m)
FLOOR = 3.0 * U                    # 1 tầng nhà
Z0 = -2 * FLOOR                    # mặt đường: phòng của Chun ở tầng 3
STREET_X = 5.0                     # tim đường (lệch phải nhẹ như ảnh mẫu)
STREET_W = 8.0 * U                 # lòng đường
WALK_W = 2.0 * U                   # vỉa hè
random.seed(7)

# ---------------- dọn cảnh ----------------
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
for c in list(bpy.data.collections):
    bpy.data.collections.remove(c)
sc = bpy.context.scene


def coll(name):
    c = bpy.data.collections.new(name)
    sc.collection.children.link(c)
    return c


C_STREET, C_LEFT, C_RIGHT, C_FAR, C_PROPS, C_WIN, C_LIGHT = (
    coll("Street"), coll("Buildings_L"), coll("Buildings_R"), coll("Far_highrise"),
    coll("Props_poles_tanks"), coll("Windows_signs"), coll("Lights"))

# ---------------- vật liệu (chỉ màu base) ----------------
MATS = {}


def mat(name, rgb, rough=0.85, emit=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Roughness"].default_value = rough
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = 0.0
        m["night_emit"] = 1
    MATS[name] = m
    return m


def hexrgb(h):
    h = h.lstrip("#")
    return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))


WALLS = [mat(n, hexrgb(c)) for n, c in [
    ("wall_cream", "#e9cfae"), ("wall_salmon", "#d9775e"), ("wall_peach", "#f0b48a"),
    ("wall_sand", "#d8b892"), ("wall_rose", "#c98476"), ("wall_grey", "#a9a49c")]]
M_ACCENT = mat("accent_teal", hexrgb("#4f8a8b"))
M_ROOF = mat("roof_concrete", hexrgb("#8f8a84"))
M_ASPH = mat("asphalt", hexrgb("#4b4a50"), 0.6)
M_WALK = mat("sidewalk", hexrgb("#b9b0a5"))
M_POLE = mat("pole_dark", hexrgb("#3c3a3d"))
M_TANK = mat("tank_white", hexrgb("#ddd6cc"), 0.5)
M_FAR = mat("far_haze", hexrgb("#c7b9ab"))
M_GROUND = mat("ground", hexrgb("#8d8478"))
M_WIN = mat("window_glass", hexrgb("#4a5a66"), 0.25, emit=hexrgb("#ffb36b"))
M_WIN_OFF = mat("window_glass_off", hexrgb("#4a5a66"), 0.25)
M_SHOP = mat("shop_sign", hexrgb("#7d5a6a"), 0.4, emit=hexrgb("#ff6fa8"))
M_SHOP2 = mat("shop_light", hexrgb("#8a6a4a"), 0.4, emit=hexrgb("#ffc27a"))
M_CAR = mat("car", hexrgb("#e9e4dc"), 0.4)


# ---------------- hình khối ----------------
def box(name, cx, cy, cz0, sx, sy, sz, m, c, bevel=0.0):
    """Hộp: tâm (cx, cy), đáy ở cz0, kích thước sx, sy, sz."""
    x0, x1, y0, y1, z0, z1 = cx - sx / 2, cx + sx / 2, cy - sy / 2, cy + sy / 2, cz0, cz0 + sz
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(v, [], f)
    me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    c.objects.link(o)
    if bevel:
        b = o.modifiers.new("bevel", "BEVEL"); b.width = bevel; b.segments = 2
    return o


def cyl(name, cx, cy, cz0, r, h, m, c, verts=16):
    me = bpy.data.meshes.new(name)
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r, radius2=r, depth=h)
    bm.to_mesh(me); bm.free()
    me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    o.location = (cx, cy, cz0 + h / 2)
    c.objects.link(o)
    return o


def wire(name, a, b, sag, c):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"; cu.bevel_depth = 0.06; cu.bevel_resolution = 1
    sp = cu.splines.new("POLY")
    pts = 12
    sp.points.add(pts - 1)
    for i in range(pts):
        t = i / (pts - 1)
        x = a[0] + (b[0] - a[0]) * t; y = a[1] + (b[1] - a[1]) * t
        z = a[2] + (b[2] - a[2]) * t - sag * 4 * t * (1 - t)
        sp.points[i].co = (x, y, z, 1)
    cu.materials.append(M_POLE)
    o = bpy.data.objects.new(name, cu)
    c.objects.link(o)


# ---------------- đường + vỉa hè + nền ----------------
box("ground", STREET_X, 600, Z0 - 0.5, 3000, 1400, 0.5, M_GROUND, C_STREET)
box("street", STREET_X, 400, Z0 - 0.02, STREET_W, 800, 0.05, M_ASPH, C_STREET)
for s in (-1, 1):
    box(f"sidewalk_{'L' if s < 0 else 'R'}", STREET_X + s * (STREET_W / 2 + WALK_W / 2), 400, Z0, WALK_W, 800, 0.35, M_WALK, C_STREET)
# đường ngang cắt qua ở xa
box("cross_street", STREET_X, 150, Z0 - 0.015, 600, STREET_W, 0.05, M_ASPH, C_STREET)

FRONT_L = STREET_X - STREET_W / 2 - WALK_W   # mặt tiền dãy trái
FRONT_R = STREET_X + STREET_W / 2 + WALK_W   # mặt tiền dãy phải


def building(name, side, y0, depth_y, width_x, floors, c):
    """1 căn nhà dọc phố. side -1 = trái, +1 = phải. Mặt tiền nhìn ra đường."""
    h = floors * FLOOR
    front = FRONT_L if side < 0 else FRONT_R
    cx = front + side * width_x / 2
    cy = y0 + depth_y / 2
    m = random.choice(WALLS)
    box(name, cx, cy, Z0, width_x, depth_y, h, m, c, bevel=0.25)
    # ban công mỗi tầng (nhô ra phía đường), xen kẽ màu nhấn
    bal_m = M_ACCENT if random.random() < 0.35 else random.choice(WALLS)
    for f in range(1, floors):
        if random.random() < 0.6:
            box(f"{name}_bal{f}", front + side * -1.0, cy + random.uniform(-depth_y * 0.2, depth_y * 0.2), Z0 + f * FLOOR - 0.3,
                2.6, depth_y * random.uniform(0.35, 0.7), 1.2, bal_m, c, bevel=0.1)
    # cửa sổ: trên mặt tiền (hướng đường) + mặt hướng về camera (-y)
    for f in range(floors):
        zc = Z0 + f * FLOOR + FLOOR * 0.5
        n = max(1, int(depth_y / 7))
        for k in range(n):
            if random.random() < 0.75:
                wy = y0 + (k + 0.5) * depth_y / n
                mw = M_WIN if random.random() < 0.55 else M_WIN_OFF
                box(f"{name}_w{f}_{k}", front - side * 0.05, wy, zc - 1.6, 0.25, 3.2, 3.4, mw, C_WIN)
        nx = max(1, int(width_x / 7))
        for k in range(nx):
            if random.random() < 0.7:
                wx = front + side * (k + 0.5) * width_x / nx
                mw = M_WIN if random.random() < 0.55 else M_WIN_OFF
                box(f"{name}_wf{f}_{k}", wx, y0 - 0.05, zc - 1.6, 3.2, 0.25, 3.4, mw, C_WIN)
    # tầng trệt: cửa hàng (biển hiệu + mái hiên)
    if random.random() < 0.7:
        ms = M_SHOP if random.random() < 0.4 else M_SHOP2
        box(f"{name}_shop", front - side * 0.1, cy, Z0 + 0.4, 0.3, depth_y * 0.7, FLOOR * 0.55, ms, C_WIN)
        box(f"{name}_awning", front - side * 1.6, cy, Z0 + FLOOR * 0.62, 3.2, depth_y * 0.75, 0.35, M_ACCENT, c, bevel=0.08)
    # mái: bồn nước, máy lạnh, ăng-ten
    top = Z0 + h
    if random.random() < 0.7:
        cyl(f"{name}_tank", cx + random.uniform(-3, 3), cy + random.uniform(-3, 3), top, 2.0, 4.8, M_TANK, C_PROPS)
    for k in range(random.randint(0, 3)):
        box(f"{name}_ac{k}", cx + random.uniform(-width_x / 3, width_x / 3), cy + random.uniform(-depth_y / 3, depth_y / 3), top, 2.2, 1.6, 1.4, M_ROOF, C_PROPS)
    if random.random() < 0.5:
        cyl(f"{name}_ant", cx + random.uniform(-4, 4), cy, top, 0.12, random.uniform(6, 12), M_POLE, C_PROPS, 6)
    return top


# dãy nhà hai bên đường: gần thấp (thấy mái), xa cao dần
for side, c in ((-1, C_LEFT), (1, C_RIGHT)):
    y = 4.0
    i = 0
    while y < 340:
        d = random.uniform(16, 30)
        near = y < 40
        floors = random.randint(2, 3) if near else random.randint(2, 6)
        width = random.uniform(22, 40)
        building(f"{'L' if side < 0 else 'R'}_{i:02d}", side, y, d, width, floors, c)
        y += d + random.uniform(0.5, 3)
        i += 1

# nhà thấp sát cửa sổ (chỉ thấy mái khi nhìn xuống) – như tiền cảnh ảnh đêm
for k, (x, y, w, d, fl) in enumerate([(-30, 6, 40, 14, 1.4), (34, 6, 36, 14, 1.4)]):
    box(f"near_roof_{k}", x, y + d / 2, Z0, w, d, fl * FLOOR, M_ROOF, C_PROPS, bevel=0.2)
    cyl(f"near_tank_{k}", x + 6, y + 6, Z0 + fl * FLOOR, 2.3, 5.5, M_TANK, C_PROPS)

# cao tầng phía xa (mờ trong sương)
for k in range(26):
    x = random.uniform(-260, 300)
    y = random.uniform(380, 760)
    h = random.uniform(60, 190)
    box(f"far_{k:02d}", x, y, Z0, random.uniform(28, 55), random.uniform(28, 55), h, M_FAR, C_FAR)
    for f in range(int(h / FLOOR)):
        if random.random() < 0.25:
            box(f"far_{k:02d}_w{f}", x + random.uniform(-10, 10), y - 28, Z0 + f * FLOOR + 2, 6, 0.3, 2.6, M_WIN, C_WIN)

# cột điện + dây điện dọc hai vỉa hè
POLE_H = 30.0
poles = {-1: [], 1: []}
for s in (-1, 1):
    px = STREET_X + s * (STREET_W / 2 + 1.2)
    for k in range(10):
        py = 14 + k * 34 + random.uniform(-3, 3)
        cyl(f"pole_{s}_{k}", px, py, Z0, 0.45, POLE_H, M_POLE, C_PROPS, 8)
        box(f"pole_{s}_{k}_bar", px, py, Z0 + POLE_H - 3, 7, 0.4, 0.4, M_POLE, C_PROPS)
        box(f"pole_{s}_{k}_tr", px - s * 0.8, py, Z0 + POLE_H - 8, 1.4, 1.4, 2.2, M_POLE, C_PROPS)
        poles[s].append((px, py, Z0 + POLE_H - 3))
for s in (-1, 1):
    for a, b in zip(poles[s], poles[s][1:]):
        for dx in (-2.8, 0, 2.8):
            wire(f"wire_{s}_{a[1]:.0f}_{dx}", (a[0] + dx, a[1], a[2]), (b[0] + dx, b[1], b[2]), 2.2, C_PROPS)
# vài dây vắt ngang đường
for k in (0, 3, 6):
    a, b = poles[-1][k], poles[1][k]
    wire(f"wire_cross_{k}", a, b, 3.0, C_PROPS)

# vài chiếc xe
for k, (x, y) in enumerate([(STREET_X + 5, 70), (STREET_X - 5, 120), (STREET_X + 4, 190)]):
    box(f"car_{k}", x, y, Z0, 4.8, 11, 4.2, M_CAR, C_PROPS, bevel=0.6)

# ---------------- camera: đúng mắt người xem, khung = tấm nền ----------------
cam_data = bpy.data.cameras.new("CAM_window_view")
cam = bpy.data.objects.new("CAM_window_view", cam_data)
sc.collection.objects.link(cam)
cam.location = EYE
cam.rotation_euler = (math.radians(90), 0, 0)          # nhìn theo +Y (vuông góc tấm nền)
d0 = PLANE_Y - EYE[1]
pw = PLANE_X[1] - PLANE_X[0]
cam_data.sensor_fit = "HORIZONTAL"
cam_data.sensor_width = 36
cam_data.lens = 36 * d0 / pw
cam_data.shift_x = ((PLANE_X[0] + PLANE_X[1]) / 2 - EYE[0]) / pw
cam_data.shift_y = ((PLANE_Z[0] + PLANE_Z[1]) / 2 - EYE[2]) / pw
cam_data.clip_start = 0.5
cam_data.clip_end = 5000
sc.camera = cam
cam["note"] = "Khung hình = tấm nền window_backdrop. Không xoay/zoom camera này."

# ---------------- ánh sáng ----------------
sun = bpy.data.objects.new("SUN", bpy.data.lights.new("SUN", "SUN"))
C_LIGHT.objects.link(sun)
street_lamps = []
for k in range(5):
    L = bpy.data.lights.new(f"street_lamp_{k}", "POINT")
    L.shadow_soft_size = 1.5
    o = bpy.data.objects.new(L.name, L)
    o.location = (STREET_X + (-1) ** k * 8, 30 + k * 55, Z0 + 7)
    C_LIGHT.objects.link(o)
    street_lamps.append(L)

world = sc.world or bpy.data.worlds.new("World")
sc.world = world
world.use_nodes = True
wn = world.node_tree.nodes
bg = wn["Background"]


def setup(mode):
    night = mode == "night"
    if not night:  # nắng chiều xiên, ấm; trời xanh ngà
        sun.rotation_euler = (math.radians(76), 0, math.radians(-58))
        sun.data.energy = 4.5
        sun.data.color = (1.0, 0.74, 0.5)
        sun.data.angle = math.radians(1.5)
        bg.inputs["Color"].default_value = (0.58, 0.68, 0.66, 1)
        bg.inputs["Strength"].default_value = 0.9
        for L in street_lamps: L.energy = 0
    else:  # đêm mưa: trời tím than, trăng lạnh yếu, đèn cửa sổ + biển hiệu sáng
        sun.rotation_euler = (math.radians(60), 0, math.radians(30))
        sun.data.energy = 0.12
        sun.data.color = (0.6, 0.7, 1.0)
        bg.inputs["Color"].default_value = (0.045, 0.05, 0.12, 1)
        bg.inputs["Strength"].default_value = 0.6
        for k, L in enumerate(street_lamps):
            L.energy = 9000
            L.color = (1.0, 0.55, 0.7) if k % 2 else (1.0, 0.7, 0.45)
    for m in bpy.data.materials:
        if m.get("night_emit"):
            m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = (6.0 if m.name != "window_glass" else 4.0) if night else 0.0
    # sương (xa thì mờ) bằng volume nhẹ trong thế giới
    vol = wn.get("haze") or wn.new("ShaderNodeVolumePrincipled")
    vol.name = "haze"
    vol.inputs["Density"].default_value = 0.0018 if not night else 0.0028
    vol.inputs["Color"].default_value = (1.0, 0.86, 0.72, 1) if not night else (0.35, 0.38, 0.6, 1)
    world.node_tree.links.new(vol.outputs["Volume"], wn["World Output"].inputs["Volume"])


r = sc.render
r.engine = "BLENDER_EEVEE"
r.resolution_x, r.resolution_y = 4096, 2184
r.resolution_percentage = int(opt["scale"] * 100)
r.image_settings.file_format = "PNG"
sc.view_settings.view_transform = "AgX"
try:
    sc.eevee.taa_render_samples = 32
    sc.eevee.use_shadows = True
    sc.eevee.volumetric_end = 1200
    sc.eevee.volumetric_tile_size = "8"
except Exception as e:
    print("[12] eevee settings:", e)

out_dir = os.path.join(CLOUD, "renders", "window_view")
os.makedirs(out_dir, exist_ok=True)
for mode in [m for m in opt["modes"].split(",") if m]:
    setup(mode)
    suffix = "" if opt["scale"] >= 1 else f"_preview"
    r.filepath = os.path.join(out_dir, f"blockout_{mode}{suffix}.png")
    bpy.ops.render.render(write_still=True)
    print("[12] rendered", r.filepath)

setup("day")
if opt["save"]:
    path = os.path.join(CLOUD, "blend", "window_view_blockout.blend")
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=True)
    print("[12] saved", path)
