// iPad: xem tranh. Vẽ thẳng lên màn hình iPad (canvas -> texture), luôn hiện tranh (kể cả khi nhìn từ xa).
//  - Khi đang zoom vào iPad: nút ‹ › hai bên + chấm trang ở dưới; bấm nút / phím ← → để chuyển tranh.
//  - Tranh giữ nguyên tỉ lệ (không cắt), phần trống lấp bằng chính tranh đó làm mờ + tối.
// Ảnh: IPAD.images trong config.js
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

  const imgs = IPAD.images.map((src) => { const im = new Image(); im.onload = () => draw(); im.src = src; return im; });
  let cur = 0, prev = -1, fade = 1, active = false, hoverId = null, raf = 0;
  const R = Math.round(H * 0.075);                       // bán kính nút tròn
  const btn = {
    prev: { x: R * 1.5, y: H / 2 },
    next: { x: W - R * 1.5, y: H / 2 },
  };

  function drawArt(im, alpha) {
    if (!im?.naturalWidth) return;
    g.globalAlpha = alpha;
    // nền: tranh phủ kín + mờ + tối
    const ir = im.naturalWidth / im.naturalHeight;
    let cw = W, ch = W / ir; if (ch < H) { ch = H; cw = H * ir; }
    g.filter = 'blur(28px)';
    g.drawImage(im, (W - cw) / 2, (H - ch) / 2, cw, ch);
    g.filter = 'none';
    g.fillStyle = 'rgba(8,8,10,.55)'; g.fillRect(0, 0, W, H);
    // tranh: giữ tỉ lệ, vừa khung
    let w = W, h = W / ir; if (h > H) { h = H; w = H * ir; }
    g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
    g.globalAlpha = 1;
  }

  function arrow(b, dir, hov) {
    g.save();
    g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 18;
    g.fillStyle = hov ? 'rgba(255,255,255,.92)' : 'rgba(20,20,24,.45)';
    g.beginPath(); g.arc(b.x, b.y, R * (hov ? 1.08 : 1), 0, Math.PI * 2); g.fill();
    g.restore();
    g.strokeStyle = hov ? '#1b1b1f' : 'rgba(255,255,255,.95)';
    g.lineWidth = R * 0.16; g.lineCap = 'round'; g.lineJoin = 'round';
    const s = R * 0.32;
    g.beginPath();
    g.moveTo(b.x - dir * s * 0.5 + dir * s * 0.1, b.y - s); g.lineTo(b.x + dir * s * 0.5 + dir * s * 0.1, b.y); g.lineTo(b.x - dir * s * 0.5 + dir * s * 0.1, b.y + s);
    g.stroke();
  }

  function draw() {
    g.fillStyle = '#0c0c0e'; g.fillRect(0, 0, W, H);
    if (fade < 1 && prev >= 0) drawArt(imgs[prev], 1);
    drawArt(imgs[cur], fade);
    if (active && imgs.length > 1) {
      arrow(btn.prev, -1, hoverId === 'prev');
      arrow(btn.next, 1, hoverId === 'next');
      // chấm trang
      const n = imgs.length, gap = R * 0.42, y = H - R * 0.7;
      g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 8;
      for (let i = 0; i < n; i++) {
        g.fillStyle = i === cur ? '#fff' : 'rgba(255,255,255,.45)';
        g.beginPath(); g.arc(W / 2 + (i - (n - 1) / 2) * gap, y, i === cur ? R * 0.11 : R * 0.08, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    }
    tex.needsUpdate = true;
  }

  function go(step) {
    if (imgs.length < 2) return;
    prev = cur; cur = (cur + step + imgs.length) % imgs.length; fade = 0;
    sfx.play('mouse_click');
    cancelAnimationFrame(raf);
    const t0 = performance.now();
    const tick = (t) => { fade = Math.min(1, (t - t0) / 350); draw(); if (fade < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
  }

  const onKey = (e) => {
    if (!active) return;
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'ArrowRight') go(1);
  };
  addEventListener('keydown', onKey);

  const mouse = new THREE.Vector2();
  function buttonAt(ev, ray, camera) {
    mouse.set((ev.clientX / innerWidth) * 2 - 1, -(ev.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObject(screen, false)[0];
    if (!hit?.uv) return { hit: false, id: null };
    const x = hit.uv.x * W, y = hit.uv.y * H;
    for (const id of ['prev', 'next']) if (Math.hypot(x - btn[id].x, y - btn[id].y) < R * 1.3) return { hit: true, id };
    return { hit: true, id: null };
  }

  draw();
  return {
    get active() { return active; },
    start() { active = true; draw(); },
    stop() { if (!active) return; active = false; hoverId = null; draw(); },
    // rê chuột: nút sáng lên. Trả về 'button' | 'screen' | null
    hover(ev, ray, camera) {
      const r = buttonAt(ev, ray, camera);
      if (r.id !== hoverId) { hoverId = r.id; draw(); }
      return r.id ? 'button' : r.hit ? 'screen' : null;
    },
    // bấm: true nếu bấm trúng màn hình iPad (đã xử lý)
    click(ev, ray, camera) {
      const r = buttonAt(ev, ray, camera);
      if (r.id) go(r.id === 'next' ? 1 : -1);
      return r.hit;
    },
  };
}
