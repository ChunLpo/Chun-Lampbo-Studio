# Kế hoạch âm thanh – Chun Studio 3D Desk

> Âm thật lấy từ thư viện miễn phí (không tự tổng hợp). Đi kèm `Note/interaction-plan.md`.
> Danh sách tên file + âm lượng nằm ở `web/sounds/sounds.json`. Chưa nối vào code web.

---

## 1. Thư viện miễn phí nên dùng

| Thư viện | Giấy phép | Cần ghi tên? | Có phải đăng nhập? | Dùng cho |
|---|---|---|---|---|
| **Kenney.nl** – https://kenney.nl/assets/category:Audio | CC0 | Không | Không | Click, công tắc, UI, va chạm nhỏ (gói *Interface Sounds*, *UI Audio*, *Impact Sounds*, *RPG Audio* – có tiếng sách/giấy/cửa) |
| **Freesound** – https://freesound.org | Tuỳ file. **Chỉ lấy CC0** (lọc "Creative Commons 0") | CC0: không | Có (tài khoản miễn phí) | Âm đời thường thu thật: ngăn kéo gỗ, lật trang, bút trên giấy, mưa, chim |
| **Pixabay Sound Effects** – https://pixabay.com/sound-effects | Pixabay License | Không | Không bắt buộc | Mưa, không khí phòng, lật sách |
| **Mixkit** – https://mixkit.co/free-sound-effects | Mixkit License | Không | Không | Click, whoosh, chuông báo |
| **Sonniss GDC Bundle** – https://sonniss.com/gameaudiogdc | Royalty-free (dùng thương mại) | Không | Không | Kho chuyên nghiệp rất lớn (vài chục GB) – dùng nếu cần chất lượng cao |

**Tránh**: file có chữ **NC** (không thương mại) – portfolio dùng để nhận việc nên coi như thương mại. File **CC-BY** dùng được nhưng phải ghi tên tác giả trong trang Credits.

---

## 2. Gói âm đã chọn (miễn phí, CC0, không cần đăng nhập)

| Gói | Link | Dung lượng | Dùng cho |
|---|---|---|---|
| Kenney – **RPG Audio** (50 file foley) | https://kenney.nl/assets/rpg-audio | nhỏ | Mở/gấp sách, lật trang, cửa kẽo kẹt (theo mình nhớ có `bookOpen`, `bookFlip`, `creak` – cần nghe lại) |
| Kenney – **Interface Sounds** (100 file) | https://kenney.nl/assets/interface-sounds | nhỏ | Click chuột, pop cửa sổ, hover |
| Kenney – **UI Audio** (51 file, có 38 tiếng công tắc) | https://kenney.nl/assets/ui-audio | nhỏ | Công tắc tường, công tắc đèn bàn |
| Kenney – **Impact Sounds** | https://kenney.nl/assets/impact-sounds | nhỏ | "Cộp" gỗ khi đóng ngăn kéo, gõ đinh ghim |
| Kenney – **Music Jingles** | https://kenney.nl/assets/music-jingles | nhỏ | Chime khi lộ tranh / gửi email |
| OGA – **10 Book Page Flips** (StarNinjas) | https://opengameart.org/content/10-book-page-flips | 136 KB | Lật trang (10 bản → chọn 3) |
| OGA – **Book Flip Sounds** (Voltiment555, 13 file) | https://opengameart.org/content/book-flip-sounds | ? | Lật trang – phương án 2 |
| OGA – **Pencil Sounds** (AntumDeluge) | https://opengameart.org/node/132692 | 280 KB | Bút trên Wacom (viết + tẩy) |
| OGA – **Various Sound Effects** (laleksic, 27 file: ngăn kéo, cửa gỗ) | https://opengameart.org/content/various-sound-effects | 2.5 MB | Ngăn kéo mở/đóng |
| OGA – **Various Paper Sound Effects** (Luckius) | https://opengameart.org/node/127323 | ~1 MB | Giấy sột soạt pinboard, phủ giấy Wacom |
| OGA – **Rain on Window Loop** (alxl) | https://opengameart.org/content/rain-on-window-loop | ? | Mưa đêm trên kính (~11 s lặp) |
| OGA – **Rain (loopable)** (Ylmir, 25–45 s) | https://opengameart.org/content/rain-loopable | ? | Mưa đêm – bản dài hơn |
| OGA – **Ambient Bird Sounds** (isaiah658) | https://opengameart.org/content/ambient-bird-sounds | ? | Chim ban ngày |
| OGA – **Birds and Wind – Ambient** (Spring Spring) | https://opengameart.org/content/birds-and-wind-ambient-birds-wind-and-synth | 1.9 MB | Nền ngày – phương án 2 |

