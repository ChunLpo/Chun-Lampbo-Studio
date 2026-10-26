# Nối thư mục code (GitHub) với thư mục nặng trên cloud (blend, refs, renders).
# Tạo lối tắt (junction) blend/ refs/ renders/ trong thư mục code -> trỏ sang thư mục cloud,
# nên mọi script vẫn dùng đường dẫn cũ. Git bỏ qua các lối tắt này (.gitignore).
#
# Máy mới / đổi chỗ thư mục cloud:
#   powershell -ExecutionPolicy Bypass -File scripts/link_cloud.ps1 -Cloud "D:\duong\dan\3Dwebsite_cloud"
# Lần sau trên cùng máy (nhớ đường dẫn trong cloud_path.txt):
#   powershell -ExecutionPolicy Bypass -File scripts/link_cloud.ps1
param([string]$Cloud)
$root = Split-Path $PSScriptRoot -Parent
$memo = Join-Path $root 'cloud_path.txt'
if (-not $Cloud) {
  if (Test-Path $memo) { $Cloud = (Get-Content $memo -Raw).Trim() }
  else { throw 'Can duong dan thu muc cloud: -Cloud "D:\...\3Dwebsite_cloud"' }
}
if (-not (Test-Path $Cloud)) { throw "Khong thay thu muc cloud: $Cloud" }
$Cloud = (Resolve-Path $Cloud).Path
Set-Content -Path $memo -Value $Cloud -Encoding UTF8

foreach ($n in 'blend', 'refs', 'renders') {
  $link = Join-Path $root $n
  $target = Join-Path $Cloud $n
  if (-not (Test-Path $target)) { New-Item -ItemType Directory -Force $target | Out-Null }
  $item = Get-Item -LiteralPath $link -Force -ErrorAction SilentlyContinue
  if ($item) {
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
      cmd /c rmdir "$link" | Out-Null          # chỉ xoá lối tắt cũ, KHÔNG đụng dữ liệu
    } else {
      Write-Warning "$n la thu muc that (khong phai loi tat) - bo qua, hay chuyen no sang thu muc cloud truoc"
      continue
    }
  }
  New-Item -ItemType Junction -Path $link -Target $target | Out-Null
  "$n -> $target"
}
