# Bộ nhớ dự án cho Claude (dùng chung 2 máy qua GitHub)

Claude: đọc file này mỗi phiên (CLAUDE.md trỏ tới). Khi học được điều mới cần nhớ lâu dài
(Chun góp ý cách làm, quyết định, quy trình) → ghi thêm vào đây (ngắn, có ngày), commit + push.
`<CLOUD>` = thư mục tài nguyên trên OneDrive, đường dẫn trong `cloud_path.txt` (xem CLAUDE.md).

---

## Web (cập nhật 2026-12-10)

- 2026-12-10: Chun bảo bản ở máy 1 (ổ H:) là bản mới nhất → đã gộp nhánh mèo + puzzle `claude/frosty-thompson-8f0182`
  vào main và push (giữ cả commit của máy 2: GitHub Pages, Mo_web.bat). Máy 2: pull main trước khi làm.
- Web online: GitHub Pages https://chunlpo.github.io/Chun-Lampbo-Studio/ (repo public, tự đăng `web/` khi push main,
  `.github/workflows/pages.yml`). Mở trên máy: bấm đúp `Mo_web.bat`.

## Cách làm việc với Chun (góp ý của Chun – ưu tiên hơn CLAUDE.md)

- Mèo + puzzle đã vào main (Chun đồng ý 2026-12-10). Làm việc trên main, gộp + push như thường.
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

- Nguồn chuẩn: Notion DB "Web Content" (id e17773db61b04870b35a55c4a08a17bf, nằm trong trang project "Portfolio Website 3D"). Tên thương hiệu: **Chun Lampbo** (không dùng "Chun Studio").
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
- **Notion = "Chun Studio OS"** (homepage id 405f16be3dd681fda050e3b7efe1c100; tái cấu trúc 2026-11-08, tên tiếng Anh).
  Đọc trang con **Rules for AI** trước khi làm. Chỉ 6 database + 1 trang Content, KHÔNG tạo database/dashboard mới khi chưa hỏi Chun:
  · **Projects** (Type: Art / Content / Side Project / IP; Source = dự án vẽ gốc của Content) — việc nhỏ = checklist trong trang.
  · **Artworks** (ds d06f535a-8c5a-41d3-91b6-aa0c13adbd77; Chun muốn "mỗi project có database tranh riêng" 2026-11-08):
    1 DB chung, mỗi tranh 1 dòng nối về Project; trong trang project có gallery lọc theo project.
    Đã nhập 31 tranh (index 2025/2026, bỏ NDA) vào: AOV Splash Series, Original Work, Fan Art, Book Covers, Client Work (LOOM: chờ Chun xác nhận khách/cá nhân),
    Casual Portfolio & Studio Tests (test = Rights "Ask client"), Studies, Shelby Duck — Mascot (Type IP), The Last Cathedral (trống). Bỏ qua collage 2025 recap.
    Project Art mới → thêm linked gallery lọc Project = trang đó. Cột: Status (Idea/Sketch/Painting/Done/Posted), Rights (Public/Ask client/NDA), Image, Folder (đường dẫn + mã A25-xx/A26-xx).
    Trong trang project: Web Content (project Portfolio Website 3D), Faith Horror Bible + Characters (project The Last Cathedral).
  · **Content** (trang) chứa DB **Social Posts** (cũ "Quy trình Nội dung") + view Calendar/Timeline; bài nối về Project.
  · **Research** (gộp studio 76+5, ICP, Career Strategy 00–10, quyết định, template outreach; lọc theo Type).
  · **Brainstorm** (Raw/Reference/Exploring/Selected/Rejected/Archived). · **AI Handoff** (brief/kết quả trong thân trang).
  Không có DB Tasks (Chun bỏ). Đã xoá vào Trash: Lampbo OS cũ, Job Research 2025, CRM, Chiến lược & Quyết định, Hàng chờ Tài sản…
  Backup: `Marketing\backups\notion_2026-11-08\backup.md`. Mục AI thêm mới: trạng thái Draft/Raw/Researching, không bao giờ Approved.
  Gói Notion Free: giới hạn truy vấn SQL mỗi giờ → dùng view mode khi bị chặn.
