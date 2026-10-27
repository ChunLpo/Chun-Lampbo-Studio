# Dựng clip mở đầu cho iPad – "Lighthouse Broadcasts / Video 01" (Notion Web Content). Bản THỬ.
# Hải đăng trong sương (Pexels, giấy phép free) -> đèn cận cảnh -> quá trình vẽ thật của Chun -> tranh final
# -> hải đăng sáng đèn -> CHUN LAMPBO (LAMP tắt sau cùng). Không tên clip, không phụ đề, không lời đọc.
# Âm thanh tự tổng hợp (sóng, gió, nền trầm) + tiếng bút CC0 trong web/sounds.
# Chạy: powershell -ExecutionPolicy Bypass -File scripts/20_ipad_intro_clip.ps1
# Ra: web/textures/content/ipad/video/01_lighthouse.mp4 (1280x720, H.264). File làm việc: G:\ChunStudioOps_media\ipad_clip
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$ff = 'G:\ChunStudioOps_media\tools\ffmpeg\ffmpeg.exe'
$work = 'G:\ChunStudioOps_media\ipad_clip'
$seg = Join-Path $work 'seg'; New-Item -ItemType Directory -Force $seg | Out-Null
$stock = Join-Path $work 'stock'          # 14910095 (biển sương), 6256795 (đèn cận), 4768550 (hải đăng đêm) – pexels.com
$DT = 'E:\Recording\Điêu thuyền'
$K = 'H:\OneDrive - Alchemist Studio\Chun_______________\Working\AOV\AOV07\process'
$T = 'H:\CHUN Premium---------\Work\Trial of 7'
$DTfinal = 'F:\CHUN\1. ARTWORK\2025\2025_working\AOV\dieuthuyen\AOV2_dieuthuyen.jpg'
$X = 0.8                                  # thời lượng chuyển cảnh (giây)
$enc = @('-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', '30')

function FF([string[]]$a) { & $ff -hide_banner -loglevel error -y @a; if ($LASTEXITCODE) { throw "ffmpeg lỗi: $($a -join ' ')" } }
# đẩy máy chậm (push-in) cho shot dài D giây: phóng từ 1 lên 1+$z
function Push($D, $z, $ax = 0.5, $ay = 0.5) { "scale=w='trunc(1280*(1+$z*t/$D)/2)*2':h=-2:eval=frame,crop=1280:720:x='(iw-1280)*$ax':y='(ih-720)*$ay'" } # ax/ay: tiến về phía nào (0..1)

# ---- S1: biển sương, hải đăng xa (5 s) ----
$d = 5 + $X
FF (@('-ss', '3', '-t', $d, '-i', "$stock\14910095.mp4", '-vf', "scale=1280:720,eq=brightness=-0.05:saturation=0.7:contrast=1.06,colorbalance=rs=-0.04:bs=0.05:rm=-0.02:bm=0.03,$(Push $d 0.07 0.95 0.1)") + $enc + @("$seg\s1.mp4"))
# ---- S2: đèn hải đăng cận cảnh (3 s) ----
$d = 3 + $X
FF (@('-ss', '5', '-t', $d, '-i', "$stock\6256795.mp4", '-vf', "scale=-2:720,crop=1280:720,eq=saturation=0.6:brightness=0.03:gamma=1.35:contrast=1.05,colorbalance=bs=-0.05:bm=-0.03:rh=0.06,$(Push $d 0.05)") + $enc + @("$seg\s2.mp4"))

