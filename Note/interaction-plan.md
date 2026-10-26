# Kế hoạch tương tác + animation – Chun Studio 3D Desk

> Bản đề xuất để Chun duyệt. **Chưa sửa gì** trong file .blend hay code web.
> Đánh dấu ✅ / ✏️ (muốn sửa) / ❌ (bỏ) bên cạnh từng mục rồi gửi lại là được.

---

## 0. Nguyên tắc chung (áp dụng cho mọi vật)

| Việc | Cách làm |
|---|---|
| **Hover** | Vật sáng viền nhẹ (rim glow ấm), con trỏ thành bàn tay, nhãn chữ nhỏ (Montserrat) bám theo chuột: "Portfolio", "Lamp"… Fade 0.25 s. |
| **Click** | Mỗi lúc chỉ "mở" 1 vật. Mở vật mới thì vật cũ tự cất về. |
| **Quay lại** | Nút **← Back**, phím **Esc**, hoặc click ra chỗ trống → camera bay về góc nhà. |
| **Camera bay** | Mặc định **1.2 s, easing `power3.inOut`** (chậm – nhanh – chậm, cảm giác như người nghiêng đầu nhìn). Lúc đang bay thì khoá xoay chuột. |
| **Nền khi xem vật** | Ban ngày: nền tối đi + mờ nhẹ (giống ref *Dossier* trong `refs/UI`). Ban đêm: nền giữ tối, vật được 1 đèn riêng chiếu. |
| **Âm thanh** | Chỉ phát **sau lần click đầu tiên** (trình duyệt chặn tự phát). Có nút 🔈 bật/tắt góc dưới phải, cạnh nút FX. Âm lượng nhỏ, mỗi lần phát lệch cao độ ±5 % cho đỡ máy móc. |
| **Giảm chuyển động** | Nếu máy người xem bật "reduce motion": thời gian còn ½, bỏ rung/lắc. |
| **Điện thoại** | Chạm 1 lần = hover (hiện nhãn), chạm lần 2 = click. Wacom: kéo ngón tay để xoá. |

**Camera "đạo diễn" trong Blender (đề xuất mới):** Chun tự đặt camera cho từng góc xem trong Blender — `CAM_books`, `CAM_monitor`, `CAM_tablet`, `CAM_pinboard`, `CAM_drawers` — giống bố cục khung hình trong Figma. Web sẽ bay tới đúng các camera đó (file export đã xuất camera sẵn). Như vậy Chun chỉnh bố cục mà không cần đụng code.

---

## 1. Sáu cuốn sách – Portfolio (lật trang)

**Hành vi**
1. **Hover** 1 cuốn: sách nhô ra khỏi hàng ~2 cm, nghiêng 3°, nhãn = tên dự án.
2. **Click lần 1**: sách bay lên giữa màn hình, bìa quay về phía người xem (0.8 s, `power3.out`). Nền tối lại. Bên trái hiện tên dự án + vai trò (giống bố cục ref *Dossier*).
3. **Click lần 2 / nút Open**: bìa mở ra quanh gáy (0.7 s, `power2.inOut`), sách to dần chiếm ~70 % màn hình.
4. **Lật trang**: click mép phải/trái, phím ← →, hoặc kéo góc trang. Mỗi trang lật 0.6 s, giấy cong như giấy thật. 4 trang/dự án: ① tranh chính, ② mô tả + vai trò, ③ 3 ảnh quá trình, ④ link/credit.
5. **Đóng**: Back → gấp bìa (0.5 s) → bay về chỗ cũ (0.7 s).
- Có mũi tên "sách tiếp theo" để xem dự án kế mà không cần quay về.

**Camera**: bay tới `CAM_books` (nhìn chéo kệ sách) khi bấm menu *Portfolio*; khi đọc sách thì camera đứng yên, sách bay tới camera.

**Âm thanh**: rút sách (giấy cọ nhẹ), mở bìa (bìa cứng "bộp"), lật trang (sột soạt – 2–3 bản khác nhau).