Vài tác giả CC0 "mong được ghi tên" (không bắt buộc) → vẫn ghi vào `CREDITS.md` cho lịch sự.
Nếu thiếu âm nào ưng ý: tìm thêm trên Freesound (lọc CC0) hoặc Pixabay.

## 3. Danh sách âm cần có

Mỗi dòng: tên file sẽ lưu → nghe như thế nào → từ khoá tìm → thư viện nên thử trước.

| Tên file | Tương tác | Âm mong muốn | Từ khoá tìm | Thử trước ở |
|---|---|---|---|---|
| `ui_hover` | Rê chuột vào vật | Tick rất nhỏ, mềm (có thể bỏ) | `soft click`, `ui tick` | Kenney Interface |
| `cam_whoosh` | Camera bay tới vật | Gió lướt nhẹ, ngắn ~0.8 s | `soft whoosh`, `air swish` | Mixkit |
| `book_pull` | Rút sách khỏi kệ | Bìa cọ vào sách bên cạnh | `book slide`, `book pull shelf` | Freesound |
| `book_open` | Mở bìa | Bìa cứng mở "bộp" nhẹ | `hardcover book open` | Freesound, Pixabay |
| `book_close` | Gấp sách | Gấp bìa cứng | `book close` | Kenney RPG, Freesound |
| `page_flip_1..3` | Lật trang | 3 bản khác nhau, giấy dày | `page turn`, `page flip` | Kenney RPG, Freesound |
| `mouse_click` | Bấm icon trên desktop | Click chuột thật | `mouse click` | Freesound, Kenney |
| `window_open` | Mở cửa sổ app | Pop nhẹ | `ui pop`, `soft pop` | Mixkit, Kenney |
| `email_sent` | Gửi email xong | Chuông 2 nốt dễ chịu | `notification chime`, `success` | Mixkit |
| `pen_scratch_loop` | Kéo bút trên Wacom | Bút chì/bút trên giấy, lặp được | `pencil on paper`, `pen scribble` | Freesound |
| `paper_cover` | "Cover again" | Tờ giấy phủ xuống | `paper swish`, `paper sheet` | Freesound, Pixabay |
| `reveal_done` | Lộ hết tranh | Chime ấm, ngắn | `magic chime soft`, `reveal` | Mixkit |
| `pin_rustle` | Hover cụm giấy pinboard | Giấy sột soạt rất nhỏ | `paper rustle` | Freesound |
| `pin_tap` | Click cụm giấy | Đinh ghim/nhấn bảng gỗ bần | `push pin`, `thumbtack` | Freesound |
| `drawer_open_1..2` | Mở ngăn kéo | Gỗ trượt + chạm cuối | `wooden drawer open` | Freesound, Pixabay |
| `drawer_close_1..2` | Đóng ngăn kéo | Gỗ trượt + "cộp" | `wooden drawer close` | Freesound, Pixabay |
| `cabinet_creak` | Cửa tủ bên (nếu giữ) | Bản lề kẽo kẹt nhẹ | `cabinet door creak small` | Freesound, Kenney RPG |
| `lamp_on` / `lamp_off` | Bật/tắt đèn bàn | Công tắc đèn bàn kim loại | `desk lamp switch`, `lamp click` | Freesound |
| `lamp_buzz_loop` | Đèn đang sáng (tuỳ chọn) | Rè cực nhỏ | `light bulb hum` | Freesound |
| `switch_clack` | Công tắc tường ngày/đêm | Công tắc nhựa "clack" | `light switch` | Freesound, Kenney |
| `amb_day_loop` | Nền ban ngày | Chim xa + tiếng phòng yên tĩnh, ≥30 s, lặp được | `room tone birds window`, `morning birds distant` | Pixabay, Freesound |
| `amb_night_rain_loop` | Nền ban đêm | Mưa đều ngoài cửa kính, ≥30 s, lặp được | `rain on window`, `rain loop` | Pixabay, Freesound |

Tổng: 26 file. Ưu tiên làm trước 8 âm "chính": `book_open`, `page_flip`, `drawer_open/close`, `lamp_on/off`, `switch_clack`, `amb_night_rain_loop`.

---

## 4. Quy cách file trước khi đưa lên web

