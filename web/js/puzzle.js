// Mini game "Bí ẩn con mèo" (Notion: Web Content / 🐈 Bí ấn con mèo) – NHÁNH THỬ NGHIỆM, chưa gộp web chính.
//
//  Khay đồ (góc trái): đồ tìm được nằm ở đây – ảnh chụp từ model 3D (không phải icon phẳng).
//  Hộc TRÁI  = cabinet (desk_drawer_side): khoá. Chìa nằm trong folder đỏ "Private" ở Selected Works
//              (màn hình password: số trong Notebook là mồi nhử, bấm icon chìa khoá mới lấy được chìa).
//              Có chìa -> bấm cabinet là mở -> 3 hộp thức ăn vàng / đỏ / xanh -> bấm để cho vào khay.
//  Hộc PHẢI  = drawer (desk_drawer_1..3): kẹt. Tranh sketch trên bảng ghim: bấm con mèo -> mèo nằm gọn
//              vào hộc, bấm lần nữa -> hộc đóng -> hộc phải mở được -> mèo chui ra (js/cat.js).
//  Cho ăn    = bấm món trong khay: vàng 3 lần, đỏ 7 lần, xanh 6 lần (tờ giấy "3 7 6" kẹp trong Notebook).
//              Sai thứ tự -> mèo lắc đầu, đếm lại từ đầu. Đúng hết -> mèo ăn mừng (hoạt ảnh meme làm riêng).
// Thông số: PUZZLE trong config.js
import * as THREE from 'three';
import gsap from 'gsap';
import { PUZZLE } from './config.js';
import { sfx } from './sound.js';

const COLORS = { yellow: '#e2b53a', red: '#c9473c', green: '#5d9a4f' };
const FOODS = ['yellow', 'red', 'green'];

// matcap trung tính (sáng trên-trái, tối dần ra viền) – đồ vật trông có khối như model trên bàn
function matcap() {
  const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(46, 38, 4, 64, 64, 68);
  grd.addColorStop(0, '#ffffff'); grd.addColorStop(0.45, '#b9b3aa'); grd.addColorStop(1, '#2c2a2e');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const CAP = matcap();
const mat = (hex) => new THREE.MeshMatcapMaterial({ matcap: CAP, color: new THREE.Color(hex) });

// ---- đồ vật 3D (dùng cho cả cảnh lẫn ảnh trong khay). Model tạm – Chun thay model thật sau ----
function makeKey() {
  const g = new THREE.Group();
  const m = mat('#c99a3a');
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.085, 12, 28), m);
  bow.position.x = -0.62;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.05, 12), m);
  shaft.rotation.z = Math.PI / 2; shaft.position.x = 0.12;
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.1), m); t1.position.set(0.52, -0.13, 0);
  const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.1), m); t2.position.set(0.34, -0.09, 0);
  g.add(bow, shaft, t1, t2);
  return g;
}
function makeCan(color) {
  const g = new THREE.Group();
  const tin = mat('#c9ccd2');
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.36, 28), mat(COLORS[color]));
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.06, 28), tin); top.position.y = 0.2;
  const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.06, 28), tin); bot.position.y = -0.2;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.505, 0.505, 0.1, 28), mat('#f4ead5'));
  const tab = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 8, 18), tin);
  tab.rotation.x = Math.PI / 2; tab.position.set(0.18, 0.24, 0);
  g.add(body, top, bot, band, tab);
  return g;
}
const MAKE = { key: makeKey, yellow: () => makeCan('yellow'), red: () => makeCan('red'), green: () => makeCan('green') };

// chụp ảnh từng đồ vật bằng 1 renderer nhỏ riêng (nền trong suốt) -> ảnh cho khay đồ
function renderIcons() {
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setSize(160, 160, false);
  r.outputColorSpace = THREE.SRGBColorSpace;
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  const out = {};
  for (const id of Object.keys(MAKE)) {
    const s = new THREE.Scene();
    const o = MAKE[id]();
    if (id === 'key') o.rotation.set(0.5, -0.35, -0.5); else o.rotation.set(0.5, 0, 0.12);
    s.add(o);
    const box = new THREE.Box3().setFromObject(o);
    const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()).length();
    cam.position.set(c.x, c.y, c.z + size * 1.75);
    cam.lookAt(c);
    r.render(s, cam);
    out[id] = r.domElement.toDataURL('image/png');
  }
  r.dispose();
  return out;
}