**Cần chuẩn bị trong Blender**
- `book_01` … `book_06` (đã có). **Gốc (origin) đặt ở cạnh dưới gáy sách** → để xoay mở bìa đúng trục.
- Mỗi sách tách 3 phần: `book_0X_cover_front`, `book_0X_cover_back`, `book_0X_pages` (khối giấy). Bìa trước có origin nằm trên trục gáy.
- 1 model **sách mở dùng chung** `BOOK_open` với ~4 tờ giấy, mỗi tờ có xương (armature) 4–6 đốt dọc chiều ngang để uốn cong → web chỉ thay ảnh trang.
- UV mặt bìa + mặt trang trải phẳng 0..1 để đặt tranh của Chun.
- Lưu ý ánh sáng nướng: khi nhấc sách lên, **bóng của sách trên kệ vẫn còn** (vì đã nướng vào). Cách xử lý: thêm 1 mảng bóng mờ riêng `book_0X_shadow` dưới mỗi cuốn, nướng kệ **không có** sách → bóng mờ đó tắt khi sách được nhấc.

**Thư viện / cảm hứng**
- GSAP (đã dùng) cho bay/xoay — https://gsap.com
- Hướng dẫn sách 3D lật trang bằng xương (Wawa Sensei, R3F – dùng ý tưởng, viết lại cho Three.js thuần): https://wawasensei.dev
- Phương án dự phòng 2D nếu 3D quá nặng: StPageFlip — https://github.com/Nodlik/StPageFlip
- Bố cục: ref `refs/UI/0d1597…png` (Dossier), `23e746…jpg` (sổ nhân vật).

---

## 2. Màn hình desktop (Dell)

**Hành vi**
- **Hover**: màn hình sáng hơn 10 %, con trỏ nhỏ xuất hiện trên màn hình theo chuột.
- **Click** (hoặc menu *Service* / *Contact*): camera bay tới thẳng màn hình (1.2 s). Màn hình hiện "desktop" của Chun.
- 3 cửa sổ: **Photoshop** (3 tab × 3 layer – bật/tắt layer để thấy quá trình vẽ), **Blender** (2 layer render), **Chrome** (mạng xã hội, ô email, Services).
- Dock 4 icon (Ps, Bl, Cr, Sv): hover icon phóng to kiểu macOS (0.15 s), click → cửa sổ mở ra từ icon (scale 0.6→1, 0.35 s, `back.out(1.4)`).
- Ô email là ô nhập thật (cần dịch vụ gửi mail: Formspree hoặc Resend).
- Khi không xem: màn hình chạy **screensaver** = trình chiếu chậm tranh của Chun (crossfade mỗi 6 s).

**Camera**: `CAM_monitor` – nhìn thẳng, màn hình chiếm ~85 % khung.

**Âm thanh**: click chuột nhẹ khi bấm icon; "ding" nhỏ khi gửi email thành công.

**Cần chuẩn bị trong Blender**
- `monitor_screen` (đã có, UV 0..1) – giữ **phẳng và tách riêng**, không nướng sáng (đã loại khỏi bake ✅).
- Thêm `CAM_monitor`.

**Thư viện / cảm hứng**
- Hiện tại vẽ desktop bằng canvas (`web/js/screens/desktop.js`) — giữ. Nếu cần chữ sắc nét hơn: `CSS3DRenderer` của Three.js (đặt HTML thật lên màn hình).
- Cảm hứng: Henry Heffernan – máy tính có hệ điều hành bên trong: https://henryheffernan.com

---

## 3. Bảng Wacom – xoá giấy hiện tranh

