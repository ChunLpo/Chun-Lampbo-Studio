"""Trải ảnh panorama (equirect) của Chun lên tấm nền sau cửa sổ (window_backdrop), ban ngày.

Ảnh "góc mặc định" (default_view) = vùng Chun muốn thấy qua ô kính ở góc nhìn chính.
B1 (--search): tự dò hướng (yaw, pitch) + độ rộng góc nhìn (hfov) của default_view trên panorama.
B2: dựng ảnh nền 4096x2184: khung default_view phủ kín ô kính (thừa thì cắt), ngoài ô kính kéo dài theo panorama.

Chạy:  blender -b --factory-startup -P scripts/13_pano_backdrop.py -- [--search] [--yaw Y --pitch P --hfov F] [--mood day]
Ghi:   web/textures/bake/backdrop_<mood>.jpg  (+ .png) và blend/bake/backdrop_<mood>.png
"""
import json
import math
import os
import sys

import bpy
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_memo = os.path.join(ROOT, "cloud_path.txt")   # thư mục tài nguyên (OneDrive: blend, refs, renders) – scripts/link_cloud.ps1
CLOUD = open(_memo, encoding="utf-8-sig").read().strip() if os.path.exists(_memo) else ROOT
PANO = os.path.join(CLOUD, "refs", "Window", "Day", "pano", "pano_day.webp")
VIEW = os.path.join(CLOUD, "refs", "Window", "Day", "pano", "default_view.webp")
PARAMS = os.path.join(CLOUD, "refs", "Window", "Day", "pano", "match.json")
OUT_W, OUT_H = 4096, 2184
GLASS = (1947, 770, 2924, 1440)   # ô kính ở góc nhìn chính (px trên ảnh nền) – scripts/make_window_grid.ps1

# Tấm nền chính (toạ độ web: x ngang, y đứng) và tấm phụ rất lớn phía sau để không lộ mép khi xoay camera.
# Phải khớp BACKDROP_SKIRT trong web/js/config.js.
MAIN_X, MAIN_Y = (-11.25, 11.25), (-2.0, 10.0)
SKIRT_X, SKIRT_Y, SKIRT_W, SKIRT_H = (-80.0, 90.0), (-60.0, 70.0), 2048, 1566

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
opt = {"search": "--search" in args, "mood": "day", "skirt_night": "--skirt-night" in args}
for i, a in enumerate(args):
    if a in ("--yaw", "--pitch", "--hfov"): opt[a[2:]] = float(args[i + 1])
    if a == "--mood": opt["mood"] = args[i + 1]
    if a == "--pano": PANO = os.path.join(CLOUD, args[i + 1])            # vd refs/Window/Chun_Day.webp
    if a == "--aspect": opt["aspect"] = float(args[i + 1])            # tỉ lệ khung nhìn (Camera.001 = 16/9)
    if a == "--preview": opt["preview"] = os.path.join(ROOT, args[i + 1])


def load(path):
    img = bpy.data.images.load(path)
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    bpy.data.images.remove(img)
    return px.reshape(h, w, 4)[::-1, :, :3].copy()  # hàng 0 = TRÊN cùng


def sample(src, u, v):
    """Lấy mẫu song tuyến, u lặp vòng (panorama), v kẹp."""
    h, w, _ = src.shape
    x = (u % 1.0) * w - 0.5
    y = np.clip(v, 0, 1) * (h - 1)
    x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int)
    fx = (x - x0)[..., None]; fy = (y - y0)[..., None]
    x0w = x0 % w; x1w = (x0 + 1) % w
    y1 = np.minimum(y0 + 1, h - 1)
    top = src[y0, x0w] * (1 - fx) + src[y0, x1w] * fx
    bot = src[y1, x0w] * (1 - fx) + src[y1, x1w] * fx
    return top * (1 - fy) + bot * fy


def rays_to_uv(x, y, yaw, pitch):
    """Tia camera (x phải, y lên, z tới trước = 1) -> toạ độ panorama."""
    z = np.ones_like(x)
    cp, sp = math.cos(pitch), math.sin(pitch)
    y2 = y * cp + z * sp           # ngẩng / cúi
    z2 = -y * sp + z * cp
    lon = np.arctan2(x, z2) + yaw
    lat = np.arctan2(y2, np.hypot(x, z2))
    return 0.5 + lon / (2 * math.pi), 0.5 - lat / math.pi


