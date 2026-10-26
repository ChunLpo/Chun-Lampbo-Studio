"""
Hai mood chính + CÔNG TẮC ngày/đêm.

Công tắc: Scene > Custom Properties > "night"  (0 = Ngày nắng chiều, 1 = Đêm mưa).
Mọi thông số dưới đây được nối vào công tắc bằng driver (Blender tự nội suy 0→1),
nên kéo thanh "night" là thấy chuyển mood ngay trong viewport.

Sửa số trong DAY / NIGHT rồi chạy lại scripts/03_day_night.py để cập nhật.
"""

DAY = dict(  # ref ①: nắng chiều nhẹ nhàng, ấm, cozy
    sun_color=(1.0, 0.56, 0.26), sun_strength=5.0,
    patch_color=(1.0, 0.55, 0.24), patch_power=7000,       # vệt nắng qua cửa sổ
    world_color=(0.16, 0.22, 0.21), world_strength=0.8,     # vùng tối xanh rêu
    haze=0.008,
    window_color=(1.0, 0.72, 0.45), window_power=420,       # trời hắt vào
    lamp_kelvin=2700, lamp_power=160, lamp_glow=10,         # đèn bàn
    monitor_emit=1.3, monitor_power=35,
    fill_color=(0.42, 0.62, 0.62), fill_power=1300,         # phụ lạnh cho vùng tối
    room_lamp_power=0, room_lamp_emit=0.0,                  # đèn cây góc phòng (tắt ban ngày)
    backdrop=(1.0, 0.86, 0.70),                             # tranh ngoài cửa sổ
    rain=0.0,                                               # hạt mưa trên kính
    exposure=0.0,
)

NIGHT = dict(  # ref ④: đêm mưa, ngoài tối xanh, đèn bàn ấm toả
    sun_color=(0.45, 0.55, 1.0), sun_strength=0.0,
    patch_color=(0.50, 0.60, 1.0), patch_power=900,        # ánh trăng/đèn đường lạnh qua cửa
    world_color=(0.03, 0.045, 0.085), world_strength=0.8,
    haze=0.005,
    window_color=(0.40, 0.50, 0.95), window_power=260,
    lamp_kelvin=2600, lamp_power=560, lamp_glow=28,
    monitor_emit=2.2, monitor_power=90,
    fill_color=(0.28, 0.36, 0.70), fill_power=420,
    room_lamp_power=260, room_lamp_emit=6.0,
    backdrop=(0.15, 0.18, 0.33),
    rain=1.0,
    exposure=0.25,
)

SWITCH = "night"


def _rgba(node, name):
    return next(s for s in node.inputs if s.name == name and s.type == "RGBA")


def channels():
    """Danh sách (struct, thuộc tính, index, khoá trong DAY/NIGHT, kênh màu)."""
    import bpy

    D = bpy.data
    sc = bpy.context.scene
    out = []

    def add(struct, prop, key, rgb=False):
        if struct is None:
            return
        if rgb:
            for i in range(3):
                out.append((struct, prop, i, key, i))
        else:
            out.append((struct, prop, -1, key, None))

    L = lambda n: D.objects[n].data if n in D.objects else None  # noqa: E731
    add(L("LIGHT_sun"), "color", "sun_color", True)
    add(L("LIGHT_sun"), "energy", "sun_strength")
    add(L("LIGHT_sun_patch"), "color", "patch_color", True)
    add(L("LIGHT_sun_patch"), "energy", "patch_power")
    add(L("LIGHT_window"), "color", "window_color", True)
    add(L("LIGHT_window"), "energy", "window_power")
    add(L("LIGHT_desk_lamp"), "temperature", "lamp_kelvin")
    add(L("LIGHT_desk_lamp"), "energy", "lamp_power")
    add(L("LIGHT_desk_lamp_glow"), "energy", "lamp_glow")
    add(L("LIGHT_monitor"), "energy", "monitor_power")
    add(L("LIGHT_fill_cool"), "color", "fill_color", True)
    add(L("LIGHT_fill_cool"), "energy", "fill_power")
    add(L("LIGHT_room_lamp"), "energy", "room_lamp_power")

    wn = sc.world.node_tree.nodes
    add(wn["Background"].inputs[0], "default_value", "world_color", True)
    add(wn["Background"].inputs[1], "default_value", "world_strength")
    if "MOOD_haze" in wn:
        add(wn["MOOD_haze"].inputs["Density"], "default_value", "haze")

    def node(mat, name):
        m = D.materials.get(mat)
        return m.node_tree.nodes.get(name) if m else None

    n = node("MON_screen_emit", "Emission")
    add(n.inputs[1] if n else None, "default_value", "monitor_emit")
    n = node("Material", "MOOD_tint")
    add(_rgba(n, "B") if n else None, "default_value", "backdrop", True)
    n = node("Material.010", "Principled BSDF")
    add(n.inputs["Emission Strength"] if n else None, "default_value", "room_lamp_emit")
    for mat in ("MAT_window_rain", "MAT_rain_streaks"):
        n = node(mat, "RAIN_amount")
        add(n.outputs[0] if n else None, "default_value", "rain")
    out.append((sc.view_settings, "exposure", -1, "exposure", None))
    return out


def _val(preset, key, ch):
    v = preset[key]
    return v[ch] if ch is not None else v


def build_switch():
    """Tạo thuộc tính công tắc + driver cho mọi kênh."""
    import bpy

    sc = bpy.context.scene
    if SWITCH not in sc:
        sc[SWITCH] = 0.0
    ui = sc.id_properties_ui(SWITCH)
    ui.update(min=0.0, max=1.0, soft_min=0.0, soft_max=1.0, step=10,
              description="Công tắc mood: 0 = Ngày (nắng chiều), 1 = Đêm (mưa)")
    n = 0
    for struct, prop, idx, key, ch in channels():
        d, nn = _val(DAY, key, ch), _val(NIGHT, key, ch)
        try:
            struct.driver_remove(prop, idx)
        except TypeError:
            pass
        fc = struct.driver_add(prop, idx)
        drv = fc.driver
        drv.type = "SCRIPTED"
        for v in list(drv.variables):
            drv.variables.remove(v)
        var = drv.variables.new()
        var.name = "s"
        var.type = "SINGLE_PROP"
        var.targets[0].id_type = "SCENE"
        var.targets[0].id = sc
        var.targets[0].data_path = f'["{SWITCH}"]'
        drv.expression = f"{d:.6g} + ({nn:.6g} - {d:.6g}) * s"  # biểu thức đơn giản, không cần bật Auto Run Python
        n += 1
    return n


def set_mood(name):
    """'day' / 'night' (hoặc số 0..1) -> bật công tắc và cập nhật driver."""
    import bpy

    sc = bpy.context.scene
    v = {"day": 0.0, "night": 1.0}.get(name, None)
    sc[SWITCH] = float(name) if v is None else v
    sc.frame_set(sc.frame_current)  # ép driver tính lại
