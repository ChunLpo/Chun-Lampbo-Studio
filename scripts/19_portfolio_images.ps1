# Thu nhỏ tranh portfolio cho web (Selected Works trên màn hình + 4 cuốn sách + bảng ghim).
#   -> web/textures/content/works/<slug>.jpg (cạnh dài 1600) + <slug>_t.jpg (thumbnail cạnh dài 640)
# Chỉ dùng tranh KHÔNG thuộc thư mục NDA (Marketing\config\rights_rules.md). Danh sách chọn theo artwork_2025/2026.csv.
# Thêm / bớt tranh: sửa danh sách $LIST rồi chạy lại: powershell -ExecutionPolicy Bypass -File scripts/19_portfolio_images.ps1
Add-Type -AssemblyName System.Drawing
$root = Split-Path $PSScriptRoot -Parent
$memo = Join-Path $root 'cloud_path.txt'
$cloud = if (Test-Path $memo) { (Get-Content $memo -Raw).Trim() } else { $root }
$jpg = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | ? MimeType -eq 'image/jpeg'
$ep = New-Object System.Drawing.Imaging.EncoderParameters 1
$ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), 85L

$F = 'F:\CHUN\1. ARTWORK\2025'
$W = 'H:\OneDrive - Alchemist Studio\Chun_______________\Working'
$H = 'H:\CHUN Premium---------\Work'
$M = 'H:\OneDrive - Alchemist Studio\Chun_______________\Personal Branding'
$R = Join-Path $cloud 'renders'

# slug = tên file trên web | đường dẫn file gốc
$LIST = @(
  # Splash Art & Key Art (Liên Quân + bìa sách)
  'aov_dieuthuyen|' + "$F\2025_working\AOV\dieuthuyen\AOV2_dieuthuyen.jpg"
  'aov_dieuthuyen_process|' + "$M\Marketing\exports\dieuthuyen\AS_02_process_4steps.jpg"
  'aov_dieuthuyen_colors|' + "$M\Marketing\exports\dieuthuyen\X_colorcomps_to_final.jpg"
  'aov07_kahlii_tachi|' + "$W\AOV\AOV07\AOV07_KahliixTachi_splash_Final.jpg"
  'aov07_step01|' + "$W\AOV\AOV07\process\1.png"
  'aov07_step06|' + "$W\AOV\AOV07\process\6.png"
  'aov06_wisp|' + "$W\AOV\AOV06\AOV06_2 color night.jpg"
  'aov05_hayate|' + "$W\AOV\AOV05\AOV05-Chun final3.jpg"
  'aov04_veres_quillen|' + "$H\AOV\Veres&Quillen\Veres & quillen_lampbochun.jpg"
  'board_and_conquest|' + "$H\board and conquest\board and conquest copy 3.jpg"
  # Fantasy & Illustration
  'dragon|' + "$F\4.Dragon\Dragon4.jpg"
  'shorekeeper|' + "$F\3.shore\The Shorekeeper 2.png"
  'trial_of_the_seven|' + "$H\Trial of 7\5.jpg"
  'hwei|' + "$F\7.Hwei\hwei 1.png"
  'yone|' + "$F\1.yone\yone (3).png"
  'fantasy_warrior_2025|' + "$F\6.2025\2025.1.png"
  # Game Art & UI (casual – Chun đồng ý đưa lên 2026-10-27)
  'spf_illustration_fph|' + "$F\2025_working\Super free game\SPF2024\art\Illustration FPH H4.png"
  'spf_county_fair_bg|' + "$F\2025_working\Super free game\SPF2025\art\UA-12349_WUT Summer Fair Inspired Background\WUT_CountyFair_Background_V03.png"
  'spf_corgi_ranger|' + "$F\2025_working\Super free game\SPF2025\character\WUT_Chibi_Corgi Ranger.png"
  'scrapsnake_feature|' + "$F\2025_working\Hungryfoo\ScrapSnake\ASO\feature 1.png"
  'scrapsnake_icon|' + "$F\2025_working\Hungryfoo\ScrapSnake\ASO\icon\Icon_1024x1024.png"
  # Interactive & Experiments (chính website này – ảnh quá trình thật)
  'web_v000_original|' + "$R\v000_goc_mainscreen_camera.jpg"
  'web_v002_lighting|' + "$R\v002_SHEET.jpg"
  'web_v004_moods|' + "$R\v004_mood_SHEET.jpg"
  'web_v007_lightmap|' + "$R\v007_lightmap_night_CAM_hero.jpg"
  'web_live_night|' + "$R\web\true_home.jpg"
  'web_live_rain|' + "$R\web\rain_b_close.jpg"
  # Bảng ghim: avatar Shelby Duck (mascot)
  'shelby_duck|' + "$M\Shelby Duck\mascot.png"
)

$out = Join-Path $root 'web\textures\content\works'
New-Item -ItemType Directory -Force $out | Out-Null

function Save($src, $long, $file) {
  $k = [Math]::Min([double]1, $long / [Math]::Max($src.Width, $src.Height))
  $w = [int][Math]::Round($src.Width * $k); $h = [int][Math]::Round($src.Height * $k)
  $b = New-Object System.Drawing.Bitmap $w, $h
  $g = [System.Drawing.Graphics]::FromImage($b)
  $g.InterpolationMode = 'HighQualityBicubic'; $g.PixelOffsetMode = 'HighQuality'
  $g.Clear([System.Drawing.Color]::FromArgb(255, 246, 238, 221)) # nền giấy kem cho ảnh PNG trong suốt
  $g.DrawImage($src, 0, 0, $w, $h)
  $b.Save($file, $jpg, $ep); $g.Dispose(); $b.Dispose()
  "{0}x{1}" -f $w, $h
}

foreach ($row in $LIST) {
  $slug, $path = $row -split '\|', 2
  if ($path -match 'NDA') { "SKIP (NDA) $slug"; continue }
  if (-not (Test-Path -LiteralPath $path)) { "MISSING $slug <- $path"; continue }
  $im = [System.Drawing.Image]::FromFile($path)
  $a = Save $im 1600 (Join-Path $out "$slug.jpg")
  $null = Save $im 640 (Join-Path $out "${slug}_t.jpg")
  $im.Dispose()
  "$slug  $a"
}
