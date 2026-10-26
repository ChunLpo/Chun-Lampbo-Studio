"""Web server xem thử (tắt cache để luôn thấy bản mới nhất). Dùng: python scripts/dev_server.py [port] [thư mục]

POST /__snap?name=xxx  (body = ảnh PNG/JPG)  -> lưu vào renders/web/xxx.png|jpg  (chỉ để chụp ảnh duyệt khi phát triển)
"""
import functools
import http.server
import os
import re
import sys
from urllib.parse import parse_qs, urlparse

port = int(sys.argv[1]) if len(sys.argv) > 1 else 5173
root = sys.argv[2] if len(sys.argv) > 2 else "web"
_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_memo = os.path.join(_ROOT, "cloud_path.txt")   # thư mục tài nguyên (OneDrive) – scripts/link_cloud.ps1
CLOUD = open(_memo, encoding="utf-8-sig").read().strip() if os.path.exists(_memo) else _ROOT
SNAP_DIR = os.path.join(CLOUD, "renders", "web")


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_POST(self):
        u = urlparse(self.path)
        if u.path != "/__snap":
            self.send_error(404)
            return
        name = re.sub(r"[^A-Za-z0-9_-]", "", parse_qs(u.query).get("name", ["snap"])[0]) or "snap"
        data = self.rfile.read(int(self.headers.get("Content-Length", 0)))
        ext = "jpg" if data[:2] == b"\xff\xd8" else "png"
        os.makedirs(SNAP_DIR, exist_ok=True)
        with open(os.path.join(SNAP_DIR, f"{name}.{ext}"), "wb") as f:
            f.write(data)
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"ok")


http.server.ThreadingHTTPServer(("", port), functools.partial(NoCache, directory=root)).serve_forever()