export function createPuzzle({ room, camera, cat }) {
  const N = room.byName;
  const P = PUZZLE;
  const S = { keyFound: false, keyUsed: false, cabinetOpen: false, foods: new Set(), sketch: 0, drawerFree: false, count: 0, done: false };
  const icons = renderIcons();
  const snd = (k) => sfx.play(P.sounds[k] || k);
  // các vật đã tắt bởi một lần chạy dở trước đó (hot reload) – không cần

  // ---------- thông báo ngắn ----------
  const toast = Object.assign(document.createElement('div'), { className: 'pz-toast', role: 'status' });
  document.body.appendChild(toast);
  let toastT = 0;
  function say(text, ms = 2600) {
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => toast.classList.remove('show'), ms);
  }

  // ---------- khay đồ ----------
  const SLOTS = ['key', ...FOODS];
  const tray = Object.assign(document.createElement('div'), { className: 'pz-tray' });
  tray.setAttribute('aria-label', 'Found items');
  tray.innerHTML = SLOTS.map((id) => `<button type="button" class="pz-slot" data-item="${id}" aria-label="${id === 'key' ? 'Key' : `${id} cat food`}" disabled><img src="${icons[id]}" alt=""></button>`).join('');
  document.body.appendChild(tray);
  requestAnimationFrame(() => tray.classList.add('show')); // khay trống hiện sẵn: gợi ý "có gì đó để tìm"
  const slot = (id) => tray.querySelector(`[data-item="${id}"]`);
  const has = (id) => slot(id).classList.contains('on');

  function screenOf(obj) {
    const v = new THREE.Box3().setFromObject(obj).getCenter(new THREE.Vector3()).project(camera);
    return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight };
  }
  // ảnh bay từ chỗ tìm thấy vào khay (hoặc từ khay ra chỗ dùng)
  function fly(id, from, to, size = 64) {
    const img = Object.assign(document.createElement('img'), { src: icons[id], className: 'pz-fly', alt: '' });
    Object.assign(img.style, { left: `${from.x - size / 2}px`, top: `${from.y - size / 2}px`, width: `${size}px`, height: `${size}px` });
    document.body.appendChild(img);
    return new Promise((res) => gsap.to(img, { left: to.x - size / 2, top: to.y - size / 2, duration: 0.75, ease: 'power2.inOut',
      onComplete: () => { img.remove(); res(); } }));
  }
  const slotCenter = (id) => { const r = slot(id).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

  async function addItem(id, from) {
    if (has(id)) return;
    tray.classList.add('show');
    snd('pickup');
    await fly(id, from, slotCenter(id));
    const s = slot(id);
    s.classList.add('on'); s.disabled = false;
    gsap.fromTo(s, { scale: 1.25 }, { scale: 1, duration: 0.45, ease: 'back.out(3)' });
  }
  function removeItem(id) { const s = slot(id); s.classList.remove('on'); s.disabled = true; }

  // ---------- 3 hộp thức ăn trong cabinet (hộc trái) ----------
  const foodMeshes = FOODS.map((c, i) => {
    const o = makeCan(c);
    o.name = `PUZZLE_food_${c}`;
    o.scale.setScalar(P.food.scale);
    o.position.set(P.food.pos[0] + (i - 1) * P.food.gap, P.food.pos[1] + 0.2 * P.food.scale + 0.005, P.food.pos[2]);
    o.rotation.y = (i - 1) * 0.5;
    o.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.userData.baseColor = m.material.color.clone(); room.unbaked.push(m.material); } });
    room.root.add(o);
    N[o.name] = o;
    return o;
  });
  const foodOf = (o) => FOODS.find((c) => N[`PUZZLE_food_${c}`] === o);

  // ---------- tranh sketch trên bảng ghim ----------
  const sketchCanvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 768 });
  const sketchTex = new THREE.CanvasTexture(sketchCanvas);
  sketchTex.colorSpace = THREE.SRGBColorSpace;
  sketchTex.anisotropy = 4;
  const sketchImgs = (P.sketch.images || []).map((u) => { const i = new Image(); i.src = u; i.onload = drawSketch; return i; });
  const sm = new THREE.MeshBasicMaterial({ map: sketchTex });
  sm.userData.baseColor = sm.color.clone();
  room.unbaked.push(sm);
  const sketch = new THREE.Mesh(new THREE.PlaneGeometry(P.sketch.size[0], P.sketch.size[1]), sm);
  sketch.name = 'PUZZLE_sketch';
  sketch.position.set(...P.sketch.pos);
  sketch.rotation.z = P.sketch.tilt;
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), mat('#b8433a'));
  pin.material.userData.baseColor = pin.material.color.clone(); room.unbaked.push(pin.material);
  pin.position.set(0, P.sketch.size[1] / 2 - 0.04, 0.015);
  sketch.add(pin);
  room.root.add(sketch);
  N[sketch.name] = sketch;
  drawSketch();

  function drawSketch() {
    const g = sketchCanvas.getContext('2d');
    const img = sketchImgs[S.sketch];
    if (img?.complete && img.naturalWidth) { g.drawImage(img, 0, 0, 1024, 768); sketchTex.needsUpdate = true; return; }
    drawPencilSketch(g, S.sketch);
    sketchTex.needsUpdate = true;
  }
  const inRect = (uv, r) => uv && uv.x >= r[0] && uv.x <= r[2] && uv.y >= r[1] && uv.y <= r[3];

  // bấm vào tranh khi đang zoom sát: 0 = mèo chặn hộc -> 1 = mèo nằm gọn trong hộc -> 2 = hộc đóng
  function sketchClick(uv) {
    if (S.sketch === 0) {
      if (!inRect(uv, P.sketch.catArea)) return;
      S.sketch = 1; drawSketch(); snd('meow'); say('The cat curled up inside the drawer.');
    } else if (S.sketch === 1) {
      if (!inRect(uv, P.sketch.drawerArea)) return;
      S.sketch = 2; drawSketch(); snd('drawerClose');
      S.drawerFree = true;
      setTimeout(() => say('Something clicked in the desk…'), 400);
    }
  }

  // ---------- khoá ----------
  function wiggle(o, prop = 'x', amt = 0.03) {
    const k = { t: 0 }, base = o.position[prop];
    gsap.killTweensOf(k);
    gsap.to(k, { t: 1, duration: 0.45, ease: 'none', onUpdate: () => { o.position[prop] = base + Math.sin(k.t * Math.PI * 6) * amt * (1 - k.t); }, onComplete: () => { o.position[prop] = base; } });
  }
  // cabinet (hộc trái): trả về true nếu được mở / đóng
  async function canOpenCabinet(o) {
    if (S.cabinetOpen) return true;
    if (!has('key')) { wiggle(o); snd('locked'); say(S.keyFound ? 'Locked.' : 'Locked. There must be a key somewhere…'); return false; }
    removeItem('key');
    await fly('key', slotCenter('key'), screenOf(o));
    S.keyUsed = true; S.cabinetOpen = true;
    snd('unlock');
    return true;
  }
  // drawer (hộc phải): kẹt cho tới khi giải tranh sketch
  function canOpenDrawer(o) {
    if (S.drawerFree) return true;
    wiggle(o, 'z', 0.04); snd('locked');
    say("It won't budge. Something seems to be in the way.");
    return false;
  }

  // ---------- cho ăn: vàng 3, đỏ 7, xanh 6 ----------
  const ORDER = P.feedOrder.flatMap(([c, n]) => Array(n).fill(c));
  async function feed(color) {
    if (S.done) { cat?.treat?.(); return; }
    if (!cat || !cat.isOut) { say('Someone hungry might like this…'); return; }
    await fly(color, slotCenter(color), screenOf(cat.root), 48);
    cat.treat();
    if (ORDER[S.count] === color) {
      S.count++;
      if (S.count === ORDER.length) { S.done = true; setTimeout(() => cat.celebrate(), 900); }
    } else {
      S.count = ORDER[0] === color ? 1 : 0; // món sai -> đếm lại (món đầu đúng thì tính là lần 1)
      setTimeout(() => cat.refuse(), 700);
    }
  }

  tray.addEventListener('click', (e) => {
    const b = e.target.closest('.pz-slot.on');
    if (!b) return;
    const id = b.dataset.item;
    if (id === 'key') { say('A small brass key. Which lock is it for?'); return; }
    feed(id);
  });

  // chìa khoá lấy từ màn hình password (screens/desktop.js phát sự kiện 'puzzle:key')
  addEventListener('puzzle:key', (e) => { S.keyFound = true; addItem('key', e.detail || { x: innerWidth / 2, y: innerHeight / 2 }); });

  return {
    sketch,
    canOpenCabinet,
    canOpenDrawer,
    sketchClick,
    // bấm hộp thức ăn trong cabinet -> vào khay
    takeFood(o) {
      const c = foodOf(o);
      if (!c || !o.visible) return;
      o.visible = false;
      addItem(c, screenOf(o));
    },
    isFood: (o) => !!foodOf(o),
    get state() { return { ...S, foods: [...FOODS].filter(has), count: S.count, total: ORDER.length }; },
    reset() { location.reload(); },
  };
}

