# Bộ nhớ dự án cho Claude (dùng chung 2 máy qua GitHub)

Claude: đọc file này mỗi phiên (CLAUDE.md trỏ tới). Khi học được điều mới cần nhớ lâu dài
(Chun góp ý cách làm, quyết định, quy trình) → ghi thêm vào đây (ngắn, có ngày), commit + push.
`<CLOUD>` = thư mục tài nguyên trên OneDrive, đường dẫn trong `cloud_path.txt` (xem CLAUDE.md).

---

## VIỆC ĐANG CHỜ (2026-12-09)

- **Máy 1 (máy nhà, ổ H:)**: Chun đã chỉnh nhiều setting web (mưa và các mục khác) ở máy 1 nhưng CHƯA đẩy lên GitHub
  (máy 2 + GitHub chỉ có web tới ~28/10). Claude ở máy 1: tìm mọi thay đổi web chưa commit/chưa push
  (thư mục code + mọi worktree + deploy/), commit + push lên GitHub, rồi gộp vào main. Xong thì xoá mục này.
- Web online: GitHub Pages https://chunlpo.github.io/Chun-Lampbo-Studio/ (repo public, tự đăng `web/` khi push main,
  `.github/workflows/pages.yml`). Mở trên máy: bấm đúp `Mo_web.bat`.
- Nhánh mèo + puzzle `claude/frosty-thompson-8f0182` vẫn chưa gộp main – hỏi Chun sau khi lấy được setting máy 1.

## Cách làm việc với Chun (góp ý của Chun – ưu tiên hơn CLAUDE.md)

- **Nhánh mèo (thử nghiệm)** `claude/frosty-thompson-8f0182`: KHÔNG gộp vào main (web chính thức)
  khi Chun chưa bảo (2026-10-26). Các việc khác vẫn gộp main + push như thường.
- **Không gửi ảnh chụp/ảnh duyệt** sau mỗi thay đổi, chỉ gửi khi Chun hỏi (từ 2026-10-25).
  Vẫn tự chụp để kiểm tra (`?dev` + `shot()`), rồi báo ngắn bằng chữ.
- **Sửa thẳng file final** `<CLOUD>\blend\Chun_desk_v008_final.blend`, KHÔNG tạo v009, v010…
  (máy ít chỗ). File gốc `<CLOUD>\Chun_desk.blend` thì không bao giờ ghi đè.
  Trước khi sửa rủi ro: backup tạm vào scratchpad, không để trong blend/.
  Sửa xong: chạy 08_export_web rồi 09_window_view.
- Chọn cách **rẻ nhất** (không bake lại cho chỉnh nhỏ). Đề xuất trước khi làm việc lớn.
- Trả lời tiếng Việt, ngắn; làm thay, không bắt Chun gõ lệnh.

## Mood + pipeline Blender → web

- Mood: ngày = option 2, đêm = option 6 (scripts/mood_presets.py; ánh sáng v2 duyệt 2026-10-25).
  Ngày: nắng cửa sổ là nguồn chính. Đêm: đèn bàn là nguồn chính, không có sáng từ cửa sổ.
  Desktop web luôn mood đêm.
- Pipeline: 05_model_cleanup → 06_final_moods → 07_bake (lightmap + albedo atlas, ~2–3 h)
  → 08_export_web → web/ (vanilla Three.js r170, `scripts/dev_server.py` cổng 5174).
  Đèn bàn tắt = lightmap riêng của đèn (12_bake_lamp_off), web trừ ra.
- Nếu Chun tự sửa .blend → bake từ CHÍNH file đó (chạy lại 05 từ v004 sẽ xoá sửa của Chun).
- Tên object web dùng: `OBJECTS` trong web/js/config.js. Tinh chỉnh web: config.js
  (LM_FLOOR, GLOSS, BLOOM, LAMP_CONE, TABLET, IPAD, BOOK_OPEN, RADIO_SCREEN…).
