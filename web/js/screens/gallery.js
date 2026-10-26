// iPad: vẽ thẳng lên màn hình iPad (canvas -> texture), luôn hiện kể cả khi nhìn từ xa.
// 2 chế độ (IPAD trong config.js):
//  - VIDEO (IPAD.videos có file): "Lighthouse Broadcasts" theo Notion – KHÔNG hiện tên video.
//    Bấm màn hình / nút ▶ = phát / dừng; nút loa = tắt tiếng; ‹ › + chấm nhỏ = đổi clip; phím Space, M, ← →.
//    Rời iPad (Back / bấm ra ngoài) = dừng video.
//  - ẢNH (chưa có video): xem tranh, nút ‹ › + chấm trang (như cũ). Tranh giữ tỉ lệ, nền là chính tranh làm mờ.
import * as THREE from 'three';
import { IPAD } from '../config.js';
import { sfx } from '../sound.js';

export function createGallery(screen) {
  // tỉ lệ màn hình theo vị trí thật của 4 góc UV (lưới có thể bị co giãn khác nhau theo trục)
  const uv = screen.geometry.attributes.uv, pos = screen.geometry.attributes.position;
  const corner = (cu, cv) => {
    let best = 0, bd = 9;
    for (let i = 0; i < uv.count; i++) { const d = Math.hypot(uv.getX(i) - cu, uv.getY(i) - cv); if (d < bd) { bd = d; best = i; } }
    return new THREE.Vector3().fromBufferAttribute(pos, best).applyMatrix4(screen.matrixWorld);
  };
  screen.updateWorldMatrix(true, false);
  const c00 = corner(0, 0), c10 = corner(1, 0), c01 = corner(0, 1);
  const aspect = c00.distanceTo(c10) / c00.distanceTo(c01);
  const W = 1400, H = Math.round(W / aspect);
  const out = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = out.getContext('2d');
  const tex = new THREE.CanvasTexture(out);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;          // UV (0,0) = góc trên trái
  tex.anisotropy = 8;
  screen.material.map = tex;
  screen.material.needsUpdate = true;

  const videoMode = (IPAD.videos || []).length > 0;
  const items = videoMode
    ? IPAD.videos.map((src) => {
      const v = Object.assign(document.createElement('video'), { src, preload: 'metadata', playsInline: true, muted: false, crossOrigin: 'anonymous' });
      v.addEventListener('loadeddata', () => draw());
      v.addEventListener('ended', () => draw());
      return v;
    })
    : IPAD.images.map((src) => { const im = new Image(); im.onload = () => draw(); im.src = src; return im; });
  let cur = 0, prev = -1, fade = 1, active = false, hoverId = null, raf = 0, muted = false;
  const R = Math.round(H * 0.075);                       // bán kính nút tròn
  const btns = () => {
    const b = [];
    if (items.length > 1) b.push({ id: 'prev', x: R * 1.5, y: H / 2, r: R }, { id: 'next', x: W - R * 1.5, y: H / 2, r: R });
    if (videoMode) {
      const s = R * 0.62;
      // play + loa cùng ở góc trái dưới (góc phải dưới bị các nút nhạc / ngày đêm của trang che)
      b.push({ id: 'play', x: R * 1.1, y: H - R * 1.0, r: s }, { id: 'mute', x: R * 2.6, y: H - R * 1.0, r: s });
      for (let i = 0; i < items.length && items.length > 1; i++) b.push({ id: `dot${i}`, x: W / 2 + (i - (items.length - 1) / 2) * R * 0.8, y: H - R * 0.9, r: R * 0.3 });
    }
    return b;
  };
  const vid = () => (videoMode ? items[cur] : null);
  const playing = () => { const v = vid(); return !!v && !v.paused && !v.ended; };

  // nội dung (ảnh / khung video) giữ tỉ lệ, vừa khung
  function drawArt(src, alpha) {
    const iw = src?.naturalWidth || src?.videoWidth, ih = src?.naturalHeight || src?.videoHeight;
    if (!iw) return;
    g.globalAlpha = alpha;
    const ir = iw / ih;
    if (!videoMode) { // nền: tranh phủ kín + mờ + tối (video: nền đen cho nhẹ)
      let cw = W, ch = W / ir; if (ch < H) { ch = H; cw = H * ir; }
      g.filter = 'blur(28px)';
      g.drawImage(src, (W - cw) / 2, (H - ch) / 2, cw, ch);
      g.filter = 'none';
      g.fillStyle = 'rgba(8,8,10,.55)'; g.fillRect(0, 0, W, H);
    }
    let w = W, h = W / ir; if (h > H) { h = H; w = H * ir; }
    g.drawImage(src, (W - w) / 2, (H - h) / 2, w, h);
    g.globalAlpha = 1;
  }

  const disc = (b, hov) => {
    g.save();
    g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 18;
    g.fillStyle = hov ? 'rgba(255,255,255,.92)' : 'rgba(20,20,24,.45)';
    g.beginPath(); g.arc(b.x, b.y, b.r * (hov ? 1.08 : 1), 0, Math.PI * 2); g.fill();
    g.restore();
    g.strokeStyle = g.fillStyle = hov ? '#1b1b1f' : 'rgba(255,255,255,.95)';
  };
  function arrow(b, dir, hov) {
    disc(b, hov);
    g.lineWidth = b.r * 0.16; g.lineCap = 'round'; g.lineJoin = 'round';
    const s = b.r * 0.32;
    g.beginPath();
    g.moveTo(b.x - dir * s * 0.5 + dir * s * 0.1, b.y - s); g.lineTo(b.x + dir * s * 0.5 + dir * s * 0.1, b.y); g.lineTo(b.x - dir * s * 0.5 + dir * s * 0.1, b.y + s);
    g.stroke();
  }
  function playIcon(x, y, s, isPlaying) {
    g.beginPath();
    if (isPlaying) { g.rect(x - s * 0.55, y - s * 0.6, s * 0.38, s * 1.2); g.rect(x + s * 0.17, y - s * 0.6, s * 0.38, s * 1.2); }
    else { g.moveTo(x - s * 0.4, y - s * 0.65); g.lineTo(x + s * 0.65, y); g.lineTo(x - s * 0.4, y + s * 0.65); g.closePath(); }
    g.fill();
  }
  function muteIcon(b) {
    const s = b.r * 0.5, x = b.x - s * 0.3, y = b.y;
    g.beginPath(); g.moveTo(x - s * 0.7, y - s * 0.35); g.lineTo(x - s * 0.25, y - s * 0.35); g.lineTo(x + s * 0.3, y - s * 0.8);
    g.lineTo(x + s * 0.3, y + s * 0.8); g.lineTo(x - s * 0.25, y + s * 0.35); g.lineTo(x - s * 0.7, y + s * 0.35); g.closePath(); g.fill();
    g.lineWidth = b.r * 0.12; g.lineCap = 'round'; g.beginPath();
    if (muted) { g.moveTo(x + s * 0.65, y - s * 0.4); g.lineTo(x + s * 1.3, y + s * 0.4); g.moveTo(x + s * 1.3, y - s * 0.4); g.lineTo(x + s * 0.65, y + s * 0.4); }
    else { g.arc(x + s * 0.45, y, s * 0.55, -0.9, 0.9); g.moveTo(x + s * 0.45 + s * 0.95 * Math.cos(-0.9), y + s * 0.95 * Math.sin(-0.9)); g.arc(x + s * 0.45, y, s * 0.95, -0.9, 0.9); }
    g.stroke();
  }

  function draw() {
    g.fillStyle = '#0c0c0e'; g.fillRect(0, 0, W, H);
    if (fade < 1 && prev >= 0) drawArt(items[prev], 1);
    drawArt(items[cur], fade);
    if (active) {
      const B = Object.fromEntries(btns().map((b) => [b.id, b]));
      if (B.prev) { arrow(B.prev, -1, hoverId === 'prev'); arrow(B.next, 1, hoverId === 'next'); }
      if (videoMode) {
        if (!playing()) { // nút phát lớn ở giữa khi đang dừng
          const c = { x: W / 2, y: H / 2, r: R * 1.25 };
          disc(c, false); playIcon(c.x, c.y, c.r * 0.5, false);
        }
        disc(B.play, hoverId === 'play'); playIcon(B.play.x, B.play.y, B.play.r * 0.5, playing());
        disc(B.mute, hoverId === 'mute'); muteIcon(B.mute);
        // thanh tiến độ mảnh (không chữ)
        const v = vid();
        if (v?.duration) {
          g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, H - 6, W, 6);
          g.fillStyle = 'rgba(255,214,150,.9)'; g.fillRect(0, H - 6, W * (v.currentTime / v.duration), 6);
        }
      }
      if (items.length > 1) { // chấm chọn clip / tranh
        const n = items.length, gap = videoMode ? R * 0.8 : R * 0.42, y = videoMode ? H - R * 0.9 : H - R * 0.7;
        g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 8;
        for (let i = 0; i < n; i++) {
          g.fillStyle = i === cur ? '#fff' : hoverId === `dot${i}` ? 'rgba(255,255,255,.8)' : 'rgba(255,255,255,.45)';
          g.beginPath(); g.arc(W / 2 + (i - (n - 1) / 2) * gap, y, i === cur ? R * 0.11 : R * 0.08, 0, Math.PI * 2); g.fill();
        }
        g.restore();
      }
    }
    tex.needsUpdate = true;
  }

  // vòng vẽ khung video (chỉ chạy khi đang phát)
  function loop() {
    cancelAnimationFrame(raf);
    const tick = () => { draw(); if (playing() || fade < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
  }

  async function play() {
    const v = vid();
    if (!v) return;
    v.muted = muted;
    try { await v.play(); } catch { // trình duyệt chặn phát có tiếng -> phát không tiếng
      muted = true; v.muted = true;
      try { await v.play(); } catch { /* vẫn không phát được: để nút ▶ */ }
    }
    loop();
  }
  function pause() { vid()?.pause(); draw(); }
  const toggle = () => (playing() ? pause() : play());

  function go(step, to = null) {
    if (items.length < 2) return;
    const next = to ?? (cur + step + items.length) % items.length;
    if (next === cur) return;
    sfx.play('mouse_click');
    cancelAnimationFrame(raf);
    if (videoMode) { // video: đổi clip ngay (không mờ chuyển – vòng vẽ video lo phần còn lại)
      vid().pause();
      prev = -1; cur = next; fade = 1;
      vid().currentTime = 0;
      if (active) play(); else draw();
      return;
    }
    prev = cur; cur = next; fade = 0;
    const t0 = performance.now();
    const tick = (t) => { fade = Math.min(1, (t - t0) / 350); draw(); if (fade < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
  }

  const onKey = (e) => {
    if (!active) return;
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'ArrowRight') go(1);
    if (videoMode && e.key === ' ') { e.preventDefault(); toggle(); }
    if (videoMode && (e.key === 'm' || e.key === 'M')) { muted = !muted; vid().muted = muted; draw(); }
  };
  addEventListener('keydown', onKey);

  const mouse = new THREE.Vector2();
  function buttonAt(ev, ray, camera) {
    mouse.set((ev.clientX / innerWidth) * 2 - 1, -(ev.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObject(screen, false)[0];
    if (!hit?.uv) return { hit: false, id: null };
    const x = hit.uv.x * W, y = hit.uv.y * H;
    for (const b of btns()) if (Math.hypot(x - b.x, y - b.y) < b.r * 1.3) return { hit: true, id: b.id };
    return { hit: true, id: null };
  }

  draw();
  return {
    get active() { return active; },
    start() { active = true; draw(); if (videoMode) play(); },
    stop() { if (!active) return; active = false; hoverId = null; if (videoMode) vid().pause(); draw(); },
    // rê chuột: nút sáng lên. Trả về 'button' | 'screen' | null
    hover(ev, ray, camera) {
      const r = buttonAt(ev, ray, camera);
      if (r.id !== hoverId) { hoverId = r.id; draw(); }
      return r.id || (videoMode && r.hit) ? 'button' : r.hit ? 'screen' : null;
    },
    // bấm: true nếu bấm trúng màn hình iPad (đã xử lý)
    click(ev, ray, camera) {
      const r = buttonAt(ev, ray, camera);
      if (r.id === 'prev' || r.id === 'next') go(r.id === 'next' ? 1 : -1);
      else if (r.id?.startsWith('dot')) go(0, +r.id.slice(3));
      else if (r.id === 'mute') { muted = !muted; vid().muted = muted; draw(); }
      else if (videoMode && r.hit) toggle(); // nút ▶ hoặc bấm vào hình = phát / dừng
      return r.hit;
    },
  };
}