def persp(pano, yaw, pitch, hfov, W, H):
    t = math.tan(hfov / 2)
    xs = (np.arange(W) / (W - 1) - 0.5) * 2 * t
    ys = (0.5 - np.arange(H) / (H - 1)) * 2 * t * H / W
    X, Y = np.meshgrid(xs, ys)
    u, v = rays_to_uv(X, Y, yaw, pitch)
    return sample(pano, u, v)


def gray(a):
    g = a @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    g = g - g.mean()
    return g / (np.linalg.norm(g) + 1e-6)


def downsample(img, W, H):
    h, w, _ = img.shape
    ys = (np.arange(H) + 0.5) * h / H
    xs = (np.arange(W) + 0.5) * w / W
    X, Y = np.meshgrid(xs / w, ys / h)
    hh, ww, _ = img.shape
    return img[np.clip((Y * hh).astype(int), 0, hh - 1), np.clip((X * ww).astype(int), 0, ww - 1)]


def save(arr, path, fmt):
    h, w, _ = arr.shape
    img = bpy.data.images.new(os.path.basename(path), w, h)
    rgba = np.concatenate([arr[::-1].astype(np.float32), np.ones((h, w, 1), np.float32)], axis=2)
    img.pixels.foreach_set(rgba.ravel())
    img.filepath_raw = path
    img.file_format = fmt
    if fmt == "JPEG":
        bpy.context.scene.render.image_settings.quality = 90
    img.save()
    bpy.data.images.remove(img)
    print("[13] saved", path)


def skirt_pixels():
    """Toạ độ px trên ảnh nền chính (4096x2184) của từng điểm tấm phụ (có thể nằm ngoài 0..4096)."""
    xs = np.linspace(SKIRT_X[0], SKIRT_X[1], SKIRT_W)
    ys = np.linspace(SKIRT_Y[1], SKIRT_Y[0], SKIRT_H)          # hàng 0 = trên cùng
    X, Y = np.meshgrid(xs, ys)
    px = (X - MAIN_X[0]) / (MAIN_X[1] - MAIN_X[0]) * OUT_W
    py = (MAIN_Y[1] - Y) / (MAIN_Y[1] - MAIN_Y[0]) * OUT_H
    return px, py


def blur(a, r=6, passes=3):
    for _ in range(passes):
        for ax in (0, 1):
            c = np.cumsum(np.pad(a, [(r + 1, r) if i == ax else (0, 0) for i in range(3)], mode="edge"), axis=ax)
            a = (np.take(c, range(2 * r + 1, c.shape[ax]), axis=ax) - np.take(c, range(0, c.shape[ax] - 2 * r - 1), axis=ax)) / (2 * r + 1)
    return a


if opt["skirt_night"]:
    # đêm: ảnh nền là tranh phẳng (không phải panorama) -> kéo dài bằng cách lật gương ra ngoài rồi làm mờ
    night = load(os.path.join(ROOT, "web", "textures", "bake", "backdrop_night.jpg"))
    px, py = skirt_pixels()
    mirror = lambda t: np.abs(((t + 1) % 2) - 1)
    u = mirror(px / OUT_W)
    v = np.where(py > OUT_H, 1.0, mirror(py / OUT_H))       # dưới đáy: kéo mép (không lật ngược đường phố)
    sk = blur(sample(night, u, v).astype(np.float32), 5, 3)
    save(sk, os.path.join(ROOT, "web", "textures", "bake", "backdrop_night_skirt.jpg"), "JPEG")
    sys.exit(0)

pano = load(PANO)
print("[13] pano", pano.shape)

