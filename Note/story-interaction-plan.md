# Kế hoạch kể chuyện & tương tác – Chun Studio (v2, đã chốt với Chun)

> Dựa trên `Note/Chun_Studio_Interactive_Portfolio_Specification.md` (gọi tắt: **spec**).
> Animation / âm thanh / chuẩn bị Blender cho từng vật: `Note/interaction-plan.md`.
> Màn hình desktop + Notebook: `Note/desktop-screen-plan.md`.

**Một câu:** khách bước vào studio lúc đêm mưa. Máy tính là cửa chính để xem tranh. Đồ vật quanh bàn kể về Chun và cách Chun làm việc. Cuốn sổ là bản đồ và nhật ký khám phá.

## Đã chốt (2026-10-24)
| Câu hỏi | Chun chọn |
|---|---|
| Card box | Hộp `FOLDER_root` cạnh màn hình (4 thẻ) |
| Pinboard | Giữ **4 cụm**; cụm 4 = **đời thường** |
| Sách | **4 cuốn = 4 dự án** của Chun (không có Sketchbook / Field Notes) |
| Wacom | **Giữ cào giấy** lộ tranh |
| Video | **iPad** cạnh màn hình phát video; tạm để vài ảnh, video gửi sau |
| Mood mở trang | Mood tổng = **đêm** |
| Chuỗi bí mật con vịt | **Duyệt** |
| Nội dung 4 thẻ, 4 cụm pinboard, tiểu sử | Chun viết sau |
| Notebook | Là cuốn sổ bên trái bàn. Bấm vào → **cùng menu như trên màn hình**, giao diện **giống sổ thật hơn**, chức năng y hệt |
| Kể chuyện | "Chương" chỉ là khung để hai bên thống nhất. **Không có hội thoại / lời kể**, chỉ vài câu gợi ý ngắn |

---

## Cập nhật theo góp ý (2026-10-24, lần 2) – đã làm trên web
- **Menu trên** còn **Service / Portfolio / Contact**: đã bỏ About me khỏi menu, bỏ nút Contact dưới cùng. Service → card box (hộp `FOLDER_root`).
- **Nút Music** ở góc phải dưới: bật/tắt cùng nhạc với radio trên bàn, bấm bên nào cũng đồng bộ.
- **Card box:** rê chuột lên hộp → tập giấy bên trong nhô lên (`CARD_PEEK` trong config.js). Tooltip: "Services & about me".
- **Bảng chào 2 bước** khi vào trang (`WELCOME` trong config.js):
  - Bước 1: hình laptop hướng dẫn, kèm 2 ý: rê chuột / kéo để xoay, và nút Notebook để điều hướng. Có mũi tên chỉ xuống nút Notebook.
  - Bước 2: "That's all you need to know. Have fun – and don't forget to check out my computer!"
- **Bảng chúc mừng** khi đã mở đủ 4 ứng dụng trên máy tính (`CONGRATS`), có nút "Try the Wacom" bay tới bảng vẽ.
- Dòng gợi ý cũ (`INTRO_HINT`) đã tắt, thay bằng bảng chào.

## 1. Khung câu chuyện (nội bộ – người xem không thấy chữ "chương")

| Chương | Mục đích | Vật | Cảm giác |
|---|---|---|---|
| 00 Arrival | Biết bắt đầu từ đâu | Màn hình "Start here", phòng tĩnh, mưa | "Có người vừa rời bàn" |
| 01 The Work | Xem tranh nhanh | Máy tính → Selected Works · 4 cuốn sách dự án | Gọn, chuyên nghiệp |
| 02 The Process | Cách Chun làm | Photoshop / Blender trên máy · video trên iPad · Wacom cào giấy | Tò mò |
| 03 The Artist | Chun là ai | Card box (thông tin nhanh) · Pinboard (hành trình + đời thường) | Gần gũi, đáng tin |
| 04 Next Project | Liên hệ | Chrome trên máy · nút Contact luôn có | Dễ, không ép |

