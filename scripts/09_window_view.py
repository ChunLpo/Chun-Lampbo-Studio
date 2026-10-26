"""Lắp ảnh phong cảnh của Chun (refs/Window/Day|Night) vào tấm nền sau cửa sổ.

Chạy:  blender -b --factory-startup -P scripts/09_window_view.py -- [--day 2] [--night 2]
Ghi:   blend/bake/backdrop_<day|night>.png  (08_export_web.py sẽ chép tiếp)
       web/textures/bake/backdrop_<day|night>.png  (xem ngay trên web, không cần export lại)

Tấm nền (window_backdrop) là mặt phẳng x -11.25..11.25, y -2..10 (m), đặt sau cửa sổ ~4.6 m.
Ảnh được đặt vào hình chữ nhật PLACE bên dưới; ngoài vùng đó kéo dài mép ảnh (trời / đường).
"""
import glob
import os
import sys

import bpy
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_memo = os.path.join(ROOT, "cloud_path.txt")   # thư mục tài nguyên (OneDrive: blend, refs, renders) – scripts/link_cloud.ps1
CLOUD = open(_memo, encoding="utf-8-sig").read().strip() if os.path.exists(_memo) else ROOT
OUT_W, OUT_H = 2048, 1092
PLANE_X = (-11.25, 11.25)
PLANE_Y = (-2.0, 10.0)

# Vị trí ảnh trên tấm nền (mét). Cửa sổ nhìn từ camera chính thấy khoảng x -0.4..5.0, y 2.3..6.0
# ảnh lớn hơn (rộng 15 m, cao ~5.6 m, mép dưới ~0.9 m) -> nhìn xéo / nhìn thấp từ bàn vẫn không lộ mép
PLACE = {"cx": 2.3, "cy": 3.7, "width": 15.0}
# Chỉnh màu nhẹ cho hợp phòng: nhân sáng (ngày / đêm)
GAIN = {"day": 1.0, "night": 1.0}

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
pick = {"day": 2, "night": 2}
for i, a in enumerate(args):
    if a in ("--day", "--night"):
        pick[a[2:]] = int(args[i + 1])


def load(path):
    img = bpy.data.images.load(path)
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(px)  # sRGB byte image -> giá trị 0..1 giữ nguyên (không đổi không gian màu)
    bpy.data.images.remove(img)
    return px.reshape(h, w, 4)[:, :, :3]  # hàng 0 = dưới cùng


def sample(src, u, v):
    """Lấy mẫu song tuyến, u/v 0..1 (ngoài khoảng -> kẹp mép)."""
    h, w, _ = src.shape
    x = np.clip(u, 0, 1) * (w - 1)
    y = np.clip(v, 0, 1) * (h - 1)
    x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int)
    x1 = np.minimum(x0 + 1, w - 1); y1 = np.minimum(y0 + 1, h - 1)
    fx = (x - x0)[..., None]; fy = (y - y0)[..., None]
    top = src[y0, x0] * (1 - fx) + src[y0, x1] * fx
    bot = src[y1, x0] * (1 - fx) + src[y1, x1] * fx
    return top * (1 - fy) + bot * fy


def compose(src, gain):
    h, w, _ = src.shape
    height = PLACE["width"] * h / w
    xs = np.linspace(PLANE_X[0], PLANE_X[1], OUT_W)
    ys = np.linspace(PLANE_Y[0], PLANE_Y[1], OUT_H)
    X, Y = np.meshgrid(xs, ys)
    u = (X - (PLACE["cx"] - PLACE["width"] / 2)) / PLACE["width"]
    v = (Y - (PLACE["cy"] - height / 2)) / height
    # ngoài vùng ảnh: trái/phải/trên lật gương; phía dưới KÉO mép đường phố xuống (không lật -> không ra bóng ngược)
    # rồi tan dần về màu trung bình của 1/4 dưới ảnh (sáng như mặt đường, không tối thành viền đen)
    mirror = lambda t: np.where(t < 0, -t, np.where(t > 1, 2 - t, t))
    vv = np.where(v < 0, 0.0, mirror(v))
    out = sample(src, mirror(u), vv)
    street = src[: max(1, h // 4)].reshape(-1, 3).mean(axis=0)
    fade = np.clip(-v * 2.5, 0, 1)[..., None]
    out = out * (1 - fade) + street * fade
    return np.clip(out * gain, 0, 1)


def save(arr, path, fmt):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img = bpy.data.images.new("bd_out", OUT_W, OUT_H, alpha=False)
    rgba = np.concatenate([arr, np.ones((OUT_H, OUT_W, 1), np.float32)], axis=2)
    img.pixels.foreach_set(rgba.astype(np.float32).ravel())
    img.filepath_raw = path
    img.file_format = fmt
    img.save(quality=90) if fmt == "JPEG" else img.save()
    bpy.data.images.remove(img)


for mood, folder in (("day", "Day"), ("night", "Night")):
    files = sorted(glob.glob(os.path.join(CLOUD, "refs", "Window", folder, "*.png")))
    src_path = next((f for f in files if f.endswith(f"_{pick[mood]}.png")), files[0])
    src = load(src_path)
    # web: 4096 JPG (ảnh nét qua cửa, file nhẹ); blend/bake: 2048 PNG như cũ cho pipeline bake
    OUT_W, OUT_H = 4096, 2184
    save(compose(src, GAIN[mood]), os.path.join(ROOT, "web/textures/bake", f"backdrop_{mood}.jpg"), "JPEG")
    OUT_W, OUT_H = 2048, 1092
    save(compose(src, GAIN[mood]), os.path.join(CLOUD, "blend/bake", f"backdrop_{mood}.png"), "PNG")
    print("[09]", mood, "<-", os.path.basename(src_path))
