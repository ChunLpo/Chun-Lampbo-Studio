# Tạo thư mục deploy/ sạch để kéo thả lên Cloudflare Pages / Netlify (chỉ file web cần để chạy).
# Chạy lại mỗi khi sửa web:  powershell -ExecutionPolicy Bypass -File scripts/18_make_deploy.ps1
$root = Split-Path $PSScriptRoot -Parent
$src = Join-Path $root 'web'
$dst = Join-Path $root 'deploy'

# bỏ: bản tải về 1 file, ghi chú, ảnh nền cửa sổ bản PNG (web dùng .jpg), file trùng "(2)", file .ogg gốc
$skipFiles = @('chun-studio-portfolio-download.html', 'README.md', 'backdrop_day.png', 'backdrop_night.png', '*(2).*', '*.ogg', 'Thumbs.db', 'desktop.ini')
robocopy $src $dst /MIR /XF $skipFiles /NFL /NDL /NJH /NP | Out-Null
if ($LASTEXITCODE -ge 8) { throw "robocopy lỗi $LASTEXITCODE" }

$f = Get-ChildItem $dst -Recurse -File
$big = $f | ? Length -gt 25MB
"deploy/: {0} file, {1:N0} MB" -f $f.Count, (($f | Measure-Object Length -Sum).Sum / 1MB)
if ($big) { "CẢNH BÁO – file > 25 MB (Cloudflare Pages không nhận):"; $big | % { "  " + $_.FullName } }
