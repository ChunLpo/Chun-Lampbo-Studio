# Chun Studio – 3D portfolio website (Blender → Web)

## Người dùng

* Chun (Chun Studio): họa sĩ minh họa game/film. Dùng Figma, KHÔNG rành code → giải thích ngắn, bằng tiếng Việt, làm thay thay vì hướng dẫn gõ lệnh.
* Mỗi khi cần hiệu ứng hình ảnh/chuyển động: gợi ý thư viện hoặc nguồn code/cảm hứng.

## Bộ nhớ dự án (QUAN TRỌNG – đọc đầu mỗi phiên)

* Đọc `Note/claude-memory.md`: góp ý của Chun (ưu tiên hơn file này – vd KHÔNG gửi ảnh nếu Chun không hỏi; sửa thẳng file blend final, không tạo bản mới), trạng thái pipeline, công cụ trên máy.
* Chun làm trên 2 máy, lịch sử chat KHÔNG đồng bộ → điều gì cần nhớ lâu dài thì ghi vào `Note/claude-memory.md` (không dùng bộ nhớ riêng của máy), rồi commit + push.

## Mục tiêu

Website portfolio dạng phòng 3D (cảm hứng: felixrieseberg.com/made-by-mechanical-means — Blender điều khiển bằng Python, bake ánh sáng, Three.js + shader trộn lightmap).
Bước hiện tại: chỉnh ánh sáng/mood scene Blender cho "tỏa hơn, ấm hơn, chân thực hơn" theo `refs/MOOD`.

## File

* `Chun\\\\\\\\\\\\\\\_desk.blend` (\~380 MB) – scene bàn làm việc, KHÔNG ghi đè. Lưu bản sửa thành `blend/Chun\\\\\\\\\\\\\\\_desk\\\\\\\\\\\\\\\_v###.blend`.
* `refs/MOOD/` (+ `midjourney\\\\\\\\\\\\\\\_example/`) – mood: nắng chiều cam vàng xiên qua cửa sổ, tia nắng/vệt nắng, bounce mềm ấm, vùng tối xanh rêu (nóng–lạnh), đèn bàn + màn hình phát sáng (màn hình hiện tranh), haze + bloom nhẹ, phong cách stylized cozy.
* `refs/UI/` – ref giao diện web (dùng ở giai đoạn dựng web).
* Output: `renders/` (ảnh preview), `scripts/` (Python bpy), `blend/` (các phiên bản .blend).

## 2 thư mục (làm trên 2 máy)

* **Code (GitHub `ChunLpo/Chun-Lampbo-Studio`)**: thư mục này – `web/`, `scripts/`, `Note/`, `CLAUDE.md`, `.claude/launch.json`, `.mcp.json`.
* **Tài nguyên (OneDrive)**: `H:\OneDrive - Alchemist Studio\Chun_______________\Personal Branding\3Dwebsite_cloud` – `blend/`, `refs/`, `renders/`, `assets/`, `backups/`, `Chun_desk.blend` (gốc, KHÔNG ghi đè), `window_view.blend`, các `.blend1`. Từ giờ mọi tài nguyên lưu ở đây.
* Thư mục code KHÔNG chứa `blend/ refs/ renders/`. Đường dẫn thư mục tài nguyên nằm trong `cloud_path.txt` (git bỏ qua); script đọc biến `CLOUD` từ file này. Máy mới / đổi chỗ: `powershell -ExecutionPolicy Bypass -File scripts/link_cloud.ps1 -Cloud "<đường dẫn 3Dwebsite_cloud>"`.
* Chạy Blender: truyền đường dẫn đầy đủ trong thư mục tài nguyên, vd `blender -b "<CLOUD>\blend\Chun_desk_v008_final.blend" -P scripts/xx.py`. Ảnh chụp dev (`?dev`, `shot()`) lưu vào `<CLOUD>\renders\web`.
* `deploy/` (bản kéo thả lên Cloudflare Pages) tạo lại bằng `scripts/18_make_deploy.ps1` khi cần, không đưa lên git.
* Git: dùng `C:\ProgramData\Admin\GitHubDesktop\app-3.6.9\resources\app\git\cmd\git.exe` (máy không có git trong PATH).

## Hiện trạng render (ảnh Chun gửi)

* Nhiễu/fireflies nặng → sample thấp, chưa denoise, chưa clamp.
* Ánh sáng phẳng, vùng tối xám; màn hình đen; đèn bàn yếu; cửa sổ là backdrop vẽ.

## Kế hoạch

1. Đọc scene (đèn, World, camera, render settings, vật liệu) – báo cáo trước khi sửa.
2. Khử nhiễu: Cycles GPU (OptiX/CUDA), adaptive sampling, OIDN denoise, clamp indirect \~3–10, light tree.
3. Ánh sáng: Sun thấp cam vàng qua cửa sổ + volume nhẹ (god rays), fill lạnh vùng tối, tăng đèn bàn (blackbody \~2700K), emission màn hình với tranh của Chun.
4. Màu: AgX + Look phù hợp, bloom/glare, vignette nhẹ (Compositor).
5. Render preview nhỏ → Chun duyệt → lặp. Sau đó bake lightmap cho web (glTF + Three.js/R3F).

## Cách làm việc

* Ưu tiên chạy Blender headless bằng script: `blender -b Chun\\\\\\\\\\\\\\\_desk.blend -P scripts/xxx.py`; hoặc Blender MCP (`blender-mcp`, addon tab BlenderMCP → Connect) khi cần thao tác scene đang mở.
* Mỗi thay đổi = 1 script trong `scripts/` để làm lại được.
* Luôn so sánh preview trước/sau, gửi ảnh cho Chun duyệt.

