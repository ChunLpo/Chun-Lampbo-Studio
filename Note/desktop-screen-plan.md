# Màn hình desktop + Notebook – thiết kế (v2, đã chọn hướng)

**Chun chọn:** kết hợp cả 3 hướng.
- **A + B = giao diện trên máy tính:** khung retro ấm của B (thư mục, taskbar, viền đậm, bóng cứng) chứa các app Photoshop / Blender / Chrome của A.
- **C = Notebook (menu):** mở từ **cuốn sổ trên bàn (3D)** và từ **tờ note dán trên desktop**. Hai lối vào dùng chung một menu.

Bám theo `Note/Chun_Studio_Interactive_Portfolio_Specification.md` (spec), mục 2.2, 4.1, 4.5, 6, 7.

**Cập nhật theo góp ý Chun:**
- Mockup chỉ là **wireframe** (bố cục + luồng). **Chun sẽ tự thiết kế lại giao diện** trong Figma; code sau sẽ theo bản Figma.
- **Mood đêm là mood chính** của tổng thể vì làm Notebook nổi bật hơn. Ngày là phụ.
- **Taskbar căn giữa**, đồng hồ nằm góc phải.
- Icon: **Photoshop**, **Blender** giữ đúng tên phần mềm. **Contact** dùng logo Chrome.
- **Selected Works và các phần mềm là 2 luồng tách riêng** (xem mục 2).
- **Bookmark Chrome** = logo + màu thương hiệu + tên mạng xã hội.

**Bản Design để Chun chỉnh (theo ref `refs/Monitor`):** https://claude.ai/artifact/8kidC1DKaQxsgH7vkkN8ZK. Gồm 10 artboard 1920×1080:
- **Shell:** khung dùng chung. Sửa ở đây thì mọi màn đổi theo.
- Desktop idle, Notebook, Style guide, Selected Works, Gallery, Xem tranh, Photoshop, Blender, Chrome.

Phong cách *cozy retro OS – night*:
- Khối pastel dày, cạnh dưới đổ màu đậm hơn như đất sét. Nội dung nằm trong khung kem `#F4EAD5`.
- Mỗi cửa sổ một màu: Works mù tạt `#E8B85C`, Gallery hồng đất `#D99A9A`, Xem tranh xanh rêu `#3D5A4C`, Photoshop xanh xám `#7FA3C9`, Blender cam san hô `#E07A52`, Chrome xanh xô thơm `#9DB69A`, Notebook tím lilac `#B9A3D0`.
- Icon đất sét 104 px.
- Font: Montserrat, riêng Notebook dùng Patrick Hand.

## Đã lắp vào web (2026-10-24)
- **Khi zoom vào màn hình:** HTML thật được dán khít lên 4 góc màn hình 3D, camera nhìn thẳng, màn hình chiếm ~86% khung. Chữ nét, nút bấm được.
- **Khi nhìn từ xa:** dùng ảnh. Điền `DESKTOP.idleImage` sau khi xuất PNG artboard 01.
- **File:**
  - `web/js/screens/desktop.js`: desktop + cửa sổ.
  - `web/js/screens/notebook.js`: Notebook.
  - `web/js/progress.js`: milestone, chỉ giữ trong phiên.
  - `web/css/desktop.css`: màu, kích thước theo Design.
- **Sửa nội dung trong `web/js/config.js`:**
  - `DESKTOP`: tranh + thể loại, các lớp PSD / bước Blender, email, link mạng xã hội.
  - `MILESTONES`, `NOTEBOOK_CONTENTS`, `NOTEBOOK_NOTES`: nội dung Notebook.
- **Notebook mở được từ 3 chỗ:** tờ note vàng, nút "Chun" ở taskbar, cuốn sổ trên bàn (hiện giữa trang). Các mục trong phòng (pinboard, sách, tablet) → camera bay tới.
- **Menu trên cùng:** Service / Contact → mở cửa sổ Chrome.
- **Sửa thêm ở `cameraRig.js`:** khi bay tới một vật, bỏ giới hạn zoom/xoay của góc nhà. Trước đó giới hạn này kéo camera lùi lại, nên không vật nào được xem gần.
- **Còn thiếu:**
  - Tranh, email, link thật.
  - Ảnh idle.
  - "Meet the artist" chưa có card box nên chưa hoàn thành được.
  - Chưa thử trên điện thoại.

Mockup bấm thử: `Note/desktop-mockup-v2.html`, xem tại http://localhost:5181/Note/desktop-mockup-v2.html (server "notes"). Bản v1 (3 hướng riêng): `Note/desktop-mockup.html`.

---

