# Thu nhỏ tranh của Chun cho web (JPG nhẹ):
#   refs/wacom/<Tên>.png + <Tên> final.png -> web/textures/content/wacom/<slug>_sketch.jpg / _final.jpg (rộng 1600)
#   refs/Ipad/*.jpg                         -> web/textures/content/ipad/<slug>.jpg (cạnh dài 1600)
# Sketch khác cỡ final -> co sketch về đúng cỡ final (giữ ngang, căn giữa dọc) để tẩy lộ ra khớp nét.
# Chạy: powershell -File scripts/16_content_images.ps1
Add-Type -AssemblyName System.Drawing
$root = Split-Path $PSScriptRoot -Parent
$memo = Join-Path $root 'cloud_path.txt'   # thư mục tài nguyên (OneDrive) – scripts/link_cloud.ps1
$cloud = if (Test-Path $memo) { (Get-Content $memo -Raw).Trim() } else { $root }
$jpg = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | ? MimeType -eq 'image/jpeg'
$ep = New-Object System.Drawing.Imaging.EncoderParameters 1
$ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), 86L

function Slug($s) { ($s.ToLower() -replace '[^a-z0-9]+', '_').Trim('_') }

# vẽ src (cắt vùng sx,sy,sw,sh) vào ảnh w x h nền trắng rồi lưu jpg
function Save($src, $w, $h, $out, $sx = 0, $sy = 0, $sw = $src.Width, $sh = $src.Height) {
  $b = New-Object System.Drawing.Bitmap $w, $h
  $g = [System.Drawing.Graphics]::FromImage($b)
  $g.InterpolationMode = 'HighQualityBicubic'; $g.PixelOffsetMode = 'HighQuality'
  $g.Clear([System.Drawing.Color]::White)
  $g.DrawImage($src, (New-Object System.Drawing.Rectangle 0, 0, $w, $h), $sx, $sy, $sw, $sh, [System.Drawing.GraphicsUnit]::Pixel)
  $b.Save($out, $jpg, $ep); $g.Dispose(); $b.Dispose()
  "  -> $out"
}

$wd = Join-Path $root 'web\textures\content\wacom'; New-Item -ItemType Directory -Force $wd | Out-Null
Get-ChildItem (Join-Path $cloud 'refs\wacom') -Filter '* final.png' | % {
  $name = $_.BaseName -replace ' final$', ''
  $fin = [System.Drawing.Image]::FromFile($_.FullName)
  $W = [Math]::Min(1600, $fin.Width); $H = [int][Math]::Round($W * $fin.Height / $fin.Width)
  Save $fin $W $H (Join-Path $wd "$(Slug $name)_final.jpg")
  $sp = Join-Path $_.DirectoryName "$name.png"
  if (Test-Path $sp) {
    $sk = [System.Drawing.Image]::FromFile($sp)
    # cùng tỉ lệ với final: cắt phần thừa (căn giữa)
    $r = $fin.Width / $fin.Height; $sw = $sk.Width; $sh = $sk.Height
    if ($sw / $sh -lt $r) { $sh = $sw / $r } else { $sw = $sh * $r }
    Save $sk $W $H (Join-Path $wd "$(Slug $name)_sketch.jpg") (($sk.Width - $sw) / 2) (($sk.Height - $sh) / 2) $sw $sh
    $sk.Dispose()
  }
  $fin.Dispose()
}

$id = Join-Path $root 'web\textures\content\ipad'; New-Item -ItemType Directory -Force $id | Out-Null
Get-ChildItem (Join-Path $cloud 'refs\Ipad') -File | ? Extension -match '\.(jpe?g|png|webp)$' | % {
  $im = [System.Drawing.Image]::FromFile($_.FullName)
  $k = [Math]::Min([double]1, 1600.0 /[Math]::Max($im.Width, $im.Height))
  Save $im ([int]($im.Width * $k)) ([int]($im.Height * $k)) (Join-Path $id "$(Slug $_.BaseName).jpg")
  $im.Dispose()
}