**Chữ trên trang (chỉ vậy, tiếng Anh, Chun sửa):**
- Màn hình idle: "Start here – my selected works".
- Lần đầu vào: một dòng nhỏ, tự tắt sau 5 giây hoặc khi bấm: "Click the computer to see my work. Everything else is optional."
- Tooltip khi rê chuột: Notebook · About me (card box) · Career (pinboard) · Project books · Process videos (iPad) · Reveal artwork (Wacom) · Lamp · Day / Night · Drawer.
- Ghi chú viết tay trong Notebook (trang Notes) và một câu trên mặt sau tờ giấy bí mật.

---

## 2. Hành trình người xem

**A. Art director (≤ 2 phút, ≤ 4 click tới tranh)**
1. Vào trang → màn hình "Start here".
2. Bấm màn hình (hoặc menu **Portfolio**) → Selected Works.
3. Mở thư mục → gallery → tranh (có Prev/Next).
4. Menu **About me** → card box.
5. Nút **Contact** → Chrome.

**B. Người thích khám phá:** máy tính → Photoshop/Blender → sổ ("3 of 7 found") → pinboard → sách dự án → video iPad → ngăn kéo → chuỗi vịt → quay lại Contact bất cứ lúc nào.

---

## 3. Bản đồ tương tác

```
 Menu trên: Service → Chrome · Portfolio → Selected Works · About me → Card box · Contact → Chrome
 Luôn có:   ← Back / Esc · nút Notebook · Contact · Ngày/Đêm · FX

 PHÒNG
  ├─ Màn hình ─► DESKTOP ─┬─ Selected Works ─► thư mục ─► gallery ─► tranh
  │                       ├─ Photoshop · Blender (quá trình)
  │                       ├─ Chrome (email, mạng xã hội)
  │                       └─ tờ note / nút Chun ─► NOTEBOOK (kiểu màn hình)
  ├─ Cuốn sổ bên trái ─────────────────────────► NOTEBOOK (kiểu sổ thật, cùng menu)
  ├─ Card box (FOLDER_root) ─► 4 thẻ
  ├─ Pinboard ─► 4 cụm (cụm 4 = đời thường)
  ├─ 4 cuốn sách ─► nhấc ─► mở ─► 4 trang dự án
  ├─ iPad ─► trình phát video (tạm: ảnh)
  ├─ Wacom ─► cào giấy lộ tranh
  ├─ Ngăn kéo ─► món đồ (chìa khoá vịt)
  └─ Đèn · công tắc · cốc · radio · cây ─► phản hồi nhỏ
```

---

## 4. Từng vật

| Vật | Ưu tiên | Click → | Milestone (đã thấy → hoàn thành) | Code |
|---|---|---|---|---|
| Màn hình | Chính | Desktop | Selected Works: mở thư mục → xem 1 tranh | ✅ |
| Photoshop / Blender | Chính | Cửa sổ quá trình | Process: mở → bóc lớp / đổi bước | ✅ |
| Chrome | Chính | Email + mạng xã hội | Say hello: mở → copy / bấm link | ✅ |
| Notebook (sổ trái bàn + note trên màn hình) | Chính | Cùng 1 menu, 2 giao diện | – | ✅ (bản sổ thật: Phase 1) |
| Card box `FOLDER_root` | Cao | Hộp mở, 4 thẻ xếp quạt | Meet the artist: mở hộp → đọc 1 thẻ | Phase 4 |
| 4 sách dự án `book_01..04` | Cao | Nhấc → mở → 4 trang (tranh, mô tả + vai trò, 3 ảnh quá trình, credit) | Project books: nhấc → lật 1 trang | Nhấc ✅, lật trang Phase 4 |
| Pinboard 4 cụm | Vừa | Bay tới → bấm cụm → bảng chữ | Career: bay tới → mở 1 cụm | Bay tới ✅, cụm Phase 4 |
| iPad | Vừa | Danh sách video (tạm ảnh) → phát | Process videos: mở → xem 1 video | Phase 5 |
| Wacom | Thấp | Cào giấy lộ tranh (giữ nguyên) | – | ✅ |
| Ngăn kéo | Thấp | Trượt ra, ngăn 2 có chìa khoá vịt | Studio secret | Phase 6 |
| Chuột / bàn phím | Thấp | Màn hình "thức dậy" | – | Phase 8 |
| Đèn, công tắc, cốc, radio, cây | Thấp | Phản hồi tại chỗ | – | Phase 8 |

