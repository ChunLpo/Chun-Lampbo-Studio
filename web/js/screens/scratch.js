// Tablet Wacom: giao diện Photoshop đơn giản vẽ thẳng lên màn hình bảng vẽ.
//  - Tab trên cùng (Art 1 / Art 2 / Art 3) bấm được ngay trên bảng; mỗi tab nhớ phần đã tẩy.
//  - Vùng tranh: lớp SKETCH phủ trên, cọ airbrush tròn mềm tẩy sketch để lộ FINAL bên dưới.
//  - Thanh công cụ trái, thanh tuỳ chọn trên, bảng Color + Layers bên phải chỉ là giả lập (trừ nút "Reset").
// Ảnh: TABLET.arts trong config.js – { name, sketch, final }. Chưa có sketch -> tự tạo bản phác (xám, nét) từ final.
import * as THREE from 'three';
import { TABLET } from '../config.js';
import { sfx } from '../sound.js';

// màu giao diện Photoshop (theme tối)
// (đậm hơn Photoshop thật vì màn hình 3D còn bị chiếu sáng + tone map làm nhạt đi)
const C = { bg: '#2a2a2a', bar: '#191919', bar2: '#222222', panel: '#1f1f1f', line: '#0e0e0e', text: '#d6d6d6', dim: '#8c8c8c', acc: '#31a8ff', canvas: '#141414' };
const BEZEL = '#0b0b0b';   // màu viền bảng vẽ (lấp 4 góc bo)
const RADIUS = 34;         // bo góc giao diện (px trên texture)
const FONT = '"Segoe UI", Montserrat, Arial, sans-serif';