**Hành vi**
- **Hover**: bút Wacom nhấc lên khỏi bàn 1 cm (0.3 s), nhãn "Reveal artwork".
- **Click**: camera bay xuống nhìn từ trên (1.2 s). Mặt bảng phủ 1 lớp **giấy kraft** (texture giấy).
- **Rê/kéo chuột**: đầu bút đi theo chuột, cọ tròn mềm xoá giấy → lộ tranh. Bút nghiêng nhẹ theo hướng kéo.
- Xoá được **~60 %** → phần còn lại tự tan dần (0.8 s) + vài mẩu giấy vụn bay lên rồi mờ đi.
- Nút **"Cover again"** phủ lại giấy (0.5 s) và đổi sang tranh khác (xoay vòng 3–5 tranh).

**Camera**: `CAM_tablet` – từ trên xuống, nghiêng ~20° để còn thấy khối bảng.

**Âm thanh**: tiếng bút sột soạt **lặp khi đang kéo** (to/nhỏ theo tốc độ chuột); "tada" nhẹ khi lộ hết.

**Cần chuẩn bị trong Blender**
- `tablet_active_area` (đã có, UV 0..1) ✅.
- Bút: gom thành `TABLET_pen` (thân + `pen_nib` + `pen_buttons`), **origin ở đầu ngòi** để bút xoay quanh ngòi.
- Bút không nên nướng chung bóng với bảng (vì bút di chuyển) → nướng bảng **không có bút**, thêm bóng mờ riêng `TABLET_pen_shadow`.
- Thêm `CAM_tablet`.

**Thư viện / cảm hứng**
- Kỹ thuật "vẽ mặt nạ lên texture" (render target / canvas) – code hiện có ở `web/js/screens/scratch.js`.
- Codrops (rất nhiều demo hiệu ứng reveal/brush): https://tympanus.net/codrops
- Giấy vụn: hạt (particles) đơn giản bằng Three.js `Points`.

---

## 4. Pinboard – 4 cụm giấy (About me)

**Hành vi**
- **Hover 1 cụm**: cụm đó nhô ra 1 cm + đung đưa nhẹ như có gió (xoay ±2°, 0.6 s, `sine.inOut`), 3 cụm còn lại tối đi 30 %.
- **Click bảng** (hoặc menu *About me*): camera bay tới cả bảng.
- **Click 1 cụm**: camera dí sát cụm đó (0.9 s); bảng thông tin HTML trượt vào từ bên cạnh.
- Gợi ý nội dung 4 cụm (Chun chọn): ① **About** (ảnh + giới thiệu) ② **Skills & tools** ③ **Clients / experience** ④ **Sketches / đời thường**.
- Đinh ghim: khi mở cụm, đinh "nảy" nhẹ 1 lần.

**Camera**: `CAM_pinboard` (cả bảng) → zoom thêm vào tâm từng cụm.

**Âm thanh**: giấy sột soạt khi hover (rất nhỏ), "tách" đinh ghim khi click.

**Cần chuẩn bị trong Blender**
- `pinboard_board`, `PINBOARD_c1..c4` (đã có) ✅. **Origin mỗi cụm đặt ở đinh ghim chính** → đung đưa quanh đinh trông thật hơn.
- Thêm `CAM_pinboard`.

**Thư viện / cảm hứng**: GSAP; bố cục panel theo ref *Dossier*.

---

## 5. Bốn ngăn kéo

**Hành vi**
- **Hover**: ngăn hé ra 1.5 cm (0.25 s) như mời mở.
- **Click**: ngăn trượt ra (0.6 s, `power2.out`, hơi "nảy" ở cuối `back.out(1.2)`), click lần nữa đóng lại (0.45 s, `power2.in`).
- Bên trong mỗi ngăn có **1 món nhỏ** (easter egg): ví dụ CV (tải PDF), sticker, sổ ký hoạ cũ, thư cảm ơn khách hàng. Click món đó → nhấc lên giống sách.
- Ngăn 4 = cửa tủ bên (`desk_drawer_side`) hiện đang code là **cửa xoay** – Chun chọn: giữ cửa xoay hay đổi thành ngăn kéo?

**Camera**: không bay (người xem vẫn thấy cả bàn) – hoặc lùi nhẹ xuống `CAM_drawers` nếu ngăn bị khuất.

