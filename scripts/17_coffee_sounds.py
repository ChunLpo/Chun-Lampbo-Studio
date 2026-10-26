"""Tiếng cốc cà phê cho web: húp (tự tạo) + rót đầy (cắt từ tap_water.wav – OGA laleksic, CC0).

Chạy:  blender -b --factory-startup -P scripts/17_coffee_sounds.py   (numpy của Blender; ffmpeg của Live2D để xuất mp3)
Ghi:   web/sounds/coffee_sip.mp3, web/sounds/coffee_pour.mp3
Muốn dùng tiếng khác: bỏ file vào web/sounds đúng tên trên là xong.
"""
import os
import subprocess
import wave

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_memo = os.path.join(ROOT, "cloud_path.txt")   # thư mục tài nguyên (OneDrive: blend, refs, renders) – scripts/link_cloud.ps1
CLOUD = open(_memo, encoding="utf-8-sig").read().strip() if os.path.exists(_memo) else ROOT
FF = r"H:\setup\Live2D Cubism 5.3\tools\ffmpeg\ffmpeg.exe"
OUT = os.path.join(ROOT, "web", "sounds")
SR = 44100
rng = np.random.default_rng(7)


def bandpass(x, f, q):
    """Lọc dải (biquad) với tần số giữa thay đổi theo thời gian f[i]."""
    y = np.zeros_like(x)
    x1 = x2 = y1 = y2 = 0.0
    for i in range(len(x)):
        w = 2 * np.pi * f[i] / SR
        al = np.sin(w) / (2 * q)
        b0, b2, a0, a1, a2 = al, -al, 1 + al, -2 * np.cos(w), 1 - al
        v = (b0 * x[i] + b2 * x2 - a1 * y1 - a2 * y2) / a0
        x2, x1, y2, y1 = x1, x[i], y1, v
        y[i] = v
    return y


def sip():
    # "xụp xụp": hơi gió qua môi (nhiễu lọc dải, cao độ lượn) theo vài nhịp + tiếng "ực" trầm ở cuối
    d = 0.62
    t = np.arange(int(SR * d)) / SR
    noise = rng.uniform(-1, 1, len(t))
    f = 1100 + 700 * np.sin(2 * np.pi * 2.2 * t) + 250 * np.sin(2 * np.pi * 23 * t)
    air = bandpass(noise, f, 3.5)
    bursts = sum(np.exp(-((t - c) / w) ** 2) * a for c, w, a in [(0.07, 0.045, 1.0), (0.19, 0.05, 0.8), (0.31, 0.06, 0.65)])
    bubbles = 1 + 0.6 * np.sin(2 * np.pi * 31 * t) * (rng.uniform(0.6, 1, len(t)))
    air = air * bursts * bubbles
    # ực
    g0 = 0.44
    tg = np.clip(t - g0, 0, None)
    gulp = np.sin(2 * np.pi * (230 * tg - 600 * tg ** 2)) * np.exp(-tg / 0.035) * (t > g0)
    click = bandpass(rng.uniform(-1, 1, len(t)), np.full(len(t), 900.0), 6) * np.exp(-tg / 0.006) * (t > g0) * 0.6
    y = air / (np.abs(air).max() + 1e-9) * 0.75 + gulp * 0.55 + click
    y *= np.minimum(1, t / 0.01) * np.minimum(1, (d - t) / 0.05)
    return y / np.abs(y).max() * 0.9


def write_wav(path, y):
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())


tmp = os.path.join(OUT, "_coffee_sip.wav")
write_wav(tmp, sip())
subprocess.run([FF, "-hide_banner", "-loglevel", "error", "-y", "-i", tmp, "-codec:a", "libmp3lame", "-q:a", "4",
                os.path.join(OUT, "coffee_sip.mp3")], check=True)
os.remove(tmp)

# rót đầy: 1.4 s nước chảy, bỏ âm cao chói (nghe như rót vào cốc sứ), vào/ra êm
tap = os.path.join(CLOUD, "refs", "SFX", "oga_various-sfx_laleksic", "tap_water.wav")
subprocess.run([FF, "-hide_banner", "-loglevel", "error", "-y", "-ss", "0.4", "-t", "1.4", "-i", tap, "-ac", "1",
                "-af", "lowpass=f=2600,highpass=f=180,afade=t=in:d=0.12,afade=t=out:st=1.0:d=0.4",
                "-codec:a", "libmp3lame", "-q:a", "4", os.path.join(OUT, "coffee_pour.mp3")], check=True)
print("ok: coffee_sip.mp3, coffee_pour.mp3")