# chuỗi ảnh tĩnh mờ chuyển dần (quá trình vẽ) + đẩy máy chậm
function Stills($files, $each, $fade, $out, $z) {
  $args2 = @(); $n = $files.Count
  foreach ($f in $files) { $args2 += @('-loop', '1', '-t', ($each + $fade), '-i', $f) }
  $fc = ''
  for ($i = 0; $i -lt $n; $i++) { $fc += "[${i}:v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,setsar=1,fps=30,format=yuv420p[v$i];" }
  $prev = 'v0'
  for ($i = 1; $i -lt $n; $i++) { $off = $i * $each; $fc += "[$prev][v$i]xfade=transition=fade:duration=${fade}:offset=$off[x$i];"; $prev = "x$i" }
  $D = $n * $each + $fade
  $fc += "[$prev]$(Push $D $z)[out]"
  FF ($args2 + @('-filter_complex', $fc, '-map', '[out]', '-t', $D) + $enc + @($out))
}
# ---- S3: Trial of the Seven – phác -> hoàn thiện, cùng tông sương (4.5 s) ----
Stills @("$T\1.jpg", "$T\2.jpg", "$T\3.jpg", "$T\4.jpg", "$T\5.jpg") 1.06 0.5 "$seg\s3.mp4" 0.06
# ---- S4: bản quay thật – vẽ mặt Điêu Thuyền, phút 21:32–29:16, tua ~80x (5 s) ----
$d = 5 + $X
FF (@('-ss', '1292', '-t', '464', '-i', "$DT\2026-02-07 21-32-55.mp4", '-vf', "crop=596:335:312:318,setpts=PTS*$d/464,fps=30,scale=1280:720:flags=lanczos,tmix=frames=3,unsharp=5:5:0.4,$(Push $d 0.04)", '-t', $d) + $enc + @("$seg\s4.mp4"))
# ---- S5: bản quay thật – linh thú, phút 40:18–40:32 (canvas đứng yên), tua 3x cho thấy nét cọ (4 s) ----
$d = 4 + $X
FF (@('-ss', '2418', '-t', '14', '-i', "$DT\2026-02-10 18-32-15.mp4", '-vf', "crop=690:388:306:222,setpts=PTS*$d/14,fps=30,scale=1280:720:flags=lanczos,tmix=frames=3,unsharp=5:5:0.4,$(Push $d 0.04)", '-t', $d) + $enc + @("$seg\s5.mp4"))
# ---- S6: Kahlii × Tachi – 18 bước quá trình, chọn 6 (6 s) ----
Stills @("$K\1.png", "$K\2.png", "$K\5.png", "$K\10.png", "$K\15.png", "$K\18.png") 1.05 0.6 "$seg\s6.mp4" 0.07
# ---- S7: Điêu Thuyền final – lia chậm (3 s) ----
$d = 3 + $X; $fr = [int](30 * $d)
FF (@('-loop', '1', '-framerate', '30', '-t', $d, '-i', $DTfinal, '-vf', "scale=3840:-2,zoompan=z='1.32-0.10*on/$fr':x='iw*0.30-iw*0.04*on/$fr':y='ih*0.06':d=1:s=1280x720:fps=30", '-t', $d) + $enc + @("$seg\s7.mp4"))
# ---- S8: hải đăng sáng đèn trong đêm (4 s, + 1 s chuyển qua đen) ----
$d = 5
FF (@('-ss', '1.5', '-t', $d, '-i', "$stock\4768550.mp4", '-vf', "scale=1280:720,eq=brightness=0.04:gamma=1.3:saturation=0.8:contrast=1.05,colorbalance=bs=0.05:bm=0.02:rh=0.05,$(Push $d 0.05 0.6 0.4)") + $enc + @("$seg\s8.mp4"))

# ---- S9: CHUN LAMPBO – như màn chờ web: chữ hiện, CHUN/BO tắt, LAMP sáng ấm rồi tắt cuối (5.2 s, 1 s đầu là chuyển từ đen) ----
Add-Type -AssemblyName System.Drawing
$pfc = New-Object System.Drawing.Text.PrivateFontCollection
$pfc.AddFontFile((Join-Path $work 'Montserrat-600.ttf'))
$font = New-Object System.Drawing.Font $pfc.Families[0], 54, ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)
function Wordmark($out, $parts) {   # $parts: chữ -> màu (ARGB) hoặc $null = trong suốt
  $b = New-Object System.Drawing.Bitmap 1280, 720
  $g = [System.Drawing.Graphics]::FromImage($b); $g.TextRenderingHint = 'AntiAliasGridFit'; $g.Clear([System.Drawing.Color]::Transparent)
  $text = 'CHUN LAMPBO'; $sp = 54 * 0.32
  $fmt = [System.Drawing.StringFormat]::GenericTypographic
  $w = 0; foreach ($c in $text.ToCharArray()) { $w += $g.MeasureString([string]$c, $font, 1000, $fmt).Width + $sp }; $w -= $sp
  $x = (1280 - $w) / 2; $y = 360 - 28
  for ($i = 0; $i -lt $text.Length; $i++) {
    $c = [string]$text[$i]; $grp = if ($i -lt 4) { 'chun' } elseif ($i -ge 5 -and $i -lt 9) { 'lamp' } elseif ($i -ge 9) { 'bo' } else { 'sp' }
    if ($parts[$grp]) { $g.DrawString($c, $font, (New-Object System.Drawing.SolidBrush $parts[$grp]), $x, $y, $fmt) }
    $x += $g.MeasureString($c, $font, 1000, $fmt).Width + $sp
  }
  $b.Save($out, [System.Drawing.Imaging.ImageFormat]::Png); $g.Dispose(); $b.Dispose()
}
$cream = [System.Drawing.Color]::FromArgb(245, 239, 227, 207); $amber = [System.Drawing.Color]::FromArgb(255, 255, 207, 138)
Wordmark "$seg\wm_chunbo.png" @{ chun = $cream; bo = $cream }
Wordmark "$seg\wm_lamp_cream.png" @{ lamp = $cream }
Wordmark "$seg\wm_lamp_amber.png" @{ lamp = $amber }
$d = 5.2
$fc = "color=c=0x05060a:s=1280x720:r=30:d=$d,format=yuv420p[bg];" +
  "[0:v]format=rgba,fade=t=in:st=1.0:d=0.8:alpha=1,fade=t=out:st=2.4:d=0.8:alpha=1[cb];" +
  "[1:v]format=rgba,fade=t=in:st=1.0:d=0.8:alpha=1,fade=t=out:st=2.6:d=0.5:alpha=1[lc];" +
  "[2:v]format=rgba,split[a1][a2];[a2]gblur=sigma=14,colorchannelmixer=aa=0.9[gl];[gl][a1]overlay[am];" +
  "[am]fade=t=in:st=2.3:d=0.7:alpha=1,fade=t=out:st=3.8:d=1.1:alpha=1[la];" +
  "[bg][cb]overlay[o1];[o1][lc]overlay[o2];[o2][la]overlay,format=yuv420p[out]"
