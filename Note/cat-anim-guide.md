# Làm animation cho mèo (LazyCat) – hướng dẫn cho Chun

File làm việc: `<CLOUD>\blend\cat_anim.blend` (mở bằng Blender 5.x).
`<CLOUD>` = thư mục OneDrive `3Dwebsite_cloud`.

## Trong file có gì

- **CatRig**: bộ xương 54 xương, đã chia nhóm có màu (bảng Bone Collections, tab Armature – biểu tượng người que):
  1 Thân · 2 Cổ + đầu · 3 Mặt (hàm, mắt, mí, tai) · 4 Tay trái · 5 Tay phải · 6 Chân trái · 7 Chân phải · 8 Đuôi.
  Nhóm "9 Đầu mút" bị ẩn – không cần đụng.
- **Mèo**: CatBody (thân) + CatEye_L / CatEye_R (mắt). Màu chỉ để xem; trên web mắt vẽ bằng shader.
- **11 animation có sẵn** (đừng xoá – web đang dùng): Idle, Reach, Lie, CurlDown, Sleep, Stretch, Groom, Swat, Beg, Eat, Loaf.
- **6 animation "win" chờ Chun làm** – đã tạo sẵn tên + độ dài, khung đầu = dáng đứng 2 chân lấy từ Reach (khung 23):

  | Tên (giữ nguyên) | Độ dài gợi ý | Lặp | Nội dung (theo clip meme) |
  |---|---|---|---|
  | Win_StandUp | 0–24 (1 s) | không | từ đứng 4 chân → đứng thẳng 2 chân, tay đưa ra trước ngực (có sẵn bản nháp từ Reach) |
  | Win_Clap | 0–58 (2.4 s) | CÓ | há miệng cười, vỗ tay ~6 cái (mỗi cái ~10 khung), có 1–2 lần dang rộng tay |
  | Win_Shush | 0–54 (2.2 s) | không | ngậm miệng → 1 tay che miệng → cúi đầu 2 tay che mặt → ngẩng lên, tay vẫn che miệng |
  | Win_PawOffer | 0–30 (1.2 s) | không | thả tay → đưa 1 tay thẳng ra trước (mời bắt tay) |
  | Win_PawHold | 0–48 (2 s) | CÓ | giữ tay đưa ra, thở nhẹ, đuôi vẫy (chờ người xem bấm) |
  | Win_Handshake | 0–24 (1 s) | không | tay lắc lên xuống 2–3 lần (đang bắt tay) |

- **REF_meme_video**: tấm phát video meme để so (bật chế độ Material Preview – phím Z → 2, rồi Space để chạy).
  Video gốc 30 fps, scene 24 fps → video chạy chậm hơn ~20 %, chỉ dùng để xem dáng.
- **CAM_meme**: camera góc giống clip (từ trên nhìn xuống, mèo ngẩng mặt). Numpad 0 để nhìn qua camera.

## Cách làm 1 animation

1. Chọn CatRig → Pose Mode (Ctrl Tab).
2. Mở **Action Editor** (Dope Sheet → đổi sang Action Editor). Ở ô chọn action, chọn ví dụ `Win_Clap`.
3. Xoay xương (R, R R để xoay tự do), dời xương gốc Root_M nếu cần (G). Nhấn **I** để đặt khung khoá.
   Mẹo: chọn hết xương (A) rồi I → khoá cả dáng (đỡ sót).
4. Clip **lặp**: khung cuối phải giống khung đầu (chọn khung đầu → Ctrl C, sang khung cuối → Ctrl V).
5. Độ dài: kéo khung cuối trong Action Editor; ô "Manual Frame Range" của action đã bật sẵn – sửa số cho khớp.
6. Ctrl S lưu (cùng tên file). Làm xong 1 hay nhiều clip đều được.

## Quy tắc để web chạy đúng

- **Giữ nguyên tên** action (Win_Clap…), tên xương, tên CatRig / CatBody / CatEye_*. Muốn thêm clip mới: đặt tên mới tuỳ ý rồi báo Claude.
- Mèo **nhìn về +X**, chân chạm sàn (z = 0). Numpad 3 = nhìn thẳng mặt mèo, Numpad 1 = nhìn nghiêng.
  Đừng xoay / dời / scale object CatRig ở Object Mode, và **đừng Apply transform**.
- Đứng **tại chỗ**: đừng cho mèo đi xa khỏi gốc (web tự di chuyển mèo khi nhảy / sang ghế).
- 24 fps, mọi clip bắt đầu ở khung 0.
- Bật nút khiên (Fake User) cho action mới – action không có người dùng sẽ bị Blender xoá khi lưu.

## Lưới bị méo (vai, ngực khi đứng 2 chân)

Do trọng số xương gốc làm cho dáng 4 chân. Sửa: chọn CatBody → Weight Paint, chọn nhóm xương (vd. `shustrilo4_6:Scapula_L`),
tô / Smooth vùng vai – ngực. Sau khi tô: Weights → Normalize All, Weights → Limit Total = 4 (web chỉ nhận tối đa 4 xương / đỉnh).
Hoặc báo Claude vùng nào méo ở clip nào – Claude thử làm mịn trọng số bằng script.

## Đưa lên web

Lưu file rồi nhắn Claude: **"xuất mèo"**. Claude chạy `scripts/22_cat_export.py`:
xuất `web/models/cat.glb` (mọi action trong file), làm sheet ảnh từng clip để Chun duyệt, rồi mới gắn vào web.
