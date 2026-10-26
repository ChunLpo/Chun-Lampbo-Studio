"""
09 – Chọn âm từ các gói CC0 trong refs/SFX/, chuẩn hoá rồi xuất .mp3 vào web/sounds/.

Chạy (Blender chỉ dùng làm công cụ âm thanh, KHÔNG mở file .blend nào):
  "H:/setup/blender 5.2/blender.exe" -b --factory-startup --python scripts/09_build_web_sounds.py

Muốn đổi âm: sửa đường dẫn nguồn trong PICKS rồi chạy lại.
Xử lý mỗi file: gộp về mono, cắt khoảng lặng đầu/cuối (trừ vòng lặp), đưa đỉnh về -3 dB,
fade-in/out 5 ms, xuất mp3 (128 kbps; nền 96 kbps).
"""
import os

import aud
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
_memo = os.path.join(ROOT, "cloud_path.txt")   # thư mục tài nguyên (OneDrive: blend, refs, renders) – scripts/link_cloud.ps1
CLOUD = open(_memo, encoding="utf-8-sig").read().strip() if os.path.exists(_memo) else ROOT
SFX = os.path.join(CLOUD, "refs", "SFX")
OUT = os.path.join(ROOT, "web", "sounds")
os.makedirs(OUT, exist_ok=True)

K_RPG = "kenney_rpg-audio/Audio"
K_IF = "kenney_interface-sounds/Audio"
K_UI = "kenney_ui-audio/Audio"
K_IMP = "kenney_impact-sounds/Audio"
K_JIN = "kenney_music-jingles/Audio/Pizzicato jingles"
LAL = "oga_various-sfx_laleksic"
PAPER = "oga_paper-sfx_luckius/WAV"
PENCIL = "oga_pencil-sounds_antumdeluge/flac"

# tên trên web -> (file nguồn trong refs/SFX, là vòng lặp?)
PICKS = {
    "ui_hover":         (f"{K_UI}/rollover2.ogg", False),
    # sách
    "book_pull":        (f"{K_RPG}/bookPlace1.ogg", False),
    "book_place":       (f"{K_RPG}/bookPlace2.ogg", False),
    "book_open":        (f"{K_RPG}/bookOpen.ogg", False),
    "book_close":       (f"{K_RPG}/bookClose.ogg", False),
    "page_flip_1":      (f"{K_RPG}/bookFlip1.ogg", False),
    "page_flip_2":      (f"{K_RPG}/bookFlip2.ogg", False),
    "page_flip_3":      (f"{K_RPG}/bookFlip3.ogg", False),
    # màn hình
    "mouse_click":      (f"{K_UI}/mouseclick1.ogg", False),
    "window_open":      (f"{K_IF}/open_001.ogg", False),
    "email_sent":       (f"{K_IF}/confirmation_001.ogg", False),
    # wacom
    "pen_scratch_loop": (f"{PENCIL}/pencil_write.flac", True),
    "paper_cover":      (f"{PAPER}/Paper Sound - 2.wav", False),
    "reveal_done":      (f"{K_JIN}/jingles_PIZZI00.ogg", False),
    # pinboard
    "pin_rustle":       (f"{PAPER}/Paper Sound - 1.wav", False),
    "pin_tap":          (f"{K_IMP}/impactSoft_medium_000.ogg", False),
    # ngăn kéo / cửa tủ
    "drawer_open":      (f"{LAL}/drawer_open.wav", False),
    "drawer_close":     (f"{LAL}/drawer_close.wav", False),
    "cabinet_open":     (f"{LAL}/door_creak_open.wav", False),
    "cabinet_close":    (f"{LAL}/door_creak_close.wav", False),
    # đèn bàn (công tắc kim loại) + công tắc tường (thu âm công tắc đèn thật)
    "lamp_on":          (f"{K_RPG}/metalClick.ogg", False),
    "lamp_off":         (f"{K_RPG}/metalLatch.ogg", False),
    "switch_on":        (f"{LAL}/switch_on.wav", False),
    "switch_off":       (f"{LAL}/switch_off.wav", False),
    # nền (bản cũ isaiah658 / alxl bị rè: micro nhiễu + mưa toàn tiếng xì -> đã thay)
    "amb_day_loop":        ("oga_birds-wind_springspring/Birds and Wind - Ambient_1.ogg", True),
    "amb_night_rain_loop": ("oga_rain-loopable_ylmir/1.ogg", True),
}