- Kho video vẽ: `D:\Recording Art` + `E:\Recording` (~398 GB, 98 mp4; D: gần đầy). Artwork: `F:\CHUN\1. ARTWORK`.
  Chun muốn: làm content từ clip rồi XOÁ để giải phóng (luôn hỏi lại trước khi xoá).
- **Quyền đăng:** thư mục artwork nào Chun KHÔNG ghi chú NDA = đã được đăng công khai, dùng được (2026-10-27).
  Điêu Thuyền Nhật Nguyệt = splash Garena Liên Quân VN (`F:\CHUN\1. ARTWORK\2025\2025_working\AOV\dieuthuyen`);
  ảnh xuất ở `Marketing\exports\dieuthuyen\`, bài D1/D2/D4/D6 trên Notion "Social Posts" (trang Content) chờ duyệt.
- **Chun Exporter** (`Marketing\Chun Exporter\app`, cổng 5178; chạy trong pane bằng launch config `chun-exporter`):
  dự án = `Marketing_Chun\ChunRecorder_SourceExport\<tên>\Sources` (tên file `<Base>_SplashArt_AOVSkins_Sketch01/Color01/Rendering01/Final`),
  ảnh xuất ở `Marketing_Chun\ChunExporter_PublicExport\<tên>`. Khuôn kiểu trình bày AOV = dự án Hayate (theme blur, Barlow Condensed/Montserrat,
  ArtStation + LinkedIn, logo AOV + Garena). Bản 1.2 bỏ giai đoạn Thumbnail → đặt tên Sketch. Logo AOV trên thumbnail ArtStation = 50% cỡ cũ (Chun 2026-12-10, sửa trong public/boards.js).
  AOV đã xuất đủ (2026-12-10): Điêu Thuyền, Hayate (Chun làm), Veres & Quillen, Kahlii × Tachi, Wisp, Erin (Claude làm theo khuôn; ô Brief/Sharing để trống cho Chun viết).
- Xuất ảnh bằng ffmpeg: ảnh xám + màu lẫn nhau → thêm `format=yuvj444p` (nếu không lưới tile bị reset).
- **Không cài/lưu gì vào ổ C** (Chun dặn 2026-10-27). File nặng + công cụ ở `G:\ChunStudioOps_media`
  (ffmpeg 7.1 có NVENC ở `tools\ffmpeg`, contact sheet ở `contact_sheets\<dự án>`).
- Quét video: `Marketing\video_pipeline\scripts\video_scan.py <thư mục> --project <tên>` (Python uv 3.12, chạy `-I`)
  → `library/video_index/videos.csv`. ~3 giây/clip, không tốn token.
- Dọn clip (Chun duyệt 2026-10-27: tăng tốc x3, cắt app khác + đoạn đứng yên, GHI ĐÈ gốc):
  `video_pipeline\scripts\clean_recording.py <clip> --replace`, chạy bằng Python Blender (`H:\setup\blender 5.2\5.2\python\bin\python.exe -I`, có numpy).
  Nhận Photoshop qua **logo "Ps" xanh góc trên trái** (≥10 px xanh); đứng yên = canvas không đổi ≥3 s. Gắn tag `chun_clean_v1` → chạy lại tự bỏ qua.
  BÀI HỌC (2026-11-06): bản đầu so vùng giao diện → nhận nhầm cảnh PS là app khác; 2 clip Điêu Thuyền
  (02-05 20-44-08, 02-06 21-01-57) đã bị cắt quá tay và ghi đè, không khôi phục được. Luôn thử phân tích trên 2–3 clip khác ngày trước khi ghi đè hàng loạt.
  Chạy cả thư mục: `clean_folder.ps1 -Folder <dir>` qua `Invoke-CimMethod Win32_Process Create` (Start-Process vẫn bị tắt theo phiên chat; WMI thì không). Log: `logs/clean_folder.log`. Nhiều thư mục + ghép: `clean_queue.ps1 -Merge -Folders "E:\Recording\A knight*|D:\Recording Art\AOV_Erin"` (danh sách ngăn bằng `|` vì chạy -File qua WMI). `merge_folder.ps1` ghép clip đã dọn → `_<Tên>_TONGHOP_x3.mp4` (concat -c copy). Điêu Thuyền: đã dọn+ghép (8,8 giờ, 3,08 GB), 27 clip lẻ vào Thùng rác 2026-11-07.
  Clip D:\Recording Art (1920x1032) quay riêng vùng canvas+panel PS, KHÔNG có logo "Ps" → script tự nhận theo KHỔ HÌNH (không phải 16:9 = quay vùng) và chỉ cắt đứng yên. (Chỉ dựa logo <2% thì sai: màu xanh của tranh ở góc trái bị nhận là logo 2-14% → chặn oan.)
  Knight: dọn (38,9→0,7 GB) + ghép `_A_knight_of_7_kingdom_TONGHOP_x3.mp4` (3,9 giờ) 2026-11-07. Hàng đợi WMI vẫn có lúc chết khi phiên chat kết thúc → kiểm tra log, chạy lại (an toàn).
  Erin: dọn + ghép `_AOV_Erin_TONGHOP_x3.mp4` (7,5 giờ, 1,93 GB) 2026-11-08. AOV_VeresQuilen: thư mục chỉ có quyền Write, không Delete → os.replace lỗi; `overwrite()` giờ ghi đè nội dung; `apply_pending.py <dir>` áp các bản .clean_tmp đã OK. Clip lẻ Knight/Erin/VeresQuilen chưa xoá (chờ Chun).
  `speed_merge.ps1 -Folders "A|B"`: chỉ x3 (không phân tích/cắt) + ghép 1 clip/thư mục → `<thư mục>\_<Tên>_x3.mp4`, gốc giữ nguyên; bản x3 lẻ ở G:\ChunStudioOps_media\work\speed\. Toàn GPU (scale_cuda) ~30x thời gian thực. Chạy 2026-11-08 cho `Chun_______________\Recording\` (wisp, kahli tachi, Necromancer, Window view; .mkv 1080p60). Log `logs/speed_merge.log`.
  LỖI ĐÃ SỬA 2026-11-07: ffmpeg do Python gọi bị TREO (0 byte, không lỗi) khi dùng chung stdin/stdout/stderr với cửa sổ cha, và 1 lệnh ghi 2 file raw cũng treo → giờ `run_ff()` tách stdin/stdout, stderr ghi ra file, mỗi output 1 lệnh. Clip treo cũ phải kill hết trước khi chạy lại (2 tiến trình ghi cùng cv.raw sẽ kẹt nhau).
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

## Con mèo (bản tạm, 2026-10-26)

- Mèo TẠM = Quaternius "Animal Pack Vol.2" (CC0) – nguồn `<CLOUD>\assets\cat\Cat_Quaternius.blend` (+ LICENSE.txt).
  `scripts/19_cat_placeholder.py` thêm clip Sleep/Lie/Jump/Stretch/Eat (giữ Idle/Walking) → `web/models/cat.glb`.
  Chạy: `blender -b --disable-autoexec "<CLOUD>\assets\cat\Cat_Quaternius.blend" -P scripts/19_cat_placeholder.py [-- --preview <dir>]`.
- Web: `web/js/cat.js`, thông số `CAT` trong config.js. Mèo ngủ trong ngăn kéo TRÊN CÙNG (desk_drawer_1) →
  kéo ra: mèo dậy, nhảy lên ghế, nằm. Bấm mèo = vươn vai; nằm lâu = ngủ. Bát ăn trên sàn: bấm = đổ hạt → mèo xuống ăn rồi về ghế.
  Âm thanh đã gọi sẵn nhưng CHƯA có file: cat_meow, cat_purr, cat_jump, cat_eat, kibble (thêm vào sounds.json).
- Quyết định: xương Quaternius quá ít (24, không tai/hàm) → mèo thật của Chun dùng rig Cat của Rigify (có sẵn trong Blender).
  Chun nặn mèo → Claude gắn rig + làm anim thô, GIỮ TÊN CLIP như trên để web không phải sửa. Không có thư viện anim mèo thật miễn phí
  (Truebones hết miễn phí) → anim cần keyframe tay / tham khảo video.
  → ĐÃ THAY (2026-10-27) bằng LazyCat, xem mục dưới.

## Mèo thật: LazyCat (2026-10-27, nhánh mèo)

- Nguồn: `<CLOUD>\refs\fbx_Cat\` (4 mèo lớn, chung rig 54 xương: mí mắt, hàm, tai, 7 đốt đuôi). Chun chọn **LazyCat**.
  Shustriy nhập vào bị rách lưới; 5 file kitten là FBX 6.1 (Blender không mở). KHÔNG có texture (cat1_v3.png thiếu) → tô màu CAT.colors.
- Mỗi FBX = 1 dải dài (Take 001). `scripts/21_cat_lazy.py` cắt clip (bảng CLIPS), chuẩn hoá từng clip (nhìn +X, xương gốc về giữa,
  trừ phần đi thẳng → tại chỗ), dò + hoà điểm nối clip lặp → `web/models/cat.glb`. Chạy: `blender -b --factory-startup -P scripts/21_cat_lazy.py`.
- Clip: Idle, Reach, Lie (nằm rạp), CurlDown, Sleep, Stretch (thức dậy), Groom, Swat, Beg (đứng 2 chân), Eat, Loaf. Không có Walk/Jump
  → nhảy làm bằng code (khom – bay – chạm đất). Đoạn 362–404 trông như nằm nghiêng nhưng thân nâng cao → không dùng.
- Blender 5.x: action.fcurves không còn → anim_utils.action_get_channelbag_for_slot / fcurve_ensure_for_datablock.
  FBX từ Maya có xoay 90° ở armature → apply rotation (KHÔNG apply scale) trước khi xuất glTF.
- Mỗi clip xoay theo HƯỚNG MẶT (giữa 2 mắt − khớp đầu, trung bình cả clip) → mọi động tác mặt nhìn +X; Chun muốn mèo
  luôn quay mặt về phía người xem (màn hình người xem). Trong hộc yaw −1.57 (nhìn ra trước), trên ghế yaw −2.0 (3/4, đầu lọt
  khe giữa lưng ghế và tay vịn), ghế z ≥ 1.15 (ra trước mép bàn 0.87 – đứng 2 chân không bị mặt bàn cắt).
- Web: cat.rotation.order = 'YXZ' (mặc định XYZ + attach() làm góc > 90° bị lật → mèo xoay/nhảy NGƯỢC).
  Kiểm tra hướng bằng vị trí mắt (Eye_L/R − Head_M), không đoán. Dev: cat.debugPlay('Beg').

- Mắt LazyCat (không có texture): vẽ bằng shader trong `web/js/cat.js` (eyeMaterial) – tròng hổ phách, viền, con ngươi, đốm sáng; chỉnh ở `CAT.eye` (config.js). (2026-10-27)
- Chun KHÔNG thích mèo tự nặn bằng script (xấu) → giữ LazyCat + anim có sẵn, chuỗi "win" meme vỗ tay sẽ làm thêm trên rig LazyCat.

- **Chun tự làm animation** (2026-10-27): file `<CLOUD>\blend\cat_anim.blend` (tạo bằng `21_cat_lazy.py -- --out <tạm> --blend <file>`
  + `scripts/cat_blend_prep.py`: nhóm xương có màu, 6 action Win_* trống (dáng đứng từ Reach khung 23), video meme `refs\cat_meme`, CAM_meme).
  Hướng dẫn: `Note/cat-anim-guide.md` (cũng nằm trong file blend: Text "HUONG_DAN"). Chun nhắn "xuất mèo" →
  `blender -b "<CLOUD>\blend\cat_anim.blend" -P scripts/22_cat_export.py -- --sheet <dir>` → web/models/cat.glb + sheet duyệt.
  KHÔNG chạy lại --blend khi Chun đã làm (ghi đè anim của Chun). Chưa lắp win vào web cho tới khi Chun chốt sheet.

- Lớp "sống động" (2026-10-27, js/cat.js updateLife + CAT.life): nhìn theo chuột (interactions.js gọi cat.watch), chớp mắt
  (dáng mí nhắm lấy từ clip Sleep), giật tai, vẫy chóp đuôi, lắc đầu + quất đuôi khi từ chối, con ngươi to/nhỏ. Nhảy + xoay người
  chạy theo khung trong update (không gsap): khom + lắc mông -> parabol -> đáp; có clip `Jump` thì khớp CAT.jumpClip (takeoff/land).
  BẪY: AnimationMixer chỉ ghi lại khi giá trị đổi -> chỉnh xương sau mixer phải lưu/trả lại giá trị (saveTouched/resetTouched).
  Test khi khung trình duyệt ẩn: tự gọi cat.update(dt) (rAF dừng), cat.debugJump(to).

## Mini game "Bí ẩn con mèo" (2026-10-27, đã vào main 2026-12-10)

- Kịch bản: Notion "Web Content / 🐈 Bí ấn con mèo". Code: `web/js/puzzle.js`, thông số `PUZZLE` trong config.js.
- Hộc TRÁI = cabinet `desk_drawer_side` (khoá; chìa trong mục "Private" ở thanh ứng dụng – nền đỏ tối chữ trắng – mật khẩu không có số đúng,
  bấm icon chìa mới lấy được). Hộc PHẢI = drawer `desk_drawer_1..3` (kẹt tới khi giải tranh sketch trên bảng ghim:
  bấm mèo → mèo vào hộc → bấm hộc → hộc đóng). Mèo ở desk_drawer_1.
- "2 1 3" = SỐ LẦN cho ăn mỗi món: vàng 2, đỏ 1, xanh 3 (PUZZLE.feedOrder; trước là 3 7 6). Tờ giấy Notebook tự lấy số từ config. Sai → đếm lại. Đúng hết → `cat.celebrate()` (TẠM, chờ hoạt ảnh meme).
- Mở cabinet / ngăn kéo -> máy quay tự zoom vào trong (góc né ghế, PUZZLE.views); mèo ra ghế -> máy quay theo. Bấm ghế = zoom ghế
  (ghế "nhường" cú bấm cho vật ngay phía sau).
- Tranh sketch (2026-10-27): ảnh của Chun `<CLOUD>\refs\pin` (background.png = nhóm giấy trên-phải đã thay tấm bản đồ bằng ảnh trống;
  Group 1–4 = 4 bước) → `web/textures/content/pin/`. Gỡ hẳn PINBOARD_c2, thay bằng 1 tấm phẳng (background + nét sketch multiply).
  Thứ tự: bấm mèo → bấm mèo → bấm hộc. Chỉ vùng mèo / hộc bấm được (px trên background, PUZZLE.sketch.catArea / drawerArea).
  Tiếng TẠM: sounds/sketch_cat.mp3 (bản sao pin_rustle), sketch_drawer.mp3 (bản sao drawer_close) – Chun ghi đè file để thay.
- Chờ Chun: 3 ảnh sketch thật (`PUZZLE.sketch.images`), model chìa khoá + 3 món ăn thật, hoạt ảnh meme, âm thanh mèo.