export function createScratch(areaMesh) {
  // tỉ lệ khung = tỉ lệ mặt bảng vẽ (2 cạnh lớn nhất của lưới)
  areaMesh.geometry.computeBoundingBox();
  const s = areaMesh.geometry.boundingBox.getSize(new THREE.Vector3()).toArray().sort((a, b) => b - a);
  const W = 1600, H = Math.round(W / (s[0] / s[1]));
  const out = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = out.getContext('2d');
  const tex = new THREE.CanvasTexture(out);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 8;
  areaMesh.material.map = tex; // giao diện Photoshop thay hẳn hình chờ
  areaMesh.material.needsUpdate = true;
  let active = false, cur = 0, last = null;

  // ---- bố cục (px trên texture) ----
  // thanh phụ gọn lại, tab to (dễ bấm) -> vùng tranh lớn nhất có thể
  const L = { menu: 26, opts: 30, tabs: 66, tool: 44, right: 210, status: 30 };
  const top = L.menu + L.opts + L.tabs;
  const view = { x: L.tool, y: top, w: W - L.tool - L.right, h: H - top - L.status }; // vùng làm việc
  const tabRects = [];
  let resetRect = null;
  let hoverId = null; // 'tab0' | 'tab1' | ... | 'reset' – nút đang rê chuột
  let art = { x: 0, y: 0, w: 1, h: 1 }; // vùng tranh: tỉ lệ cố định TABLET.ratio, tràn hết bề ngang

  // ---- tranh: final + lớp sketch (canvas riêng, độ phân giải theo khung tranh) ----
  const AW = 1400;
  const tabs = TABLET.arts.map((a) => {
    const t = { ...a, final: new Image(), sketch: null, cover: document.createElement('canvas'), ready: false, dirty: true };
    t.final.src = a.final || a.image;
    // luôn vẽ (kể cả khi nhìn từ xa) – bảng vẽ hiện đúng giao diện như lúc bấm vào, không có hình chờ
    t.final.onload = () => { t.dirty = true; if (t === tabs[cur]) draw(); };
    if (a.sketch) { t.sketch = new Image(); t.sketch.src = a.sketch; t.sketch.onload = () => { t.dirty = true; if (t === tabs[cur]) draw(); }; }
    return t;
  });

  // khung tranh cố định TABLET.ratio (12:9), ảnh khác tỉ lệ thì cắt bớt (cover) – tràn hết bề ngang vùng làm việc
  const ratioOf = () => TABLET.ratio;
  function layoutArt() {
    const r = TABLET.ratio;
    let w = view.w, h = w / r;
    if (h > view.h) { h = view.h; w = h * r; }
    art = { x: Math.round(view.x + (view.w - w) / 2), y: Math.round(view.y + (view.h - h) / 2), w: Math.round(w), h: Math.round(h) };
  }
  // vẽ ảnh lấp kín khung (cắt phần thừa), giống object-fit: cover
  function drawCover(ctx, img, x, y, w, h) {
    const ir = img.naturalWidth / img.naturalHeight, r = w / h;
    let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
    if (ir > r) { sw = sh * r; sx = (img.naturalWidth - sw) / 2; } else { sh = sw / r; sy = (img.naturalHeight - sh) / 2; }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  // lớp sketch: ảnh sketch của Chun, hoặc tạm tạo từ final (xám + tương phản + giấy)
  function resetCover(t = tabs[cur]) {
    const r = ratioOf(t);
    t.cover.width = AW; t.cover.height = Math.round(AW / r);
    const c = t.cover.getContext('2d'), cw = t.cover.width, ch = t.cover.height;
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#f3efe6'; c.fillRect(0, 0, cw, ch);
    if (t.sketch?.naturalWidth) drawCover(c, t.sketch, 0, 0, cw, ch);
    else if (t.final.naturalWidth) {
      c.filter = 'grayscale(1) contrast(1.6) brightness(1.35)';
      c.globalAlpha = 0.55; drawCover(c, t.final, 0, 0, cw, ch);
      c.filter = 'none'; c.globalAlpha = 1;
    }
    // chữ "Draw to reveal" ở giữa (nằm trên lớp sketch -> tẩy là mất luôn)
    const fs = Math.round(cw * 0.045);
    c.font = `600 ${fs}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const tw = c.measureText('Draw to reveal').width;
    c.fillStyle = 'rgba(255,255,255,.75)';
    c.beginPath(); c.roundRect(cw / 2 - tw / 2 - fs * 0.8, ch / 2 - fs * 0.95, tw + fs * 1.6, fs * 1.9, fs * 0.95); c.fill();
    c.fillStyle = 'rgba(40,40,40,.85)'; c.fillText('Draw to reveal', cw / 2, ch / 2 + 1);
    t.ready = true; t.dirty = false;
    draw();
  }

  // ---- vẽ giao diện ----
  const txt = (s, x, y, { size = 15, color = C.text, weight = 400, align = 'left' } = {}) => {
    g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y);
  };
  const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };

  function draw() {
    const t = tabs[cur];
    if (!t.ready || t.dirty) { if (t.final.complete) return resetCover(t); }
    layoutArt(t);
    rect(0, 0, W, H, C.bg);
    // thanh menu (chỉ trang trí – nhỏ, mờ)
    rect(0, 0, W, L.menu, C.bar);
    g.fillStyle = '#001e36'; g.fillRect(8, 4, 20, 18); txt('Ps', 18, 13, { size: 12, color: C.acc, weight: 700, align: 'center' });
    ['File', 'Edit', 'Image', 'Layer', 'Type', 'Select', 'Filter', 'View', 'Window', 'Help'].forEach((m, i) => txt(m, 42 + i * 52, 13, { size: 13, color: C.dim }));
    // thanh tuỳ chọn cọ (trang trí)
    rect(0, L.menu, W, L.opts, C.bar2);
    g.strokeStyle = C.dim; g.lineWidth = 2; g.beginPath(); g.arc(24, L.menu + 15, 7, 0, Math.PI * 2); g.stroke();
    txt(`Soft Round  ${TABLET.brush * 2} px     Mode: Erase     Opacity: 100%     Flow: 100%`, 42, L.menu + 15, { size: 13, color: C.dim });
    // tab tài liệu – TO, bấm được, sáng lên khi rê chuột
    const ty = L.menu + L.opts;
    rect(0, ty, W, L.tabs, C.bar);
    tabRects.length = 0;
    let tx = L.tool + 6;
    tabs.forEach((a, i) => {
      const on = i === cur, hov = hoverId === 'tab' + i;
      g.font = `${on ? 700 : 600} 24px ${FONT}`;
      const w = Math.round(g.measureText(`${a.name}.psd`).width) + 70, y0 = ty + 8, h0 = L.tabs - 8; // tab rộng theo tên
      g.save();
      if (hov && !on) { g.shadowColor = 'rgba(49,168,255,.55)'; g.shadowBlur = 16; }
      g.fillStyle = on ? '#5d5d5d' : hov ? '#4f4f4f' : C.bar2;
      g.beginPath(); g.roundRect(tx, y0 - (hov && !on ? 3 : 0), w, h0 + (hov && !on ? 3 : 0), [10, 10, 0, 0]); g.fill();
      g.restore();
      if (on) rect(tx, ty + L.tabs - 5, w, 5, C.acc);
      g.fillStyle = on ? C.acc : hov ? '#9fd4ff' : '#777';
      g.beginPath(); g.arc(tx + 26, y0 + h0 / 2, 7, 0, Math.PI * 2); g.fill();
      txt(`${a.name}.psd`, tx + 44, y0 + h0 / 2, { size: 24, color: on || hov ? '#fff' : '#bdbdbd', weight: on ? 700 : 600 });
      tabRects.push({ x: tx, y: ty, w, h: L.tabs, i });
      tx += w + 8;
    });
    // thanh công cụ trái (trang trí)
    rect(0, top, L.tool, H - top, C.bar2);
    rect(L.tool - 1, top, 1, H - top, C.line);
    const tools = ['▸', '⬚', '◌', '✂', '⌖', '✎', '⌫', '▦', '◐', 'T', '✋', '⌕'];
    tools.forEach((s, i) => {
      const y = top + 10 + i * 38;
      if (s === '⌫') rect(6, y - 2, L.tool - 12, 32, '#505050'); // tẩy đang chọn
      txt(s, L.tool / 2, y + 14, { size: 17, color: s === '⌫' ? '#fff' : C.dim, align: 'center' });
    });
    const sy = top + 10 + tools.length * 38 + 10;
    rect(16, sy + 12, 20, 20, '#ffffff'); rect(8, sy, 20, 20, '#2b2b2b'); g.strokeStyle = '#999'; g.strokeRect(8, sy, 20, 20);
    // vùng làm việc + tranh (tràn bề ngang)
    rect(view.x, view.y, view.w, view.h, C.canvas);
    rect(art.x, art.y, art.w, art.h, '#fff');
    if (t.final.naturalWidth) drawCover(g, t.final, art.x, art.y, art.w, art.h);
    g.drawImage(t.cover, art.x, art.y, art.w, art.h);
    // bảng bên phải: Color + Layers (trang trí) + nút Reset
    const rx = W - L.right;
    rect(rx, top, L.right, H - top, C.panel);
    rect(rx, top, 1, H - top, C.line);
    rect(rx, top, L.right, 28, C.bar2); txt('Color', rx + 12, top + 14, { size: 13, color: '#ddd', weight: 600 }); txt('Swatches', rx + 66, top + 14, { size: 13, color: C.dim });
    const cy = top + 38, cw = L.right - 52, chh = 120;
    const gs = g.createLinearGradient(rx + 12, 0, rx + 12 + cw, 0); gs.addColorStop(0, '#fff'); gs.addColorStop(1, '#e8a33c');
    g.fillStyle = gs; g.fillRect(rx + 12, cy, cw, chh);
    const gv = g.createLinearGradient(0, cy, 0, cy + chh); gv.addColorStop(0, 'rgba(0,0,0,0)'); gv.addColorStop(1, '#000');
    g.fillStyle = gv; g.fillRect(rx + 12, cy, cw, chh);
    const gh = g.createLinearGradient(0, cy, 0, cy + chh);
    ['#f00', '#ff0', '#0f0', '#0ff', '#00f', '#f0f', '#f00'].forEach((c, i, a) => gh.addColorStop(i / (a.length - 1), c));
    g.fillStyle = gh; g.fillRect(rx + 20 + cw, cy, 16, chh);
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(rx + 12 + cw * 0.7, cy + chh * 0.3, 6, 0, Math.PI * 2); g.stroke();
    const sw = ['#2e2a26', '#f4ead5', '#e8b85c', '#d99a9a', '#9db69a', '#7fa3c9', '#b9a3d0'];
    sw.forEach((c, i) => rect(rx + 12 + i * 27, cy + chh + 10, 23, 20, c));
    const ly = cy + chh + 42;
    rect(rx, ly, L.right, 28, C.bar2); txt('Layers', rx + 12, ly + 14, { size: 13, color: '#ddd', weight: 600 });
    [['Sketch', true], ['Final', false], ['Background', false]].forEach(([n, sel], i) => {
      const y = ly + 32 + i * 44;
      rect(rx + 1, y, L.right - 2, 42, sel ? '#4b4b4b' : C.panel);
      rect(rx + 1, y + 42, L.right - 2, 1, C.line);
      const th = { x: rx + 12, y: y + 6, w: 44, h: 30 };
      rect(th.x, th.y, th.w, th.h, '#fff');
      if (n === 'Final' && t.final.naturalWidth) drawCover(g, t.final, th.x, th.y, th.w, th.h);
      if (n === 'Sketch') g.drawImage(t.cover, th.x, th.y, th.w, th.h);
      txt(n, rx + 66, y + 21, { size: 14, color: sel ? '#fff' : C.dim });
    });
    // nút Reset – TO, màu xanh Photoshop, nổi lên khi rê chuột
    const by = ly + 32 + 3 * 44 + 22;
    const hov = hoverId === 'reset';
    resetRect = { x: rx + 12, y: by, w: L.right - 24, h: 76 };
    g.save();
    g.shadowColor = hov ? 'rgba(49,168,255,.8)' : 'rgba(0,0,0,.4)'; g.shadowBlur = hov ? 22 : 8; g.shadowOffsetY = hov ? 0 : 3;
    g.fillStyle = hov ? '#5bbaff' : C.acc;
    g.beginPath(); g.roundRect(resetRect.x, resetRect.y - (hov ? 3 : 0), resetRect.w, resetRect.h, 12); g.fill();
    g.restore();
    txt('↺ Reset', rx + L.right / 2, by + 28 - (hov ? 3 : 0), { size: 26, color: '#fff', weight: 700, align: 'center' });
    txt('cover the sketch again', rx + L.right / 2, by + 56 - (hov ? 3 : 0), { size: 13, color: '#e6f4ff', align: 'center' });
    // thanh trạng thái dưới đáy (viền dưới của Photoshop)
    rect(0, H - L.status, W, L.status, C.bar);
    rect(0, H - L.status, W, 1, C.line);
    txt(`100%      ${t.name}.psd      Soft Round ${TABLET.brush * 2}px`, RADIUS + 10, H - L.status / 2, { size: 13, color: C.dim });
    // bo 4 góc: lấp phần ngoài góc bằng màu viền bảng vẽ
    g.fillStyle = BEZEL;
    g.beginPath(); g.rect(0, 0, W, H); g.roundRect(0, 0, W, H, RADIUS); g.fill('evenodd');
    tex.needsUpdate = true;
  }

  // ---- tẩy (airbrush tròn mềm) trên lớp sketch ----
  function dab(x, y) {
    const t = tabs[cur], c = t.cover.getContext('2d');
    const r = TABLET.brush * (t.cover.width / art.w); // bán kính cọ (px giao diện) -> px lớp sketch
    const gr = c.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.45, 'rgba(0,0,0,.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.globalCompositeOperation = 'source-over';
  }
  function stroke(px, py) {
    const t = tabs[cur];
    const x = (px - art.x) / art.w * t.cover.width, y = (py - art.y) / art.h * t.cover.height;
    if (last) {
      const d = Math.hypot(x - last[0], y - last[1]), step = TABLET.brush * 0.5 * (t.cover.width / art.w), n = Math.max(1, Math.ceil(d / step));
      for (let i = 1; i <= n; i++) dab(last[0] + (x - last[0]) * i / n, last[1] + (y - last[1]) * i / n);
    } else dab(x, y);
    last = [x, y];
    draw();
  }
  const inside = (r, x, y) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  addEventListener('pointerup', () => { last = null; });

  const mouse = new THREE.Vector2();
  return {
    get active() { return active; },
    start() { active = true; draw(); },
    stop() { if (!active) return; active = false; last = null; if (hoverId) { hoverId = null; draw(); } },
    // rê chuột (không nhấn): nút tab / Reset sáng lên. Trả về true khi đang ở trên nút (đổi con trỏ thành bàn tay)
    hover(ev, ray, camera) {
      mouse.set((ev.clientX / innerWidth) * 2 - 1, -(ev.clientY / innerHeight) * 2 + 1);
      ray.setFromCamera(mouse, camera);
      const hit = ray.intersectObject(areaMesh, false)[0];
      let id = null, onArt = false;
      if (hit?.uv) {
        const x = hit.uv.x * W, y = hit.uv.y * H;
        const tb = tabRects.find((r) => inside(r, x, y));
        id = tb ? 'tab' + tb.i : inside(resetRect, x, y) ? 'reset' : null;
        onArt = !id && inside(art, x, y);
      }
      if (id !== hoverId) { hoverId = id; draw(); }
      if (id) return 'button';
      if (!onArt) return null;
      // bán kính cọ trên màn hình (px): đổi bán kính trên texture -> thế giới -> chiếu lên màn hình
      const worldR = TABLET.brush / W * s[0] * areaMesh.getWorldScale(new THREE.Vector3()).x;
      const a = hit.point.clone().project(camera);
      const b = hit.point.clone().add(new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion).multiplyScalar(worldR)).project(camera);
      return Math.max(6, Math.abs(b.x - a.x) * innerWidth / 2);
    },
    // down = true khi vừa nhấn chuột: bấm tab / nút Reset; còn lại = vẽ trong vùng tranh
    paintFromEvent(ev, ray, camera, down = false) {
      mouse.set((ev.clientX / innerWidth) * 2 - 1, -(ev.clientY / innerHeight) * 2 + 1);
      ray.setFromCamera(mouse, camera);
      const hit = ray.intersectObject(areaMesh, false)[0];
      if (!hit?.uv) { last = null; return; }
      const x = hit.uv.x * W, y = hit.uv.y * H;
      if (down) {
        const tb = tabRects.find((r) => inside(r, x, y));
        if (tb) { if (cur !== tb.i) sfx.play('mouse_click'); cur = tb.i; last = null; return draw(); }
        if (inside(resetRect, x, y)) { last = null; sfx.play('paper_cover'); return resetCover(); }
      }
      if (inside(art, x, y)) stroke(x, y); else last = null;
    },
  };
}