## 1. Bố cục màn hình (1920×1080)
| Vùng | Nội dung | Ghi chú |
|---|---|---|
| Cột icon trái | **Selected Works** (thư mục, to nhất = hành động chính), **Photoshop**, **Blender**, **Contact** (logo Chrome) | Spec 3.1: mỗi lúc chỉ nhấn mạnh 1 hành động chính |
| Góc phải trên | **Tờ note vàng "Notebook – x/y found"** → mở Notebook | Vừa là menu, vừa là gợi ý khám phá |
| Taskbar dưới (**căn giữa**) | Nút **✎ Chun** (thay cho Start, cũng mở Notebook) · 4 app ghim · cửa sổ đang mở; ☾/☀ + giờ ở góc phải | Spec 4.1 yêu cầu taskbar |
| Wallpaper | Tranh của Chun (ngày) / tranh đêm hoặc phủ màu đêm | |

**Không làm:** kéo thả cửa sổ, nhiều cửa sổ chồng nhau, cài đặt hệ thống giả (spec 4.1). Mỗi lúc chỉ mở 1 cửa sổ.

## 2. Các cửa sổ
**Luồng 1 – Selected Works (xem tranh):**
- Selected Works → các **thư mục thể loại**: Game Art, Splash Art, Key Art, Card Illustration, Concept Art… (danh sách do Chun chốt). Mỗi thư mục có ảnh bìa + số tranh.
- Bấm thư mục → **gallery** dạng lưới. Mỗi tranh có **tiêu đề + nhãn thể loại**.
- Bấm tranh → **xem lớn**: tiêu đề, thể loại, chú thích ngắn (tùy chọn), nút ← Previous / Next → (trong cùng thể loại) và nút quay lại thư mục.
- Thư mục tự sinh ra từ trường "thể loại" của từng tranh → Chun chỉ cần thêm tranh vào danh sách.

**Luồng 2 – Phần mềm (xem quá trình), giữ nguyên:**
- **Photoshop:** mỗi dự án là 1 tab `.psd`. Bảng layer: Final → Lighting → Flats → Sketch, bấm 👁 để bóc từng lớp. Mỗi lớp là 1 ảnh thật xuất từ PSD.
- **Blender:** 3 tab Blockout → Lighting → Render (ảnh hoặc clip ngắn thật).
- **Chrome:** thanh bookmark, mỗi nút = **logo + màu thương hiệu + tên** (ArtStation `#13AFF0`, Instagram gradient cam–hồng–tím, Behance `#1769FF`, LinkedIn `#0A66C2`, X đen…). Logo thật lấy từ bộ brand asset chính thức của từng mạng hoặc simpleicons.org; **link thật do Chun đưa**. Tiếp theo là lời mời "Let's work together", danh sách Services, email + nút **Copy email / Open mail app**. Form "nhận email giới thiệu" chỉ bật khi có dịch vụ gửi thật. **Không giả lập "đã gửi"** (spec 2.2 ch.04).
- Dữ liệu (spec 6, một nguồn duy nhất):
  - **Tranh:** `id, title, category, image, caption?`.
  - **Dự án quá trình** (Ps/Bl): `id, title, psLayers[], blStages[]`.
  - Nếu một tranh có file quá trình thì chỉ cần gắn `processId`. Sau này có thể thêm nút "See process" nối 2 luồng nếu Chun muốn (hiện tại tách riêng).

## 3. Notebook (C)
- **Một thành phần dùng chung:**
  - Mở từ tờ note / nút ✎ Chun: hiện **trong màn hình**, nằm bên phải, không che hết.
  - Mở từ cuốn sổ trên bàn: sổ **nhấc lên trước camera** (như sách), hiện ngoài màn hình.
  - Nên có thêm một nút sổ nhỏ cố định ở góc HUD (spec 3.4: luôn mở được).
- **3 tab (dạng tab giấy màu):**
  1. **Contents:** Selected Works · Process · About me (card box) · Career (pinboard) · Process videos (tablet) · Contact · Back to studio. Mục nằm trong phòng 3D → camera bay tới.
  2. **Milestones:** "x of y found" + thanh tiến độ, chia **The essentials** và **Little extras – no pressure**. Bí mật hiện "???" khi chưa tìm thấy. Ký hiệu ○ chưa thấy / ◐ đã thấy / ● hoàn thành.
  3. **Notes:** vài dòng viết tay của Chun (giọng con vịt mệt mỏi, hơi cáu).
- **Quy tắc tính tiến độ** (đã chạy trong mockup, tổng số tự đếm từ dữ liệu):

| Milestone | Đã thấy khi | Hoàn thành khi |
|---|---|---|
| View a selected work | mở Selected Works / 1 thư mục | mở xem lớn 1 tranh |
| Explore a process example | mở Ps hoặc Bl | bóc 1 layer / đổi 1 tab Blender |
| Meet the artist | mở card box | đọc 1 thẻ |
| Say hello | mở Chrome | bấm Copy email / mail / link mạng xã hội |
| Career pinboard (phụ) | mở bảng | mở 1 cụm |
| Open the artbook (phụ) | nhấc sách | lật 1 trang |
| A studio secret (phụ, ẩn) | – | xong chuỗi bí mật |

