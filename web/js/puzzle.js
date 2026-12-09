// Mini game "Bí ẩn con mèo" (Notion: Web Content / 🐈 Bí ấn con mèo) – NHÁNH THỬ NGHIỆM, chưa gộp web chính.
//
//  Khay đồ (góc trái): đồ tìm được nằm ở đây – ảnh chụp từ model 3D (không phải icon phẳng).
//  Hộc TRÁI  = cabinet (desk_drawer_side): khoá. Chìa nằm trong mục "Private" (thanh ứng dụng trên máy tính)
//              (màn hình password: số trong Notebook là mồi nhử, bấm icon chìa khoá mới lấy được chìa).
//              Có chìa -> bấm cabinet là mở -> 3 hộp thức ăn vàng / đỏ / xanh -> bấm để cho vào khay.
//  Hộc PHẢI  = drawer (desk_drawer_1..3): kẹt. Tranh sketch trên bảng ghim: bấm con mèo -> mèo nằm gọn
//              vào hộc, bấm lần nữa -> hộc đóng -> hộc phải mở được -> mèo chui ra (js/cat.js).
//  Cho ăn    = bấm món trong khay theo PUZZLE.feedOrder (hiện: vàng 2, đỏ 1, xanh 3 – tờ giấy "2 1 3" trong Notebook).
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

  // ---------- tranh sketch trên bảng ghim (ảnh của Chun: <CLOUD>/refs/pin) ----------
  // Bỏ hẳn nhóm giấy trên-phải của bảng (PUZZLE.sketch.replace) và thay bằng 1 tấm phẳng cùng chỗ:
  // nền background.png (các tờ giấy + tấm ảnh trống) + nét sketch từng bước (steps) vẽ chồng (multiply) lên tấm ảnh.
  // Chỉ bấm được vào con mèo / cái hộc trong tranh (catArea / drawerArea – px trên background).
  const SK = P.sketch;
  const old = N[SK.replace];
  const ob = old ? new THREE.Box3().setFromObject(old) : null;
  if (old) { old.parent.remove(old); delete N[SK.replace]; } // gỡ hẳn khỏi cảnh (vật ẩn vẫn bị tia bấm trúng)
  const [BW, BH] = SK.bgSize;
  const sketchCanvas = Object.assign(document.createElement('canvas'), { width: BW, height: BH });
  const sketchTex = new THREE.CanvasTexture(sketchCanvas);
  sketchTex.colorSpace = THREE.SRGBColorSpace;
  sketchTex.anisotropy = 4;
  const sm = new THREE.MeshBasicMaterial({ map: sketchTex, transparent: true, alphaTest: 0.02, depthWrite: false });
  sm.userData.baseColor = sm.color.clone();
  room.unbaked.push(sm); // ngày / đêm nhuộm như vật không bake
  const w = ob ? ob.max.x - ob.min.x : 1.08, h = w * BH / BW;
  const sketch = new THREE.Mesh(new THREE.PlaneGeometry(w, h), sm);
  sketch.name = 'PUZZLE_sketch';
  if (ob) sketch.position.set((ob.min.x + ob.max.x) / 2, (ob.min.y + ob.max.y) / 2, ob.max.z - 0.012);
  else sketch.position.set(-1.36, 5.27, -1.17);
  sketch.renderOrder = 3;
  room.root.add(sketch);
  N[sketch.name] = sketch;
  const load = (u) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = u; });
  let bgImg = null, stepImgs = [];
  Promise.all([load(SK.background), ...SK.steps.map(load)]).then(([bg, ...st]) => { bgImg = bg; stepImgs = st; drawSketch(); });

  function drawSketch() {
    const g = sketchCanvas.getContext('2d');
    g.clearRect(0, 0, BW, BH);
    if (bgImg) g.drawImage(bgImg, 0, 0, BW, BH);
    const st = stepImgs[S.sketch];
    if (st) {
      g.globalCompositeOperation = 'multiply'; // nét chì "ăn" vào tấm ảnh như vẽ trên giấy
      g.drawImage(st, SK.at[0], SK.at[1]);
      g.globalCompositeOperation = 'source-over';
    }
    sketchTex.needsUpdate = true;
  }
  // vùng px trên background -> uv của tấm phẳng (v tính từ dưới lên)
  const inArea = (uv, r) => { if (!uv) return false; const x = uv.x * BW, y = (1 - uv.y) * BH; return x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]; };

  // bấm vào tranh khi đang zoom sát (đúng thứ tự ảnh 1 -> 4):
  //   1 mèo ngủ trên bàn --bấm mèo--> 2 mèo cau mặt --bấm mèo--> 3 mèo chui xuống hộc --bấm hộc--> 4 hộc đóng (mở khoá hộc phải)
  function sketchClick(uv) {
    if (S.sketch <= 1) {
      if (!inArea(uv, SK.catArea)) return;
      S.sketch++; drawSketch(); snd('sketchCat');
      say(S.sketch === 1 ? 'Hmph. Somebody does not like being poked.' : 'The cat crawled down into the drawer.');
    } else if (S.sketch === 2) {
      if (!inArea(uv, SK.drawerArea)) return;
      S.sketch = 3; drawSketch(); snd('sketchDrawer');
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
    // chuột đang ở trên chỗ bấm được của bước hiện tại (mèo ở bước 1–2, hộc ở bước 3)?
    sketchHot: (uv) => (S.sketch <= 1 ? inArea(uv, SK.catArea) : S.sketch === 2 ? inArea(uv, SK.drawerArea) : false),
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