Dùng **Audacity** (miễn phí – https://www.audacityteam.org):
1. Cắt bỏ khoảng lặng đầu/cuối; fade-in/out 5 ms để không "tách".
2. Chuyển **mono**, 44.1 kHz.
3. Normalize đỉnh **−3 dB**; nền (ambience) để nhỏ hơn hẳn.
4. Vòng lặp (`_loop`): cắt sao cho đầu-cuối nối liền, nghe thử lặp 3 lần.
5. Xuất **.mp3 128 kbps** (ambience 96 kbps). Mục tiêu tổng dung lượng < 2 MB.
6. Lưu vào `web/sounds/` đúng tên trong bảng.
7. Ghi nguồn vào `web/sounds/CREDITS.md`: tên file, link gốc, tác giả, giấy phép.

---

## 5. Cách âm thanh chạy trên web (để code sau)

- Thư viện: **Howler.js** – https://howlerjs.com (phát, lặp, crossfade, chạy được trên điện thoại).
- Âm chỉ bắt đầu **sau lần click đầu tiên** (trình duyệt chặn tự phát).
- Nút 🔈 bật/tắt góc dưới phải, nhớ lựa chọn cho lần sau.
- Mỗi lần phát lệch cao độ ±5 % và chọn ngẫu nhiên bản 1/2/3 → không bị lặp máy móc.
- Khi mở sách/màn hình: nền tự nhỏ đi 50 % ("ducking") để nghe rõ tiếng tương tác.
- Ngày ↔ đêm: tiếng chim và tiếng mưa **crossfade 1.6 s**, khớp với chuyển ánh sáng.
- Bút Wacom: tiếng sột soạt to/nhỏ theo tốc độ kéo chuột, dừng kéo là im.
- Chuyển sang tab khác → tạm dừng hết âm.

Thời điểm phát (khớp `interaction-plan.md`):

| Sự kiện | Âm | Khi nào |
|---|---|---|
| Click sách lần 1 | `book_pull` + `cam_whoosh` | Ngay lúc sách bắt đầu bay |
| Mở bìa | `book_open` | Khi bìa đi được ~30 % |
| Lật trang | `page_flip` (ngẫu nhiên) | Đầu chuyển động lật |
| Bấm icon desktop | `mouse_click` → `window_open` | Click, rồi lúc cửa sổ bắt đầu phóng |
| Kéo trên Wacom | `pen_scratch_loop` | Suốt lúc kéo |
| Lộ ≥ 60 % tranh | `reveal_done` | Lúc phần còn lại tan |
| Ngăn kéo | `drawer_open` / `drawer_close` | Đầu chuyển động trượt |
| Đèn bàn | `lamp_on` / `lamp_off` | Đúng lúc click (trước nhấp nháy) |
| Công tắc tường | `switch_clack` | Đúng lúc nút lật; ambience crossfade theo sau |

---

## 6. Các bước tiếp theo

**Trạng thái (25/10):** bước 1–3 đã xong. 14 gói đã tải về `refs/SFX/`; 26 file .mp3 (0.69 MB) nằm trong `web/sounds/`, do `scripts/09_build_web_sounds.py` tạo ra; nguồn ghi trong `web/sounds/CREDITS.md`.
Khác so với bảng mục 3: công tắc tường tách thành `switch_on` / `switch_off`; cửa tủ thành `cabinet_open` / `cabinet_close`; thêm `book_place`; mỗi ngăn kéo chỉ có 1 bản mở và 1 bản đóng (độ lệch cao độ tự tạo khác biệt); **bỏ** `cam_whoosh` và `lamp_buzz_loop` vì không gói nào có âm hợp.

1. **Tải các gói ở mục 2** vào `refs/SFX/<tên gói>/` (bản gốc, giữ nguyên) – Claude tải được khi Chun đồng ý; tổng chỉ vài MB.
2. Claude ghép tên: chọn file trong gói → đổi tên theo bảng mục 3 → chép vào `web/sounds/`. Chun mở thư mục nghe thử, đổi bản nào không ưng.
3. Chuẩn hoá theo mục 4, ghi `CREDITS.md`.
4. ✅ Đã nối vào web (`web/js/sound.js` + Howler 2.2.4). Nút loa góc phải dưới (cạnh nút Music), nhớ lựa chọn.
   Chưa nối: `reveal_done` (Wacom chưa đo được "đã lộ 60 %"), lật trang trong sách (chưa có model sách mở) – sổ tay thì đã có tiếng lật khi đổi tab.
   Chỉnh âm lượng từng âm: sửa `volume` trong `web/sounds/sounds.json`; tắt tiếng tick khi rê chuột: `"hoverTick": false`.

## Chun cần quyết

1. Có muốn tiếng tick khi **hover** không, hay chỉ có âm khi click?
2. Âm **bật sẵn** khi vào trang (sau click đầu) hay **tắt sẵn**, người xem tự bật?
3. Nền ban ngày: chim + phòng yên tĩnh, hay thêm nhạc lo-fi nhẹ?
