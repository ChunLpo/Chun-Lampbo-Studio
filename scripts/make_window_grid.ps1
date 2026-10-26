# Lưới phối cảnh cho tranh ngoài cửa sổ (window_backdrop) – đúng góc nhìn camera chính trên web.
# Chạy:  powershell -ExecutionPolicy Bypass -File scripts/make_window_grid.ps1
# Ra:    refs/window_view/window_grid.png      (lưới trên nền trong suốt – đặt làm layer trên cùng khi vẽ)
#        refs/window_view/window_grid_ref.png  (lưới chồng lên ảnh nền đêm hiện tại – để tham khảo)
# Số đo lấy từ web (camera CAM_front trong GLB, mặt phẳng ảnh nền, kính cửa sổ) ngày 2026-10-25.

Add-Type -AssemblyName System.Drawing
$root = Split-Path -Parent $PSScriptRoot
$memo = Join-Path $root 'cloud_path.txt'   # thư mục tài nguyên (OneDrive) – scripts/link_cloud.ps1
$cloud = if (Test-Path $memo) { (Get-Content $memo -Raw).Trim() } else { $root }
$out = Join-Path $cloud 'refs\window_view'
New-Item -ItemType Directory -Force $out | Out-Null

# ---- số đo (px trên ảnh 4096 x 2184; 1 đơn vị cảnh = 182 px tại mặt phẳng ảnh) ----
$W = 4096; $H = 2184
$PX = 4096 / 22.5                 # px / đơn vị cảnh
$vpX = 2200; $vpY = 869           # điểm tụ = chân đường vuông góc từ mắt người xem xuống mặt phẳng ảnh
$d0 = 16.578                      # khoảng cách mắt -> mặt phẳng ảnh (đơn vị cảnh)
$eyeH = 5.23                      # mắt cao hơn sàn phòng (đơn vị cảnh)
$side = [int]($d0 * $PX)          # điểm tụ 45° hai bên (nằm ngoài khung)
$glass = @(1947, 770, 2924, 1440) # khung kính nhìn từ góc chính: x0 y0 x1 y1
$mull = @(2413, 2458)             # thanh dọc giữa cửa sổ (đo từ model window_frame)
$zoneB = @([int](0.09 * $W), [int](0.14 * $H), [int](0.96 * $W), [int](0.84 * $H)) # thấy khi xoay camera

function New-Pen($r, $g, $b, $a, $w, $dash = $false) {
  $p = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb($a, $r, $g, $b)), $w
  if ($dash) { $p.DashStyle = [System.Drawing.Drawing2D.DashStyle]::Dash }
  return $p
}
function Draw-Label($g, $text, $x, $y, $size = 30, $r = 255, $gg = 255, $b = 255) {
  $font = New-Object System.Drawing.Font 'Segoe UI', $size, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
  $sz = $g.MeasureString($text, $font)
  $bg = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(170, 15, 15, 20))
  $g.FillRectangle($bg, [float]($x - 8), [float]($y - 4), [float]($sz.Width + 16), [float]($sz.Height + 8))
  $br = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, $r, $gg, $b))
  $g.DrawString($text, $font, $br, [float]$x, [float]$y)
}