- Tiến độ chỉ giữ trong phiên (reload là mất). Muốn giữ lâu hơn thì dùng localStorage, nhưng cần Chun đồng ý (spec 7.3).

## 4. Ảnh xuất (Blender + web idle)
- Tỉ lệ **16:9**, frame Figma **1920×1080**, PNG @1x: `screen_idle_day.png`, `screen_idle_night.png`.
- Ảnh idle = desktop **không mở cửa sổ** + bong bóng **"Start here → my selected works"** (spec ch.00: một gợi ý duy nhất hướng về máy tính) + tờ note Notebook.
- Lề an toàn ~40 px. Icon/chữ cần đọc được từ xa thì ≥ 120 px. Tránh mảng trắng tinh (giữ ≤ #E8E0D0).
- **Đêm:** theme tím than + chữ kem, nhấn cam (`#e59a5b`), wallpaper tối/ấm. Màn hình là nguồn sáng thứ 2 sau đèn bàn.
- Chưa đo `monitor_screen` trong Blender (phiên khác đang mở scene) → cần xác nhận đúng 16:9.

## 5. Kỹ thuật web (đề xuất)
- **Idle** (nhìn từ xa) = texture ảnh PNG ở trên, giống hệt bản trong Blender.
- **Zoom vào** = HTML thật đặt lên mặt màn hình bằng **`CSS3DRenderer`**: chữ nét, nút/link/copy email hoạt động thật, dễ sửa. Cảm hứng: henryheffernan.com. Có thể giữ canvas (`web/js/screens/desktop.js`) làm dự phòng.
- Notebook là HTML/CSS (cùng code cho cả 2 lối vào). Khi mở từ sổ 3D thì dùng GSAP nhấc sổ lên rồi hiện panel.
- Style B: tự viết CSS như mockup (nhẹ), hoặc lấy ý từ **98.css / system.css / os-gui** rồi đổi màu.
- Hiệu ứng: GSAP cho cửa sổ (scale 0.92→1, 0.25 s), sổ trượt/nghiêng, tờ note "phập phồng" 1 lần khi milestone mới. Font tay *Patrick Hand* chỉ dùng cho Notebook, còn lại Montserrat.

## 6. Đề xuất thêm (chưa có trong spec, Chun duyệt)
1. **Liên kết vật ↔ số (spec 5.2 cấp 2):** biểu tượng nhỏ (ví dụ hình con vịt) vừa xuất hiện trên 1 thư mục desktop vừa có trên 1 tờ giấy ở pinboard. Tìm được cả hai thì mở ra 1 sketch. Đây có thể là bước đầu của chuỗi bí mật.
2. **Bấm chuột/bàn phím thật trên bàn** = đánh thức màn hình (wallpaper sáng lên, bong bóng "Start here" nảy 1 lần). Đây là lối mở phụ, không bắt buộc.
3. **Màn hình nhỏ/điện thoại:** desktop mở thành lớp 2D toàn màn hình thay vì zoom 3D, cho dễ đọc.
4. **"Next project"** và phím ← → trong trang dự án, để giám đốc nghệ thuật xem nhanh mà không phải quay ra thư mục.
5. **Nút "Download CV (PDF)"** trong Chrome hoặc card box, nếu Chun có CV.
6. **Đồng hồ taskbar theo mood** (☀ 5:40 PM / ☾ 11:40 PM) để desktop ăn khớp với công tắc ngày/đêm.

## 7. Điểm vênh với ghi chú cũ (`Note/interaction-plan.md`)
- Tablet: spec nói **chỉ là trình phát video**, còn plan cũ và `web/js/screens/scratch.js` đang làm cào giấy lộ tranh → cần bỏ hoặc đổi.
- Plan cũ có "ding khi gửi email thành công": chỉ giữ nếu có dịch vụ gửi thật.
- Plan cũ có screensaver crossfade tranh: có thể giữ cho idle trên web, nhưng ảnh trong Blender phải là ảnh desktop idle cố định.

## Chun cần quyết / gửi
1. Danh sách thể loại (thư mục) + tranh trong mỗi thư mục (tiêu đề, thể loại). Riêng phần Photoshop/Blender: những dự án nào, có lớp PSD / ảnh Blender nào.
2. Wallpaper đêm (chính) + ngày. Ưu tiên làm `screen_idle_night.png` trước.
3. Bản thiết kế Figma cho desktop + Notebook (Chun tự làm), dựa trên wireframe này.
4. Link mạng xã hội + email thật. Có muốn nút tải CV không?
5. Có duyệt các đề xuất thêm 1–6 không?
6. Tiến độ notebook: chỉ trong phiên, hay giữ khi reload (localStorage)?