FF (@('-loop', '1', '-t', $d, '-i', "$seg\wm_chunbo.png", '-loop', '1', '-t', $d, '-i', "$seg\wm_lamp_cream.png", '-loop', '1', '-t', $d, '-i', "$seg\wm_lamp_amber.png",
  '-filter_complex', $fc, '-map', '[out]', '-t', $d) + $enc + @("$seg\s9.mp4"))

# ---- ghép: S1..S8 mờ chuyển $X s, S8 -> S9 qua đen; màu chung + hạt phim + vignette ----
$shots = @(5, 3, 4.5, 5, 4, 6, 3, 4)  # độ dài mỗi shot (không tính phần chồng)
$in = @(); for ($i = 1; $i -le 9; $i++) { $in += @('-i', "$seg\s$i.mp4") }
$in += @('-stream_loop', '-1', '-i', (Join-Path $root 'web\sounds\pen_scratch_loop.mp3'))   # input 9 = tiếng bút (CC0)
$fc = ''; $prev = '0:v'; $acc = 0
for ($i = 1; $i -le 8; $i++) {
  $acc += $shots[$i - 1]
  $tr = if ($i -eq 8) { 'fadeblack' } else { 'fade' }; $du = if ($i -eq 8) { 1.0 } else { $X }
  $off = if ($i -eq 8) { $acc } else { $acc }
  $fc += "[$prev][${i}:v]xfade=transition=${tr}:duration=${du}:offset=$off[c$i];"; $prev = "c$i"
}
$total = $acc + 5.2
$fc += "[$prev]fade=t=in:st=0:d=1.2,eq=gamma=0.98:contrast=1.03,vignette=angle=PI/5,noise=alls=5:allf=t+u,format=yuv420p[v];"
# âm thanh: sóng (brown noise dâng/hạ), gió (pink noise lọc), nền trầm A–E, tiếng bút khi đang vẽ
$paintA = 5 + 3 + 4.5 - 0.2; $paintB = $paintA + 5 + 4
$fc += "anoisesrc=color=brown:amplitude=0.6:d=${total}:r=48000,lowpass=f=650,volume='0.45+0.35*sin(2*PI*t/7.5)':eval=frame[sea];" +
  "anoisesrc=color=pink:amplitude=0.25:d=${total}:r=48000,bandpass=f=420:w=380,volume='0.25+0.2*sin(2*PI*t/11+1)':eval=frame[wind];" +
  "aevalsrc='0.10*sin(2*PI*110*t)+0.07*sin(2*PI*164.81*t)+0.04*sin(2*PI*220*t)*(0.6+0.4*sin(2*PI*0.18*t))':s=48000:d=${total},lowpass=f=900,afade=t=in:st=6:d=4,volume=0.55[pad];" +
  "[9:a]atrim=0:$($paintB-$paintA),asetpts=PTS-STARTPTS,aresample=48000,volume=0.35,afade=t=in:d=0.8,afade=t=out:st=$($paintB-$paintA-1):d=1,adelay=$([int]($paintA*1000))|$([int]($paintA*1000))[pen];" +
  "[sea][wind][pad][pen]amix=inputs=4:normalize=0,volume='if(between(t,$paintA,$paintB),0.6,1.0)':eval=frame,afade=t=in:d=1.5,afade=t=out:st=$($total-2.2):d=2.2,alimiter=limit=0.7[a]"
$outDir = Join-Path $root 'web\textures\content\ipad\video'; New-Item -ItemType Directory -Force $outDir | Out-Null
$out = Join-Path $outDir '01_lighthouse.mp4'
FF ($in + @('-filter_complex', $fc, '-map', '[v]', '-map', '[a]', '-t', $total, '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-pix_fmt', 'yuv420p', '-r', '30',
  '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', $out))
"{0}  {1:N1} MB  {2:N1} s" -f $out, ((Get-Item $out).Length / 1MB), $total
