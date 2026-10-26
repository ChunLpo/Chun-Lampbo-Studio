# Chun Studio – web 3D

Trang web không cần cài đặt hay build: HTML + JavaScript thuần, Three.js và GSAP nạp từ CDN.

## Xem thử trên máy
Mở một web server trong thư mục `web/`. Trong app Claude, chỉ cần nhờ "chạy web" (cấu hình nằm ở `.claude/launch.json`, cổng 5173).
Không mở `index.html` trực tiếp bằng file://, vì trình duyệt sẽ chặn việc tải model.

## Lắp model sau khi bake
1. `scripts/07_bake.py`: bake ánh sáng ngày/đêm, ra `blend/bake/*.png`.
2. `scripts/08_export_web.py`: xuất `web/models/room.glb` và chép ảnh bake sang `web/textures/bake/`.
3. Tải lại trang.

## Cấu trúc
| File | Chức năng |
|---|---|
| `js/config.js` | **Mọi thông số chỉnh tay**: camera, thời gian chuyển mood, hiệu ứng ống kính, tên object, danh sách dự án, menu |
| `js/room.js` | Nạp GLB, gắn vật liệu bake (ngày/đêm) |
| `js/bakedMaterial.js` | Shader: màu gốc (UV0) × lightmap (UV1) trộn ngày/đêm, tone map AgX; sáng lên khi rê chuột |
| `js/mood.js` | Chuyển ngày ↔ đêm (công tắc trên tường) |
| `js/cameraRig.js` | Góc chính diện, xoay giới hạn ±67.5°/±50.5°, khoá zoom, bay tới vật |
| `js/interactions.js` | Click/hover: sách, màn hình, tablet, sổ, đèn, bảng ghim, ngăn kéo, cửa tủ, công tắc |
| `js/screens/desktop.js` | Desktop trên màn Dell: Photoshop / Blender / Chrome / Services + dock, ô email thật |
| `js/screens/scratch.js` | Tablet: cọ tròn cào lớp giấy để lộ tranh, nút "Cover again" |
| `js/lensFX.js` | Hậu kỳ ống kính: quang sai màu ra viền, mờ viền, vignette, hạt film (FX on/low/off) |
| `js/dust.js` | Hạt bụi trong vệt nắng ban ngày |

## Còn để trống (TODO)
- Sách mở + lật trang (model sách mở có skin): hiện tạm hiện khung thông tin dự án.
- Tắt đèn bàn thật: cần bake thêm bộ "đèn tắt".
- Shader hạt mưa trên kính ban đêm (hiện chỉ là lớp kính mờ).
- Âm thanh ngăn kéo; gửi email (Formspree/Resend); link mạng xã hội thật; nội dung thật (ảnh dự án, layer Photoshop...).
- Nén texture KTX2 khi đưa lên hosting.