# Nền: lọc bớt tần số cao (Hz, cho êm, hết xì), cân theo độ to trung bình (dB RMS) thay vì đỉnh,
# nối đuôi vào đầu (giây) để vòng lặp không bị "tách".
AMB = {
    "amb_day_loop":        {"lowpass": 7000, "rms_db": -30, "xfade": 2.0},
    "amb_night_rain_loop": {"lowpass": 4500, "rms_db": -30, "xfade": 2.0},
}

PEAK = 10 ** (-3 / 20)      # -3 dB
GATE = 10 ** (-45 / 20)     # dưới mức này coi là im lặng
FADE = 0.005


def process(src, loop):
    snd = aud.Sound(src)
    rate = int(snd.specs[0])
    x = np.asarray(snd.data(), dtype=np.float32)
    if x.ndim == 2:
        x = x.mean(axis=1)
    if not loop:
        idx = np.nonzero(np.abs(x) > GATE)[0]
        if len(idx):
            pad = int(rate * 0.01)
            x = x[max(0, idx[0] - pad): min(len(x), idx[-1] + pad * 3)]
        n = max(1, int(rate * FADE))
        if len(x) > 2 * n:
            x[:n] *= np.linspace(0, 1, n)
            x[-n:] *= np.linspace(1, 0, n)
    peak = float(np.max(np.abs(x))) or 1.0
    x = x * (PEAK / peak)
    return x, rate


def lowpass(x, rate, hz):
    """Lọc thông thấp mềm (dốc dần trong 1 quãng tám) bằng FFT."""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / rate)
    g = np.clip(1 - np.log2(np.maximum(f, 1) / hz), 0, 1)  # 1 dưới hz, về 0 ở 2*hz
    return np.fft.irfft(X * g, len(x)).astype(np.float32)


def ambience(x, rate, lowpass_hz, rms_db, xfade):
    x = lowpass(x, rate, lowpass_hz)
    n = int(rate * xfade)
    t = np.linspace(0, 1, n, dtype=np.float32)
    head = x[:n] * np.sqrt(t) + x[-n:] * np.sqrt(1 - t)  # nối đuôi vào đầu (equal-power)
    x = np.concatenate([head, x[n:-n]])
    rms = float(np.sqrt(np.mean(x ** 2))) or 1.0
    x = x * (10 ** (rms_db / 20) / rms)
    peak = float(np.max(np.abs(x)))
    if peak > PEAK:
        x = x * (PEAK / peak)
    return x


report = []
for name, (rel, loop) in PICKS.items():
    src = os.path.join(SFX, rel)
    if not os.path.exists(src):
        report.append(f"MISSING {name}: {rel}")
        continue
    x, rate = process(src, loop)
    if name in AMB:
        a = AMB[name]
        x = ambience(x, rate, a["lowpass"], a["rms_db"], a["xfade"])
    out =os.path.join(OUT, name + ".mp3")
    buf = aud.Sound.buffer(x.reshape(-1, 1), rate)
    buf.write(out, rate=rate, channels=aud.CHANNELS_MONO, format=aud.FORMAT_S16,
              container=aud.CONTAINER_MP3, codec=aud.CODEC_MP3,
              bitrate=96000 if name.startswith("amb_") else 128000)
    report.append(f"{name:22s} {len(x) / rate:6.2f}s  {os.path.getsize(out) // 1024:5d} KB  <- {rel}")

print("\n".join(report))
total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT) if f.endswith(".mp3"))
print(f"TOTAL {total / 1e6:.2f} MB")