if opt["search"]:
    view = load(VIEW)
    vh, vw, _ = view.shape
    W = 96; H = int(round(W * vh / vw))
    target = gray(downsample(view, W, H)).ravel()
    best = (-2, None)
    # thô
    for hfov in np.radians(np.arange(20, 95, 3)):
        for pitch in np.radians(np.arange(-35, 26, 2)):
            for yaw in np.radians(np.arange(-180, 180, 2)):
                s = float(gray(persp(pano, yaw, pitch, hfov, W, H)).ravel() @ target)
                if s > best[0]: best = (s, (yaw, pitch, hfov))
    print("[13] coarse", best[0], [round(math.degrees(a), 2) for a in best[1]])
    # tinh
    y0, p0, f0 = best[1]
    for hfov in f0 + np.radians(np.arange(-3, 3.01, 0.5)):
        for pitch in p0 + np.radians(np.arange(-2, 2.01, 0.25)):
            for yaw in y0 + np.radians(np.arange(-2, 2.01, 0.25)):
                s = float(gray(persp(pano, yaw, pitch, hfov, W, H)).ravel() @ target)
                if s > best[0]: best = (s, (yaw, pitch, hfov))
    yaw, pitch, hfov = best[1]
    res = {"score": round(best[0], 4), "yaw": math.degrees(yaw), "pitch": math.degrees(pitch), "hfov": math.degrees(hfov), "view_size": [vw, vh]}
    print("[13] best", res)
    with open(PARAMS, "w") as f: json.dump(res, f, indent=2)
    # ảnh so sánh: default_view | dựng lại từ panorama
    cmp_img = np.concatenate([downsample(view, 600, int(600 * vh / vw)), persp(pano, yaw, pitch, hfov, 600, int(600 * vh / vw))], axis=1).astype(np.float32)
    out = bpy.data.images.new("cmp", cmp_img.shape[1], cmp_img.shape[0])
    rgba = np.concatenate([cmp_img[::-1], np.ones(cmp_img.shape[:2] + (1,), np.float32)], axis=2)
    out.pixels.foreach_set(rgba.ravel()); out.filepath_raw = os.path.join(CLOUD, "refs", "Window", "Day", "pano", "match_check.png"); out.file_format = "PNG"; out.save()
    sys.exit(0)

# ---------------- dựng ảnh nền ----------------
m = json.load(open(PARAMS)) if os.path.exists(PARAMS) and "aspect" not in opt else {}
yaw = math.radians(opt.get("yaw", m.get("yaw", 0)))
pitch = math.radians(opt.get("pitch", m.get("pitch", 0)))
hfov = math.radians(opt.get("hfov", m.get("hfov", 45)))
vw, vh = m.get("view_size", [1206, 773])
aspect = opt.get("aspect", vw / vh)
if "preview" in opt:   # chỉ xuất khung nhìn qua cửa sổ để kiểm tra
    save(persp(pano, yaw, pitch, hfov, 960, int(960 / aspect)).astype(np.float32), opt["preview"], "PNG")
    sys.exit(0)
gx0, gy0, gx1, gy1 = GLASS
gw, gh = gx1 - gx0, gy1 - gy0
# khung default_view phủ kín ô kính (giữ tỉ lệ, phần thừa bị cắt)
if aspect > gw / gh:
    fh = gh; fw = gh * aspect
else:
    fw = gw; fh = gw / aspect
cx, cy = (gx0 + gx1) / 2, (gy0 + gy1) / 2
t = math.tan(hfov / 2)
px = np.arange(OUT_W) + 0.5
py = np.arange(OUT_H) + 0.5
X = ((px - cx) / fw) * 2 * t                     # mặt phẳng ảnh song song tấm nền -> ánh xạ tuyến tính
Y = (-(py - cy) / fh) * 2 * t / aspect
XX, YY = np.meshgrid(X, Y)
u, v = rays_to_uv(XX, YY, yaw, pitch)
out_img = sample(pano, u, v).astype(np.float32)
print("[13] built backdrop", out_img.shape, "yaw/pitch/hfov", [round(math.degrees(a), 2) for a in (yaw, pitch, hfov)])

mood = opt["mood"]
for path, fmt in [(os.path.join(ROOT, "web", "textures", "bake", f"backdrop_{mood}.jpg"), "JPEG"),
                  (os.path.join(ROOT, "web", "textures", "bake", f"backdrop_{mood}.png"), "PNG"),
                  (os.path.join(CLOUD, "blend", "bake", f"backdrop_{mood}.png"), "PNG")]:
    save(out_img, path, fmt)

# tấm phụ lớn phía sau: cùng phép chiếu panorama -> nối liền với tấm chính
spx, spy = skirt_pixels()
SX = ((spx - cx) / fw) * 2 * t
SY = (-(spy - cy) / fh) * 2 * t / aspect
su, sv = rays_to_uv(SX, SY, yaw, pitch)
save(sample(pano, su, sv).astype(np.float32), os.path.join(ROOT, "web", "textures", "bake", f"backdrop_{mood}_skirt.jpg"), "JPEG")
