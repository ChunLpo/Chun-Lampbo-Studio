"""
Cầu nối MCP cho addon "MCP" chính thức của Blender Lab (Blender 5.1+).

Claude Code chạy file này (qua .mcp.json). Nó nhận lệnh từ Claude rồi gửi
code Python vào Blender đang mở qua cổng 9876 (addon phải đang bật).

Giao thức addon: mỗi kết nối gửi 1 JSON
  {"type": "execute", "code": "...", "strict_json": false} + "\\0"
và nhận lại 1 JSON + "\\0". Code đặt kết quả vào biến `result` (dict).
"""

import json
import os
import socket

from mcp.server.fastmcp import FastMCP, Image

HOST = os.environ.get("BLENDER_HOST", "localhost")
PORT = int(os.environ.get("BLENDER_PORT", "9876"))
TIMEOUT = float(os.environ.get("BLENDER_TIMEOUT", "600"))

mcp = FastMCP("blender")


def _send(code: str, strict_json: bool = False) -> dict:
    try:
        sock = socket.create_connection((HOST, PORT), timeout=10)
    except OSError as ex:
        return {
            "status": "error",
            "message": (
                f"Không kết nối được Blender ở {HOST}:{PORT} ({ex}). "
                "Hãy mở Blender và bật addon MCP (Edit > Preferences > Add-ons > MCP > Start)."
            ),
        }
    with sock:
        sock.settimeout(TIMEOUT)
        payload = json.dumps({"type": "execute", "code": code, "strict_json": strict_json})
        sock.sendall(payload.encode("utf-8") + b"\0")
        buf = bytearray()
        while not buf.endswith(b"\0"):
            chunk = sock.recv(65536)
            if not chunk:
                break
            buf.extend(chunk)
    return json.loads(bytes(buf).rstrip(b"\0").decode("utf-8"))


@mcp.tool()
def execute_python(code: str) -> str:
    """Chạy code Python (bpy) bên trong Blender đang mở.

    Gán kết quả muốn trả về vào biến `result` (phải là dict), ví dụ:
        import bpy
        result = {"objects": [o.name for o in bpy.data.objects]}
    print() cũng được trả về (stdout).
    """
    return json.dumps(_send(code), ensure_ascii=False, indent=1)


@mcp.tool()
def get_scene_info() -> str:
    """Tóm tắt scene hiện tại: file, engine, camera, đèn, World, danh sách object."""
    code = r'''
import bpy
sc = bpy.context.scene
objs = []
for o in sc.objects:
    d = {"name": o.name, "type": o.type, "loc": [round(v, 3) for v in o.location]}
    if o.type == "LIGHT":
        L = o.data
        d.update(light_type=L.type, energy=L.energy, color=list(L.color))
    objs.append(d)
result = {
    "file": bpy.data.filepath,
    "blender": bpy.app.version_string,
    "scene": sc.name,
    "engine": sc.render.engine,
    "resolution": [sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage],
    "camera": sc.camera.name if sc.camera else None,
    "world": sc.world.name if sc.world else None,
    "view_transform": sc.view_settings.view_transform,
    "look": sc.view_settings.look,
    "object_count": len(objs),
    "objects": objs[:300],
}
'''
    return json.dumps(_send(code), ensure_ascii=False, indent=1)


@mcp.tool()
def get_viewport_screenshot(max_size: int = 1200) -> Image:
    """Chụp vùng 3D Viewport lớn nhất trong Blender và trả về ảnh PNG."""
    code = r'''
import bpy, tempfile, os
path = os.path.join(tempfile.gettempdir(), "claude_blender_viewport.png")
best = None
for win in bpy.context.window_manager.windows:
    for area in win.screen.areas:
        if area.type == "VIEW_3D" and (best is None or area.width * area.height > best[1].width * best[1].height):
            best = (win, area)
if best is None:
    raise RuntimeError("Không tìm thấy 3D Viewport")
win, area = best
region = next(r for r in area.regions if r.type == "WINDOW")
with bpy.context.temp_override(window=win, area=area, region=region):
    bpy.ops.screen.screenshot_area(filepath=path)
img = bpy.data.images.load(path, check_existing=False)
w, h = img.size
s = min(1.0, MAX / max(w, h))
if s < 1.0:
    img.scale(int(w * s), int(h * s))
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
bpy.data.images.remove(img)
result = {"path": path}
'''.replace("MAX", str(int(max_size)))
    res = _send(code)
    if res.get("status") != "ok":
        raise RuntimeError(json.dumps(res, ensure_ascii=False, indent=1))
    with open(res["result"]["path"], "rb") as f:
        return Image(data=f.read(), format="png")


if __name__ == "__main__":
    mcp.run()
