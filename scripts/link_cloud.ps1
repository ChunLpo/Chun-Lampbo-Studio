# Cho thư mục code (GitHub) biết thư mục tài nguyên nằm ở đâu (blend, refs, renders – trên OneDrive).
# Ghi đường dẫn vào cloud_path.txt (git bỏ qua); mọi script đọc file này để tìm refs/ blend/ renders/.
# Đồng thời gỡ các lối tắt (junction) blend/ refs/ renders/ cũ nếu còn – chỉ gỡ lối tắt, KHÔNG đụng dữ liệu.
#
# Máy mới / đổi chỗ thư mục tài nguyên:
#   powershell -ExecutionPolicy Bypass -File scripts/link_cloud.ps1 -Cloud "H:\OneDrive - ...\3Dwebsite_cloud"
param([string]$Cloud)
$root = Split-Path $PSScriptRoot -Parent
$memo = Join-Path $root 'cloud_path.txt'
if (-not $Cloud) {
  if (Test-Path $memo) { $Cloud = (Get-Content $memo -Raw).Trim() }
  else { throw 'Can duong dan thu muc tai nguyen: -Cloud "...\3Dwebsite_cloud"' }
}
if (-not (Test-Path $Cloud)) { throw "Khong thay thu muc: $Cloud" }
$Cloud = (Resolve-Path $Cloud).Path
Set-Content -Path $memo -Value $Cloud -Encoding UTF8
"cloud_path.txt -> $Cloud"

foreach ($n in 'blend', 'refs', 'renders') {
  $link = Join-Path $root $n
  $item = Get-Item -LiteralPath $link -Force -ErrorAction SilentlyContinue
  if ($item -and ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
    cmd /c rmdir "$link" | Out-Null          # chỉ xoá lối tắt
    "go loi tat $n"
  } elseif ($item) {
    Write-Warning "$n trong thu muc code la thu muc that - khong xoa, hay chuyen sang thu muc tai nguyen"
  }
}