**Âm thanh**: gỗ trượt "rèèt" khi mở, "cộp" khi đóng (2 bản mỗi loại).

**Cần chuẩn bị trong Blender**
- `desk_drawer_1..3`, `desk_drawer_side` (đã có). **Origin ở giữa mặt trước ngăn**, trục kéo ra = trục Y của ngăn.
- Mỗi ngăn cần có **lòng ngăn** (đáy + 4 vách) và món đồ bên trong, gắn làm con (parent) của ngăn.
- Cửa tủ (nếu giữ): origin ở **bản lề**.
- Nướng sáng khi ngăn **đóng**. Lòng ngăn sẽ hơi tối khi mở ra – đúng với thực tế, chấp nhận được.

---

## 6. Bật/tắt đèn bàn

**Hành vi**
- **Hover**: bóng đèn sáng lên chút (dù đang tắt), nhãn "Lamp".
- **Click bật**: đèn chớp 2 lần nhanh (0.08 s) rồi sáng ấm dần (0.4 s) – như bóng tóc thật. **Click tắt**: tắt nhanh 0.15 s, còn ánh dư cam mờ 0.5 s.
- Đầu đèn gật nhẹ 2° khi bấm (cảm giác có người chạm vào).
- Ban đêm đèn là nguồn sáng chính → tắt đèn thì phòng tối hẳn, chỉ còn màn hình + cửa sổ.

**Camera**: không bay.

**Âm thanh**: "tách" công tắc đèn; tiếng rè rất nhỏ lúc bật.

**Cần chuẩn bị trong Blender**
- `lamp_bulb` (đã có) ✅. Gom `LAMP_root` > `lamp_head` (đầu chao đèn, **origin ở khớp cổ**).
- **Quan trọng – ánh sáng nướng**: để tắt đèn thật, phải nướng **phần ánh sáng của riêng đèn bàn** thành 1 lớp ảnh riêng (ví dụ `lm_*_lamp`), web cộng/trừ lớp này. Việc này để phiên Blender đang nướng xử lý (hiện code web ghi TODO ở chỗ này).

---

## 7. Công tắc tường – Ngày / Đêm

**Hành vi**
- **Hover**: công tắc sáng viền, nhãn "Day / Night" + icon ☀/☾.
- **Click**: nút bập bênh lật (0.12 s) → cả phòng chuyển **mood 2 (nắng xiên) ↔ mood 6 (đêm mưa)** trong **1.6 s, `power2.inOut`** (đã có trong code).
- Theo thứ tự: tia nắng/bụi tắt dần → trời ngoài cửa sổ chuyển tranh đêm → mưa bắt đầu chảy trên kính → đèn bàn + màn hình thành nguồn sáng chính.
- Bấm liên tục không bị giật (đã xử lý).

**Camera**: không bay.

**Âm thanh**: "clack" công tắc. Nền: ban ngày chim + tiếng phòng rất nhỏ; ban đêm **mưa lặp** – hai nền crossfade theo mood.

**Cần chuẩn bị trong Blender**
- `SWITCH_root / switch_plate / switch_rocker` (đã có) ✅ – origin bập bênh nằm trên trục xoay X.
- 2 bộ ánh sáng nướng ngày/đêm (đã có trong `07_bake.py`) ✅.

---

## 8. Chuyển động nền (luôn chạy, nhẹ nhàng)

| Hiệu ứng | Khi nào | Ghi chú |
|---|---|---|
| Bụi bay trong vệt nắng | Ngày | Đã có `web/js/dust.js` (đang tắt) |
| Hơi nước bốc từ cốc cà phê | Luôn | Shader khói – bài "Coffee smoke" trong khoá Three.js Journey (Bruno Simon) |
| Lá cây đung đưa | Luôn | Rất nhẹ, xoay vài độ |
| Mưa chảy trên kính | Đêm | Shader giọt mưa – tìm "rain on glass" trên Shadertoy |
| Screensaver màn hình | Khi không xem | Crossfade tranh |
| Camera "thở" | Màn hình chính | Lắc cực nhẹ ±0.3° theo chuột, tạo cảm giác sống |