- Ảnh duyệt: mở `localhost:5174/?dev`, `runShots()` / `shot(name)` → `<CLOUD>\renders\web\`.

## Cảnh ngoài cửa sổ

- HIỆN TẠI: 2 panorama của Chun `<CLOUD>\refs\Window\Chun_Day.webp`, `Chun_Night.webp`
  (equirect 1920x1080, giữa ảnh = hướng Camera.001). Dựng ảnh nền:
  `blender -b --factory-startup -P scripts/13_pano_backdrop.py -- --pano refs/Window/Chun_Day.webp --mood day --yaw 0 --pitch -2.21 --hfov 39.6 --aspect 1.7778`
  (đêm tương tự; `--preview <path>` chỉ xuất khung cửa sổ). Ra web/textures/bake/backdrop_{day,night}(.jpg, _skirt.jpg).
  `WINDOW_VIEW.enabled=false`. Hơi mờ vì pano chỉ rộng 1920 – muốn nét hơn cần pano ~6000–8000.
- Không dùng nữa: script 14 render từ `<CLOUD>\window_view.blend` (Camera.001 hfov 39.6°, pitch -2.21°)
  + shader `makeWindowView` (vẫn còn trong code, tắt).
- Mưa trên kính (2026-10-26): web/js/rain.js tự viết theo cảm giác Shadertoy "Raindrops on glass" (DdKyR1 –
  tác giả cấm copy/sửa nên KHÔNG chép code). Kính đọng hơi nước nhòe ảnh nền, giọt = thấu kính lộn ngược, giọt lăn có vệt.
  Kính lùi ra sau khung (RAIN.glassShift). Chỉnh: RAIN trong config.js (amount, fog, refract).
- room.js cắt mái/sàn/tường ở z -1.52 (`CLIP_OUTSIDE`); tấm nền phụ `BACKDROP_SKIRT` để không lộ mép.

## Nội dung + âm thanh (2026-10-25/26)

- Wacom: `<CLOUD>\refs\wacom\<Tên>.png` (sketch) + `<Tên> final.png` → tab tên <Tên>; The Shorekeeper đầu tiên.
  iPad: `<CLOUD>\refs\Ipad\*` → gallery nút ‹ ›. Thu nhỏ ảnh: `scripts/16_content_images.ps1`, danh sách trong config.js `TABLET` / `IPAD`.
- Khi mở Wacom/iPad: tranh hiện đúng màu gốc (lensFX `trueColor`, vẽ sau tone map).
- Âm thanh: web/sounds/sounds.json; `"cycle": true` = phát lần lượt 1→2→3 (hover, keyboard, wacom_draw – file của Chun ở `<CLOUD>\refs\SFX_chun`).
  File của Chun có thể là OGG đặt đuôi .mp3 → đổi sang mp3 thật bằng ffmpeg `H:\setup\Live2D Cubism 5.3\tools\ffmpeg\ffmpeg.exe`.
  Howler giới hạn âm lượng 1.0 (master sfx 0.7 → volume > ~1.4 không to thêm; muốn to hơn thì tăng trong file).
  Cà phê: coffee_sip (tự tạo) + coffee_pour (tap_water) – scripts/17_coffee_sounds.py. About me lật tờ = page_flip.

## Nội dung web theo Notion "Web Content" (2026-10-27)

- Nguồn chuẩn: Notion DB "Web Content" (trong hub Command Center). Tên thương hiệu: **Chun Lampbo** (không dùng "Chun Studio").
  Chữ chép NGUYÊN VĂN vào `web/js/content.js` (BOOKS, SELECTED_WORKS, WORKS, PINBOARD) – sửa Notion trước rồi chép lại.
- Ảnh tranh: `scripts/19_portfolio_images.ps1` (danh sách nguồn, bỏ NDA) -> `web/textures/content/works/`. Chun cho dùng tranh casual (Game Art & UI).
- Loading "The Lamp Breathes": `web/js/loader.js` + CSS `.loader` (CHUN/BO tắt, LAMP sáng rồi tắt cuối).
- iPad = trình phát video, KHÔNG hiện tên clip. Clip ở `web/textures/content/ipad/video/`, ghi vào `IPAD.videos`; trống = chiếu tranh như cũ.
  Clip thử `01_lighthouse.mp4` (~40 s): `scripts/20_ipad_intro_clip.ps1` (Pexels hải đăng + bản quay Điêu Thuyền đã crop + 18 bước Kahlii×Tachi
  + Trial of 7 + chữ CHUN LAMPBO). File làm việc ở `G:\ChunStudioOps_media\ipad_clip`. Bản quay OBS: canvas hay xoay/zoom –
  chỉ dùng đoạn canvas đứng yên (Điêu Thuyền 07/02 phút 21:30–29:30, 10/02 phút 40:18–40:32). Chưa có lời đọc (chờ giọng Chun).
- Bảng ghim = About (5 tờ, `web/js/pinNotes.js`, avatar Shelby Duck). Menu: Selected Works · About · Contact.
- Chưa làm: hộp About me (card box) còn chữ tạm "Based in …"; năm / vai trò / người cùng làm của từng tranh chờ Chun xác nhận.

## Marketing / MXH (từ 2026-10-26)

- Thư mục gốc: `H:\OneDrive - Alchemist Studio\Chun_______________\Personal Branding\Marketing`.
  Guide line của Chun: `Guide line/# PROJECT CHUN STUDIO — AI-ASSISTED.txt` (đọc trước khi làm marketing).
  Audit + kế hoạch: `docs/00_audit_va_ke_hoach.md`. Chun kéo ảnh vào `00_inbox/`.