**Quy tắc:**
- Mỗi lúc chỉ mở 1 thứ. Back / Esc / bấm chỗ trống đều về phòng.
- Không có vật nhấp nháy mời gọi.
- Đang xem tranh hoặc video thì không hiện gợi ý.
- Cảm ứng: chạm 1 lần = hiện nhãn, chạm lần 2 = mở.

**Gợi ý theo tiến độ (mỗi lúc chỉ 1):** mới vào → màn hình "Start here". Đã xem tranh nhưng chưa xem about → card box sáng viền 1 lần. Đã xem cả hai → nút Contact nhích nhẹ 1 lần. Sau đó im lặng.

---

## 5. Chuỗi bí mật con vịt (đã duyệt)
1. **Ngăn kéo 2** có chiếc chìa khoá nhỏ dán hình con vịt. Bấm để nhặt → milestone "secret" = đã thấy.
2. Trang **Notes** trong sổ hiện thêm dòng viết tay: *"Spare key… where did I hide the duck?"*
3. **Con dấu vịt** xuất hiện ở 2 nơi:
   - một tờ trên pinboard (cụm 4 – đời thường);
   - thư mục ẩn "duck" trên desktop (chỉ hiện khi đã nhặt chìa khoá).
4. Bấm tờ có dấu trên pinboard → tờ lật lại → **bức vịt tự hoạ** (Chun vẽ) + 1 câu cà khịa → milestone "A studio secret" = hoàn thành. Thư mục "duck" trên desktop mở ra cùng bức đó.

Chun cần chuẩn bị:
- 1 hình chìa khoá nhỏ, có thể là model trong Blender hoặc hình phẳng;
- con dấu vịt;
- bức vịt tự hoạ;
- câu cà khịa.

---

## 6. Milestone (7)
| # | Milestone | Loại | Đã thấy | Hoàn thành |
|---|---|---|---|---|
| 1 | View a selected work | Chính | Mở Selected Works / thư mục | Xem 1 tranh lớn |
| 2 | Explore a process example | Chính | Mở Photoshop / Blender | Bóc lớp / đổi bước |
| 3 | Meet the artist | Chính | Mở card box | Đọc 1 thẻ |
| 4 | Say hello | Chính | Mở Chrome | Copy email / bấm link / mail |
| 5 | Read the career pinboard | Phụ | Bay tới pinboard | Mở 1 cụm |
| 6 | Open a project book | Phụ | Nhấc sách | Mở sách |
| 7 | A studio secret | Phụ, ẩn | Nhặt chìa khoá | Lật tờ có dấu vịt |

Video iPad không tính milestone, để sổ không quá dài. Nếu muốn tính thì thêm sau.

---

## 7. Lộ trình
| Phase | Việc | Trạng thái |
|---|---|---|
| 0 | Kiểm kê | ✅ |
| 1 | Menu Portfolio → Selected Works · About me → card box · mở ở mood đêm · dòng gợi ý đầu (`INTRO_HINT` trong config.js) · nút Notebook cố định · Notebook kiểu sổ thật (bìa da, ruy băng, dây chun, cờ dán) · Contents trỏ đúng (sách dự án, iPad) | ✅ Card box và iPad hiện là bản tạm: camera bay tới + khung "coming soon" |
| 2 | Máy tính + dữ liệu | ✅ khung – chờ tranh/link thật, ảnh idle |
| 3 | Notebook + milestone | ✅ khung |
| 4 | Card box (4 thẻ) → pinboard 4 cụm → sách dự án lật trang | Chờ nội dung Chun |
| 5 | iPad phát video (tạm ảnh) | Chờ video |
| 6 | Chuỗi vịt | Chờ hình Chun vẽ |
| 7 | Con vịt (model + 3 idle) | Khi có model |
| 8 | Âm thanh, cốc, radio, cây, chuột/bàn phím, gợi ý theo tiến độ | Cuối |
| 9 | Kiểm tra toàn bộ (cả điện thoại) | Cuối |