function Draw-Grid($g) {
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

  # vùng ít khi thấy (ngoài vùng B): phủ sọc mờ
  $hatch = New-Object System.Drawing.Drawing2D.HatchBrush ([System.Drawing.Drawing2D.HatchStyle]::WideDownwardDiagonal), ([System.Drawing.Color]::FromArgb(70, 255, 255, 255)), ([System.Drawing.Color]::FromArgb(0, 0, 0, 0))
  $reg = New-Object System.Drawing.Region (New-Object System.Drawing.Rectangle 0, 0, $W, $H)
  $reg.Exclude((New-Object System.Drawing.Rectangle $zoneB[0], $zoneB[1], ($zoneB[2] - $zoneB[0]), ($zoneB[3] - $zoneB[1])))
  $g.FillRegion($hatch, $reg)

  # 1 điểm tụ: tia từ điểm tụ, mỗi 7.5°
  $ray = New-Pen 80 200 255 110 2
  for ($a = 0; $a -lt 360; $a += 7.5) {
    $t = $a * [Math]::PI / 180
    $g.DrawLine($ray, [float]$vpX, [float]$vpY, [float]($vpX + 6000 * [Math]::Cos($t)), [float]($vpY + 6000 * [Math]::Sin($t)))
  }
  # 2 điểm tụ 45° (ngoài khung, trên đường chân trời): đường xiên cho mặt nhà đặt chéo
  $diag = New-Pen 255 170 90 70 2
  foreach ($sx in @(($vpX - $side), ($vpX + $side))) {
    for ($k = -12; $k -le 12; $k++) {
      $ty = $vpY + $k * 180
      $dx = ($vpX - $sx)
      $g.DrawLine($diag, [float]$sx, [float]$vpY, [float]($sx + 2 * $dx), [float]($vpY + 2 * ($ty - $vpY)))
    }
  }
  # mặt sàn ngang tầng phòng Chun: các hàng song song, càng xa càng sát chân trời
  $floor = New-Pen 120 230 140 150 3
  foreach ($k in @(1, 1.25, 1.5, 2, 2.5, 3, 4, 6, 10)) {
    $y = $vpY + $eyeH * $PX / $k
    $g.DrawLine($floor, 0, [float]$y, [float]$W, [float]$y)
  }
  # đường chân trời (ngang mắt)
  $hz = New-Pen 255 80 80 230 5
  $g.DrawLine($hz, 0, [float]$vpY, [float]$W, [float]$vpY)
  # điểm tụ
  $vpPen = New-Pen 255 80 80 255 5
  $g.DrawEllipse($vpPen, [float]($vpX - 22), [float]($vpY - 22), 44, 44)
  $g.DrawLine($vpPen, [float]($vpX - 40), [float]$vpY, [float]($vpX + 40), [float]$vpY)
  $g.DrawLine($vpPen, [float]$vpX, [float]($vpY - 40), [float]$vpX, [float]($vpY + 40))

  # vùng B: thấy khi xoay camera
  $zb = New-Pen 230 120 255 230 5 $true
  $g.DrawRectangle($zb, $zoneB[0], $zoneB[1], ($zoneB[2] - $zoneB[0]), ($zoneB[3] - $zoneB[1]))
  # khung kính – góc nhìn chính (vùng A)
  $gp = New-Pen 255 190 60 255 9
  $g.DrawRectangle($gp, $glass[0], $glass[1], ($glass[2] - $glass[0]), ($glass[3] - $glass[1]))
  $mb = New-Object System.Drawing.Drawing2D.HatchBrush ([System.Drawing.Drawing2D.HatchStyle]::DarkUpwardDiagonal), ([System.Drawing.Color]::FromArgb(200, 255, 190, 60)), ([System.Drawing.Color]::FromArgb(60, 255, 190, 60))
  $g.FillRectangle($mb, $mull[0], $glass[1], ($mull[1] - $mull[0]), ($glass[3] - $glass[1]))

  # thước px ở mép
  $tick = New-Pen 255 255 255 200 3
  $font = New-Object System.Drawing.Font 'Segoe UI', 24, ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)
  $wb = [System.Drawing.Brushes]::White
  for ($x = 0; $x -le $W; $x += 256) { $g.DrawLine($tick, $x, 0, $x, 24); if ($x % 512 -eq 0) { $g.DrawString("$x", $font, $wb, [float]($x + 4), 24) } }
  for ($y = 0; $y -le $H; $y += 256) { $g.DrawLine($tick, 0, $y, 24, $y); if ($y % 512 -eq 0 -and $y -gt 0) { $g.DrawString("$y", $font, $wb, 28, [float]($y - 14)) } }

  # chú thích
  Draw-Label $g 'Diem tu (mat nguoi xem)  x 2200, y 869' ($vpX + 34) ($vpY - 70) 30 255 120 120
  Draw-Label $g 'Duong chan troi = ngang mat nguoi xem' 60 ($vpY - 56) 30 255 120 120
  Draw-Label $g 'A  Khung kinh - goc nhin chinh: ve ky nhat' ($glass[0]) ($glass[3] + 18) 32 255 200 90
  Draw-Label $g 'B  Thay khi xoay camera: ve day du' ($zoneB[0] + 16) ($zoneB[1] + 16) 32 235 160 255
  Draw-Label $g 'Ngoai B (soc cheo): hiem khi thay - ve phac' ($zoneB[0] + 16) ($zoneB[3] + 20) 30 230 230 230
  Draw-Label $g 'Xanh la: mat san ngang tang phong (duong pho con thap hon nua)' 60 ($vpY + $eyeH * $PX + 14) 28 140 240 160
  Draw-Label $g 'Cam nhat: duong xien 45 do (2 diem tu ngoai khung)' 60 ($H - 120) 28 255 190 120
  Draw-Label $g ("1 don vi canh = {0:N0} px  |  1 tang nha ~ 7.6 don vi ~ 1380 px (neu dung sat mat phang anh)" -f $PX) 60 ($H - 70) 28
}

# 1) lưới trên nền trong suốt
$bmp = New-Object System.Drawing.Bitmap $W, $H, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.Clear([System.Drawing.Color]::Transparent)
Draw-Grid $g
$bmp.Save((Join-Path $out 'window_grid.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose()

# 2) lưới chồng lên ảnh nền đêm hiện tại (làm tối để lưới dễ nhìn)
$bg = [System.Drawing.Image]::FromFile((Join-Path $root 'web\textures\bake\backdrop_night.jpg'))
$bmp = New-Object System.Drawing.Bitmap $W, $H, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.DrawImage($bg, 0, 0, $W, $H)
$g.FillRectangle((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(110, 0, 0, 0))), 0, 0, $W, $H)
Draw-Grid $g
$bmp.Save((Join-Path $out 'window_grid_ref.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose(); $bg.Dispose()
Write-Output "Saved: $out"