- KHÔNG tự đăng/gửi/tương tác; mọi bài cần Chun duyệt. Ngân sách ≤ 1.000.000 VND/tháng.
- Buffer: org "My organization" (Free: 3 kênh, 10 bài hẹn giờ), chưa nối kênh (2026-10-26).
- Notion (đã nối 2026-10-27): hub "Chun Studio OS — Command Center" (id 405f16be3dd681fda050e3b7efe1c100)
  = nơi duyệt chính, đọc trước khi làm. Có trang "Client Positioning & ICP v1": kênh chính LinkedIn + ArtStation,
  khách: studio indie/AA fantasy + publisher nhỏ/vừa. Mỗi bảng có cột trùng EN/VN ("X" và "X 1") → đang điền cả hai, chờ Chun quyết gộp.
  Thêm mục mới ở trạng thái Draft/Needs Owner Review, không bao giờ Approved.
- Kho video vẽ: `D:\Recording Art` + `E:\Recording` (~398 GB, 98 mp4; D: gần đầy). Artwork: `F:\CHUN\1. ARTWORK`.
  Chun muốn: làm content từ clip rồi XOÁ để giải phóng (luôn hỏi lại trước khi xoá).
- **Quyền đăng:** thư mục artwork nào Chun KHÔNG ghi chú NDA = đã được đăng công khai, dùng được (2026-10-27).
  Điêu Thuyền Nhật Nguyệt = splash Garena Liên Quân VN (`F:\CHUN\1. ARTWORK\2025\2025_working\AOV\dieuthuyen`);
  ảnh xuất ở `Marketing\exports\dieuthuyen\`, bài D1/D2/D4/D6 trên Notion "Quy trình Nội dung" chờ duyệt.
- Xuất ảnh bằng ffmpeg: ảnh xám + màu lẫn nhau → thêm `format=yuvj444p` (nếu không lưới tile bị reset).
- **Không cài/lưu gì vào ổ C** (Chun dặn 2026-10-27). File nặng + công cụ ở `G:\ChunStudioOps_media`
  (ffmpeg 7.1 có NVENC ở `tools\ffmpeg`, contact sheet ở `contact_sheets\<dự án>`).
- Quét video: `Marketing\video_pipeline\scripts\video_scan.py <thư mục> --project <tên>` (Python uv 3.12, chạy `-I`)
  → `library/video_index/videos.csv`. ~3 giây/clip, không tốn token.
- Dọn clip (Chun duyệt 2026-10-27: tăng tốc x3, cắt app khác + đoạn đứng yên, GHI ĐÈ gốc):
  `video_pipeline\scripts\clean_recording.py <clip> --replace`, chạy bằng Python Blender (`H:\setup\blender 5.2\5.2\python\bin\python.exe -I`, có numpy).
  Nhận Photoshop qua thanh menu trên + thanh công cụ trái; đứng yên = canvas không đổi ≥3 s. Gắn tag `chun_clean_v1` → chạy lại tự bỏ qua.
  EDL ở `video_pipeline/edit_lists/`. Tốc độ ~2–3% thời lượng clip (GPU). Kết quả HEVC rất nhẹ (38 ph → 4,6 ph, 1,7 GB → 20 MB).
- Clip OBS quay toàn màn hình 1280×720, canvas nhỏ + có Discord/YouTube → phải cắt trước khi đăng; ảnh tĩnh lấy từ file gốc.
- Báo trước Chun khi việc nào tốn nhiều token (vd đọc hàng chục ảnh).
- **Chun Studio Panel** (plugin Photoshop UXP, 2026-10-28): `Marketing\video_pipeline\ps_recorder\` (README hướng dẫn).
  Ghi timelapse theo nét (so `activeHistoryState`, `imaging.getPixels` 2048 px) → `G:\ChunStudioOps_media\timelapse\<tranh>\frames`;
  `watcher.py` (chạy ẩn bằng `start_watcher.vbs`) ghép mỗi 1000 ảnh (NVENC, kiểm tra đủ khung mới xoá, giữ 1 đoạn dự phòng),
  FINISH → master.mp4 + ảnh quá trình + Shorts 45 s + 16:9 → `Marketing\exports\<tranh>\process`; jobs xuất MXH/crop.
  Watcher đã thử với dữ liệu giả; plugin CHƯA thử trong Photoshop thật. Để sau: kiểm tra value, cờ NDA, nhắc nghỉ, đóng gói .ccx.
  VIỆC TIẾP (Chun, 2026-10-28): (1) kiểm tra lần vẽ thử đầu tiên; (2) Chun thường gửi khách 3 sketch + 3 color option →
  thêm nút "Lưu template" tự động hoá bộ mốc này (Sketch 1–3, Color 1–3 → ảnh ghép gửi khách). Session: "Photoshop recording plugin".
- **Thư mục có "NDA" trong tên = bảo mật mặc định** (Chun 2026-10-27): không xem/crop/đăng/tải lên. Quy tắc: `Marketing\config\rights_rules.md`.
- Artwork 2025 đã phân loại (A/B/C/NDA): `Marketing\library\artwork_index\artwork_2025.csv`; kế hoạch 2026 nháp trên Notion (trang con của hub).
  Xem tranh rẻ: `Marketing\library\scripts\art_overview.ps1 -List <txt "nhãn|đường dẫn"> -Out <jpg>` (ffmpeg đọc được cả PSD) → xem 1 ảnh lưới thay vì từng ảnh.
- Việc 2026 ở 2 nơi (có trùng): `H:\CHUN Premium---------\Work` (máy nhà) + `OneDrive\...\Chun_______________\Working` (cloud).
  Đã phân loại: `artwork_2026.csv`. Bỏ qua file 3D. Casual (WordNut, Hungryfoo…) = portfolio phụ riêng. AOV = khách chính (7 splash).
  Kế hoạch: Notion "Kế hoạch nội dung 2026 — kho 2025 + 2026 (nháp)" (id 405f16be3dd681c4b5d4f485e61dfb06).
- **Shelby Duck = mascot của Chun Studio, dùng xuyên suốt** (2026-10-27). Vịt chibi kem, mũ nồi xám, ngậm tẩu có khói,
  áo khoác xanh xám + gile nâu. File: `Personal Branding\Shelby Duck`. Hồ sơ: `Marketing\config\brand_mascot.md`.

## Công cụ / máy

- Blender 5.2: `H:\setup\blender 5.2\blender.exe` (`-b -P script -- args`). Python thường KHÔNG có numpy → chạy script numpy bằng Blender.
- Blender MCP: addon chính thức Blender Lab (cổng 9876) + cầu nối `scripts/blender_lab_bridge.py` khai báo trong `.mcp.json`.
  uv ở `C:\Users\Admin\.local\bin` (không có trong PATH); cần `UV_PYTHON_INSTALL_DIR=C:\Users\Admin\.uv\python`; ghim `mcp<2`.
- Git: không có trong PATH → `C:\ProgramData\Admin\GitHubDesktop\app-3.6.9\resources\app\git\cmd\git.exe`
  (push: đặt `GIT_TERMINAL_PROMPT=1`, `GCM_INTERACTIVE=always`). Repo: github.com/ChunLpo/Chun-Lampbo-Studio.
- Host thử: Cloudflare Pages (Upload assets). Tạo thư mục kéo thả: `scripts/18_make_deploy.ps1` → `deploy/` (git bỏ qua).
- **Máy 2** (ổ C+D, không có ổ H; kiểm tra 2026-10-26):
  `<CLOUD>` = `C:\Users\admin\OneDrive - Alchemist Studio\Chun_______________\Personal Branding\3Dwebsite_cloud`.
  Code ở `D:\3Dwebsite\Chun-Lampbo-Studio`. Blender **5.1.1** `D:\setup\blender\blender.exe` (máy 1 là 5.2 → file lưu ở 5.2 mở bằng 5.1 có thể cảnh báo).
  Git có trong PATH. KHÔNG có Python thường, uv, ffmpeg → web server dùng Python của Blender.
  launch.json chạy qua `scripts/serve.ps1` (tự tìm Python: uv → Blender → PATH) nên dùng chung cho cả 2 máy.
  Blender MCP chưa chạy được ở máy này (thiếu uv). Ổ C chỉ còn ~24 GB trống.
- PowerShell 5: file .ps1 có tiếng Việt phải lưu UTF-8 **có BOM**, nếu không sẽ lỗi cú pháp.