---

## 9. Thư viện đề xuất

Giữ nền tảng đang có (**Three.js + GSAP**, không cần cài đặt). Không đổi sang React Three Fiber vì phải viết lại từ đầu; chỉ tham khảo ý tưởng từ R3F/drei.

| Thư viện | Dùng cho | Link |
|---|---|---|
| **GSAP** (đã có) | Mọi chuyển động, timeline | https://gsap.com |
| **camera-controls** | Camera bay mượt hơn, "vừa khung" tự động | https://github.com/yomotsu/camera-controls |
| **Howler.js** | Âm thanh, lặp, crossfade | https://howlerjs.com |
| **postprocessing** (pmndrs) | Viền sáng khi hover, bloom | https://github.com/pmndrs/postprocessing |
| **lil-gui** | Thanh trượt chỉnh số trực tiếp trên web (Chun tự chỉnh thời lượng/màu) | https://lil-gui.georgealways.com |
| **Theatre.js** (tuỳ chọn) | Chỉnh keyframe camera bằng giao diện timeline, giống After Effects | https://www.theatrejs.com |

**Nguồn âm thanh miễn phí**: https://freesound.org · https://pixabay.com/sound-effects

**Cảm hứng tổng thể**
- Felix Rieseberg – https://felixrieseberg.com/made-by-mechanical-means
- Bruno Simon – https://bruno-simon.com
- Henry Heffernan – https://henryheffernan.com
- Three.js Journey (bài bake + phòng 3D) – https://threejs-journey.com
- Codrops – https://tympanus.net/codrops

---

## 10. Checklist Blender (tổng hợp cho phiên chỉnh scene)

| Object | Việc cần làm | Trạng thái |
|---|---|---|
| `book_01..06` | Origin ở cạnh dưới gáy; tách bìa trước / bìa sau / khối giấy | cần làm |
| `BOOK_open` | Model sách mở dùng chung, tờ giấy có xương uốn | cần làm |
| `book_0X_shadow` | Bóng mờ riêng; nướng kệ không có sách | cần làm |
| `monitor_screen` | UV 0..1, không nướng | ✅ |
| `tablet_active_area` | UV 0..1, không nướng | ✅ |
| `TABLET_pen` | Gom bút, origin ở ngòi; bóng riêng | cần làm |
| `PINBOARD_c1..c4` | Origin ở đinh ghim chính | kiểm tra |
| `desk_drawer_1..3`, `desk_drawer_side` | Origin mặt trước (cửa: bản lề); thêm lòng ngăn + món đồ con | cần làm |
| `lamp_bulb`, `lamp_head` | Tách đầu đèn, origin ở khớp cổ | một phần |
| Lớp sáng đèn bàn riêng | Nướng `lm_*_lamp` để bật/tắt thật | cần làm |
| `SWITCH_*` | Đã có | ✅ |
| `CAM_books / monitor / tablet / pinboard / drawers` | Chun tự đặt khung hình | cần làm |

**Việc bên web cần cập nhật sau** (ghi lại, chưa làm): `web/js/config.js` mới liệt kê 4 sách (`book_01..04`) → cần đủ 6; thêm âm thanh; dùng camera `CAM_*` từ Blender thay vì tự tính.

---

## Chun cần quyết

1. Sách: lật trang **3D thật** (đẹp, nặng hơn) hay **2D trong khung** (nhẹ, nhanh làm)?
2. Ngăn thứ 4: **cửa tủ xoay** hay **ngăn kéo**? Bỏ easter egg vào ngăn không?
3. Nội dung 4 cụm pinboard.
4. Âm thanh: bật mặc định hay tắt mặc định?
5. Có muốn tự đặt camera `CAM_*` trong Blender không?