// ---------- tranh sketch tạm (nét chì vẽ bằng code) – thay bằng tranh của Chun: PUZZLE.sketch.images ----------
function drawPencilSketch(g, stage) {
  const W = 1024, H = 768;
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  g.fillStyle = '#f2ead9'; g.fillRect(0, 0, W, H);
  // vân giấy
  g.globalAlpha = 0.05; g.fillStyle = '#7a6a52';
  for (let i = 0; i < 900; i++) g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 1);
  g.globalAlpha = 1;
  g.lineCap = 'round'; g.lineJoin = 'round';
  // nét chì: vẽ 2 lần lệch nhẹ
  const line = (pts, w = 2.2, a = 0.75, close = false) => {
    for (let k = 0; k < 2; k++) {
      g.strokeStyle = `rgba(58,50,44,${a * (k ? 0.5 : 1)})`; g.lineWidth = w * (k ? 0.7 : 1);
      g.beginPath();
      pts.forEach(([x, y], i) => { const jx = x + (rnd() - 0.5) * 3, jy = y + (rnd() - 0.5) * 3; i ? g.lineTo(jx, jy) : g.moveTo(jx, jy); });
      if (close) g.closePath();
      g.stroke();
    }
  };
  const ell = (cx, cy, rx, ry, rot = 0, w = 2.2) => {
    const pts = [];
    for (let i = 0; i <= 40; i++) { const t = (i / 40) * Math.PI * 2; const x = Math.cos(t) * rx, y = Math.sin(t) * ry;
      pts.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]); }
    line(pts, w);
  };
  const hatch = (x0, y0, x1, y1, n = 14) => { for (let i = 0; i < n; i++) { const t = i / n; line([[x0 + (x1 - x0) * t, y0], [x0 + (x1 - x0) * t - 30, y1]], 1, 0.25); } };

  // bàn nhìn chếch từ trên: mặt bàn (hình bình hành) + chân trái + khối hộc phải
  line([[150, 210], [760, 150], [900, 260], [290, 330]], 2.6, 0.8, true);          // mặt bàn
  line([[290, 330], [290, 360], [900, 290], [900, 260]], 2);                     // cạnh dày mặt bàn
  line([[300, 360], [300, 640]], 2.4); line([[160, 230], [160, 520]], 1.6, 0.5);  // chân trái
  line([[640, 318], [640, 640], [900, 600], [900, 290]], 2.4);                   // khối hộc phải (mặt trước)
  line([[900, 290], [960, 330], [960, 640], [900, 600]], 2);                      // mặt bên
  // 3 ngăn kéo
  const drawerY = [[330, 430], [440, 530], [540, 630]];
  drawerY.forEach(([a, b], i) => {
    if (i === 0 && stage < 2) return; // hộc trên đang mở -> vẽ riêng bên dưới
    line([[652, a + 6], [652, b - 6], [888, b - 30], [888, a - 20]], 1.8, 0.7, true);
    line([[750, (a + b) / 2 - 8], [790, (a + b) / 2 - 12]], 3, 0.8); // tay nắm
  });
  hatch(905, 320, 955, 620, 10);
  if (stage < 2) {
    // hộc trên kéo ra phía trước
    line([[600, 360], [600, 450], [850, 420], [850, 330]], 2.2, 0.85, true);      // mặt trước hộc
    line([[600, 360], [652, 336], [888, 310], [850, 330]], 1.8, 0.7);              // miệng hộc
    line([[700, 400], [745, 395]], 3, 0.8);
    hatch(612, 368, 840, 440, 8);
  }
  if (stage === 0) {
    // mèo nằm dưới chân hộc, duỗi chân trước chặn hộc
    ell(520, 600, 120, 48, -0.08, 2.4);                     // thân
    ell(395, 575, 46, 40, 0, 2.4);                          // đầu
    line([[365, 548], [372, 512], [392, 540]], 2.2);        // tai trái
    line([[405, 538], [428, 508], [432, 548]], 2.2);        // tai phải
    line([[380, 580], [388, 585]], 2); line([[402, 580], [410, 585]], 2); // mắt nhắm
    line([[560, 560], [600, 500], [628, 452]], 3, 0.85);    // chân duỗi lên chặn hộc
    ell(632, 446, 14, 10, -0.6, 2.2);                       // bàn chân
    line([[636, 610], [700, 640], [760, 620], [780, 590]], 2.6); // đuôi
  } else if (stage === 1) {
    // mèo cuộn tròn trong hộc: chỉ thấy đầu + tai + đuôi
    ell(735, 352, 38, 24, -0.1, 2.2);
    line([[712, 340], [718, 312], [734, 334]], 2.2); line([[742, 332], [758, 306], [764, 340]], 2.2);
    line([[722, 354], [730, 358]], 2); line([[744, 352], [752, 356]], 2);
    line([[770, 360], [810, 350], [830, 336]], 2.4);
  } else {
    g.font = 'italic 44px Georgia, serif'; g.fillStyle = 'rgba(58,50,44,.7)';
    g.fillText('z z z', 820, 300);
  }
  g.font = 'italic 30px Georgia, serif'; g.fillStyle = 'rgba(58,50,44,.55)';
  g.fillText('desk — concept', 60, 720);
}
