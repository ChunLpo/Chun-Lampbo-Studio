// Tương tác: rê chuột (sáng lên + chữ gợi ý), click từng loại vật.
// Mỗi vật = 1 mục trong ITEMS; thêm/bớt tương tác chỉ cần sửa danh sách này.
import * as THREE from 'three';
import gsap from 'gsap';
import { OBJECTS, PROJECTS, IPAD, LIFT_LIGHT, MUG as MUG_NAMES, CARD_PEEK, BOOK_FLOAT, CAMERA, PUZZLE } from './config.js';
import { createDesktop } from './screens/desktop.js';
import { createNotebookOverlay } from './screens/notebook.js';
import { createScratch } from './screens/scratch.js';
import { createGallery } from './screens/gallery.js';
import { progress } from './progress.js';
import { createRadio } from './radio.js';
import { createMug } from './mug.js';
import { createAboutCards } from './aboutCards.js';
import { worldPoints, pca } from './pca.js';
import { createHoverFx } from './hoverFx.js';
import { createBookOpen } from './bookOpen.js';
import { sfx } from './sound.js';
import { PINBOARD } from './content.js';

export function createInteractions({ room, rig, mood, renderer, scene, shadows, fx, cat, puzzle }) {
  const ray = new THREE.Raycaster();
  ray.layers.enableAll(); // bắn trúng cả sách đang cầm (lớp 1)
  const mouse = new THREE.Vector2();
  const hint = document.getElementById('hint');
  const backBtn = document.querySelector('.back-btn');
  const N = room.byName;

  // Notebook + desktop dùng chung 1 cách đi tới các mục trong phòng ('3d:...')
  const go3d = (target) => {
    const t = target.replace('3d:', '');
    if (t === 'home') return home();
    if (t === 'pinboard') return openPinboard();
    if (t === 'about') return openAbout();
    if (t === 'books') return openBooks();
    if (t === 'ipad') return openIpad();
    if (t === 'tablet') return openTablet();
  };
  const notebook = createNotebookOverlay((target) => (target.startsWith('3d:') ? go3d(target) : openMonitor(target)));
  const desktop = N[OBJECTS.monitor] ? createDesktop(N[OBJECTS.monitor], { onGo: go3d }) : null;
  const scratch = N[OBJECTS.tablet] ? createScratch(N[OBJECTS.tablet]) : null;
  const gallery = N[OBJECTS.ipad] ? createGallery(N[OBJECTS.ipad]) : null; // iPad: xem tranh, nút ‹ ›
  // đang mở Wacom / iPad: hiện tranh đúng màu gốc (bỏ lớp sáng + tone map của phòng)
  const trueTablet = scratch && fx?.trueColor(N[OBJECTS.tablet]);
  const trueIpad = gallery && fx?.trueColor(N[OBJECTS.ipad]);
  const radio = createRadio(room);
  const mug = createMug(room, scene, rig.camera, { shadows, onEmpty: () => progress.mark('secret', 'completed') });
  const about = createAboutCards(scene, rig.camera);
  // trúng tờ giấy About me nào (tờ gần nhất) – null nếu không
  const hitCard = () => (about.active ? ray.intersectObjects(about.meshes, false)[0]?.object || null : null);

  // hiệu ứng mở sách; nút CTA dưới sách -> mở thư mục tương ứng trên màn hình máy tính
  const bookOpen = createBookOpen(scene, rig.camera, { onCta: (go) => openMonitor(go) });
  const hoverFx = createHoverFx(N, rig.camera); // sách nhô, Wacom/notebook nghiêng, cây đung đưa
  // bảng ghim (About): 5 tờ ghi chú; nút trong tờ -> thư mục Selected Works / Contact / mở sách
  let lifted = null;          // vật đang được nhấc lên
  const drawerOpen = new Map();

  const ITEMS = [
    { names: OBJECTS.switch, label: 'Day / Night', click: () => { mood.toggle(); sfx.play(mood.night ? 'switch_off' : 'switch_on'); } },
    { names: OBJECTS.mouse, label: 'Switch window', click: () => { sfx.play('mouse_click'); desktop?.cycle(); } },
    { names: [radio.knobs[0]?.name].filter(Boolean), label: 'Radio on / off', click: (o) => radio.click(o) },
    { names: [radio.knobs[1]?.name].filter(Boolean), label: 'Next song', click: (o) => radio.click(o) },
    ...(mug ? [{ names: [MUG_NAMES.root, MUG_NAMES.cup, MUG_NAMES.coaster], label: () => (mug.level > 0 ? 'Sip coffee' : 'Refill'), click: () => mug.sip() }] : []),
    { names: OBJECTS.lamp, label: () => (mood.lampOn ? 'Lamp off' : 'Lamp on'), click: toggleLamp },
    { names: OBJECTS.books, label: (o) => PROJECTS[OBJECTS.books.indexOf(o.name)]?.title ?? 'Book', click: clickBook },
    { names: [OBJECTS.notebook], label: 'Notebook', click: () => { putBack(); notebook.open(); sfx.play('book_open'); } },
    { names: [OBJECTS.cardBox], label: 'Services & about me', click: () => openAbout(), hover: (o, on) => peekCards(on) },
    { names: [OBJECTS.ipad, OBJECTS.ipadRoot], label: IPAD.videos?.length ? 'Watch' : 'Gallery', click: () => openIpad() },
    { names: [OBJECTS.monitor, OBJECTS.monitorRoot], label: 'Studio desktop', click: () => openMonitor() },
    { names: [OBJECTS.tablet, OBJECTS.tabletRoot], label: 'Reveal artwork', click: () => openTablet() },
    // bảng ghim: ảnh gắn sẵn trên bảng (không hiện giao diện). Bấm 1 nhóm giấy = zoom sát nhóm đó; bấm bảng = xem cả bảng
    { names: OBJECTS.pinboard, label: 'Look closer', click: (o) => openPinGroup(o) },
    { names: [OBJECTS.pinboardBoard], label: PINBOARD.hoverLabel, click: () => openPinboard() },
    { names: OBJECTS.drawers, label: 'Drawer', click: toggleDrawer },
    // mèo (js/cat.js): bấm = vươn vai / đánh thức; bát ăn: bấm = đổ hạt -> mèo nhảy xuống ăn
    ...(cat ? [
      { names: ['CAT_root'], label: () => cat.label, click: () => cat.click(), decor: false },
    ] : []),
    // mini game con mèo (js/puzzle.js): tranh sketch trên bảng ghim + 3 hộp thức ăn trong cabinet
    ...(puzzle ? [
      { names: ['PUZZLE_sketch'], label: (o) => (pinView === o ? (puzzle.state.sketch <= 1 ? 'Poke the cat' : 'Close the drawer') : 'Old sketch'), click: (o, hit) => (pinView === o && !flying ? puzzle.sketchClick(hit?.uv) : openPinGroup(o)) },
      { names: ['PUZZLE_food_yellow', 'PUZZLE_food_red', 'PUZZLE_food_green'], label: 'Cat food', click: (o) => puzzle.takeFood(o) },
      { names: ['CHAIR_root'], label: 'Chair', yield: true, click: (o) => viewSpot(PUZZLE.views.chair, o) },
    ] : []),
    { names: [OBJECTS.cabinetDoor], label: 'Cabinet', click: toggleDoor },
    // cây trên bàn: chỉ đung đưa khi rê chuột (không bấm được, không hiện chữ)
    { names: ['Basil_A002', 'Basil_B002'], label: '', decor: true, click: () => {} },
    // bàn phím: chỉ có tiếng gõ (không hiện chữ, không sáng viền) – mỗi click 1 tiếng, lần lượt keyboard 1/2/3
    { names: ['keyboard'], label: '', decor: true, click: () => sfx.play('key_press') },
  ];
  // tên -> mục
  const lookup = new Map();
  for (const it of ITEMS) for (const n of it.names) if (N[n]) lookup.set(N[n], it);

  // tìm vật tương tác gần nhất (đi ngược lên cha)
  // lấy nhóm ngoài cùng (vd. MOUSE_root chứ không phải mouse_top) -> cả vật sáng lên như 1 khối
  function resolve(obj) {
    let found = null;
    for (let o = obj; o; o = o.parent) if (lookup.has(o)) found = { item: lookup.get(o), obj: o };
    return found;
  }

  function setHighlight(obj, v) {
    obj.traverse((m) => { if (m.material?.uniforms?.uHighlight) gsap.to(m.material.uniforms.uHighlight, { value: v, duration: 0.25 }); });
  }

  // con trỏ vòng tròn cọ (SVG) – làm tròn bán kính để không tạo lại liên tục
  const _brushCur = new Map();
  function brushCursor(r) {
    r = Math.min(60, Math.round(r));
    if (!_brushCur.has(r)) {
      const d = r * 2 + 4;
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${d}' height='${d}'><circle cx='${d / 2}' cy='${d / 2}' r='${r}' fill='none' stroke='black' stroke-opacity='.55' stroke-width='3'/><circle cx='${d / 2}' cy='${d / 2}' r='${r}' fill='none' stroke='white' stroke-width='1.5'/></svg>`;
      _brushCur.set(r, `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${d / 2} ${d / 2}, crosshair`);
    }
    return _brushCur.get(r);
  }

  // mỗi lần mở 1 vật = 1 lượt mới. Bấm sang vật khác khi máy quay còn đang bay -> lượt cũ bị huỷ,
  // không bật giao diện của vật cũ chồng lên vật mới (trước đây đôi khi không vào được full màn hình)
  let navId = 0, flying = false;
  async function flyTo(obj, opts) {
    const id = ++navId;
    flying = true;
    clearHover();
    await rig.focusOn(obj, opts);
    if (id !== navId) return false;
    flying = false;
    clearHover(); // rê chuột trong lúc bay có thể đã hiện nhãn tên -> giấu đi
    return true;
  }

  let hovered = null;
  // bỏ trạng thái rê chuột (sáng viền, tooltip, thẻ nhô lên) khi chuyển sang xem vật khác
  function clearHover() {
    hint.classList.remove('show');
    if (!hovered) return;
    setHighlight(hovered, 0);
    if (radio.isKnob(hovered)) radio.hover(hovered, false);
    lookup.get(hovered)?.hover?.(hovered, false);
    hoverFx.hover(hovered, false);
    hovered = null;
  }
  function pick(ev) {
    mouse.set((ev.clientX / innerWidth) * 2 - 1, -(ev.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(mouse, rig.camera);
    const hits = ray.intersectObject(room.root, true);
    if (!hits.length) return null;
    // ưu tiên vật tương tác nằm ngay sau vật trang trí che phía trước (≤ 0.6 đơn vị)
    let first = null;
    for (const h of hits) {
      if (h.distance - hits[0].distance > (first ? 2.0 : 0.6)) break;
      const r = resolve(h.object);
      if (!r) continue;
      // vật "nhường" (ghế): nếu ngay phía sau có vật tương tác khác (cabinet, ngăn kéo, mèo...) thì chọn vật đó
      if (r.item.yield) { first ??= { hit: h, ...r }; continue; }
      return { hit: h, ...r };
    }
    return first || { hit: hits[0] };
  }

  // chuột rời khỏi khung 3D (vd. sang màn hình desktop HTML phủ lên) -> bỏ nhãn tên, không để dính lại
  renderer.domElement.addEventListener('pointerleave', clearHover);

  renderer.domElement.addEventListener('pointermove', (ev) => {
    // đang bay tới vật / đang dùng màn hình máy tính: không hiện nhãn tên
    if (flying) { clearHover(); renderer.domElement.style.cursor = ''; return; }
    if (scratch?.active) {
      // đang dùng Wacom: nhấn giữ = tẩy; rê = nút tab / Reset sáng lên, con trỏ bàn tay trên nút
      if (ev.buttons) scratch.paintFromEvent(ev, ray, rig.camera);
      const h = scratch.hover(ev, ray, rig.camera);
      if (ev.buttons && typeof h === 'number') sfx.scrub(Math.hypot(ev.movementX, ev.movementY)); // tiếng bút theo tốc độ kéo
      // trên nút: bàn tay; trên tranh: vòng tròn đúng cỡ cọ tẩy (như Photoshop)
      renderer.domElement.style.cursor = h === 'button' ? 'pointer' : typeof h === 'number' ? brushCursor(h) : '';
      if (hovered) { setHighlight(hovered, 0); hovered = null; }
      hint.classList.remove('show');
      return;
    }
    if (gallery?.active) {
      // đang xem iPad: trên nút ‹ › = bàn tay; trên màn hình = không sáng viền / không gợi ý
      const h = gallery.hover(ev, ray, rig.camera);
      if (h) {
        renderer.domElement.style.cursor = h === 'button' ? 'pointer' : '';
        if (hovered) { setHighlight(hovered, 0); hovered = null; }
        hint.classList.remove('show');
        return;
      }
    }
    const p = pick(ev);
    cat?.watch(p?.hit?.point || ray.ray.at(6, new THREE.Vector3())); // mèo nhìn theo chuột
    let target = p?.obj || null;
    // đang dùng màn hình máy tính: chính màn hình không hiện nhãn "Studio desktop"
    if (desktop?.active && p?.item?.click && lookup.get(N[OBJECTS.monitor]) === p.item) target = null;
    // đang cầm sách: chỉ tương tác với cuốn sách (sách đã gắn vào scene nên bắn tia riêng)
    if (lifted) {
      target = !bookOpen.active && ray.intersectObject(lifted, true).length ? lifted : null;
      const onOpen = bookOpen.active && bookOpen.group && ray.intersectObject(bookOpen.group, true).length;
      renderer.domElement.style.cursor = target || onOpen ? 'pointer' : '';
      hint.classList.remove('show');
      return;
    }
    if (about.active) { // đang xem About me: chỉ tờ giấy trên cùng bấm được
      target = null;
      const card = hitCard();
      renderer.domElement.style.cursor = about.isTop(card) ? 'pointer' : '';
      if (hovered) { setHighlight(hovered, 0); hovered = null; }
      hint.classList.remove('show');
      return;
    }
    if (target !== hovered) {
      if (hovered) { setHighlight(hovered, 0); if (radio.isKnob(hovered)) radio.hover(hovered, false); lookup.get(hovered)?.hover?.(hovered, false); hoverFx.hover(hovered, false); }
      if (target) {
        if (!p.item.decor) setHighlight(target, 1);
        // pinboard: giấy sột soạt; vật khác chưa có tiếng riêng (kể cả cây, bàn phím): hover của Chun, lần lượt 1/2
        if (OBJECTS.pinboard.includes(target.name)) sfx.play('pin_rustle'); else if (target !== lifted) sfx.hover();
        if (radio.isKnob(target)) radio.hover(target, true);
        lookup.get(target)?.hover?.(target, true);
        if (target !== lifted) hoverFx.hover(target, true);
      }
      hovered = target;
    }
    // đang zoom sát tranh sketch: chỉ con mèo / cái hộc (đúng bước) mới bấm được -> chỗ khác không hiện bàn tay / chữ
    const deadSketch = target && puzzle && target === N.PUZZLE_sketch && pinView === target && !flying && !puzzle.sketchHot(p.hit?.uv);
    renderer.domElement.style.cursor = target && !p.item.decor && !deadSketch ? 'pointer' : '';
    if (target && p?.item && !p.item.decor && !deadSketch) {
      hint.textContent = typeof p.item.label === 'function' ? p.item.label(target) : p.item.label;
      hint.style.left = ev.clientX + 'px';
      hint.style.top = ev.clientY + 'px';
      hint.classList.add('show');
    } else hint.classList.remove('show');
  });

  renderer.domElement.addEventListener('pointerdown', (ev) => {
    if (scratch?.active) scratch.paintFromEvent(ev, ray, rig.camera, true); // nhấn: bấm tab / Reset hoặc bắt đầu tẩy
  });

  // phân biệt click với kéo xoay (kéo > 6px thì không tính là click)
  let downAt = null;
  renderer.domElement.addEventListener('pointerdown', (ev) => { downAt = [ev.clientX, ev.clientY]; });

  renderer.domElement.addEventListener('click', (ev) => {
    if (downAt && Math.hypot(ev.clientX - downAt[0], ev.clientY - downAt[1]) > 6) return;
    const p = pick(ev);
    // đang xem About me: bấm tờ trên cùng = xem tờ sau; bấm ra ngoài = quay về
    if (about.active) {
      const card = hitCard();
      if (card) { if (about.isTop(card)) { sfx.play('page_flip'); about.next(); } return; } // lật tờ About me: cùng tiếng lật trang với sách
      // bấm trúng vật khác (máy tính, iPad, Wacom...) -> mở luôn vật đó thay vì chỉ quay về
      if (p?.item && !p.item.decor && p.item !== lookup.get(N[OBJECTS.cardBox])) return p.item.click(p.obj, p.hit);
      return home();
    }
    // đang cầm sách: chỉ bấm được chính cuốn sách; bấm ra ngoài = đặt sách xuống
    if (lifted) {
      // sách đang mở: bấm vào trang = chưa làm gì (bước sau: lật trang); bấm ra ngoài = gập + đặt lại
      if (bookOpen.active && bookOpen.click(ray)) return; // bấm vào sách đang mở = lật trang
      // sách đang cầm đã rời khỏi phòng (gắn vào scene) -> bắn tia thẳng vào nó
      if (!bookOpen.active && ray.intersectObject(lifted, true).length) return clickBook(lifted);
      return putBack();
    }
    if (desktop?.active && p?.hit.object.name === OBJECTS.monitor) return; // desktop HTML tự xử lý click
    if (scratch?.active && p?.hit.object.name === OBJECTS.tablet) return;  // đang vẽ trên Wacom
    if (gallery?.active && gallery.click(ev, ray, rig.camera)) return;     // iPad: bấm ‹ › chuyển tranh
    if (p?.item) return p.item.click(p.obj, p.hit);
    // bấm ra nền khi đang zoom vào 1 vật (hoặc đang hiện khung mô tả) = quay về góc mặc định
    if (rig.focused || overlay?.isConnected) back();
  });

  // ---------- từng loại ----------
  // Card box: rê chuột -> tập giấy bên trong hộp nhô lên (CARD_PEEK trong config.js)
  // vài tờ giấy cắm trong khe giữa hộp hồ sơ: rê chuột -> nhô lên lần lượt (CARD_PEEK trong config.js)
  const peekPapers = (() => {
    const holder = N[CARD_PEEK.inner];
    if (!holder) return [];
    const b = new THREE.Box3().setFromObject(holder), c = b.getCenter(new THREE.Vector3());
    const box = N[OBJECTS.cardBox];
    // hướng khe theo chính hộp (hộp đặt xoay trên bàn): trục dài nằm ngang = chiều ngang tờ giấy
    const flat = worldPoints(holder).map((p) => p.setY(0));
    const { axes, spread } = pca(flat);
    const along = axes[0].clone().setY(0).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const normal = new THREE.Vector3().crossVectors(along, up).normalize();
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, up, normal));
    const longLen = spread[0] * Math.sqrt(12); // độ lệch chuẩn -> chiều dài
    // khe = giữa tấm sau (holder) và thân hộp phía trước (cardBox mesh khác) -> dời giấy ra trước tấm sau
    const mainC = pca(flat).center;
    const front = box && box.children.find((o) => o.isMesh && o !== holder);
    let slot = mainC.clone();
    if (front) {
      const fc = pca(worldPoints(front).map((p) => p.setY(0))).center;
      let d = fc.clone().sub(mainC).dot(normal);
      if (d < 0) { normal.negate(); d = -d; }
      slot = mainC.clone().addScaledVector(normal, d * CARD_PEEK.slot);
    }
    slot.addScaledVector(along, CARD_PEEK.shift);
    c.x = slot.x; c.z = slot.z;
    return CARD_PEEK.colors.map((col, i, a) => {
      const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col) });
      m.userData.baseColor = m.color.clone(); // mood.js nhuộm theo ngày/đêm như vật không bake
      room.unbaked.push(m);
      // tờ giấy nằm ngang, tỉ lệ giống các tờ About me hiện lên sau đó
      const w = longLen * CARD_PEEK.width * (1 - i * 0.05), h = w / CARD_PEEK.aspect;
      const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.004), m);
      const off = (i - (a.length - 1) / 2) * CARD_PEEK.gap;
      // giấu trong khe: mép trên thấp hơn miệng hộp một chút
      p.position.copy(c).addScaledVector(normal, off).addScaledVector(along, (i - (a.length - 1) / 2) * 0.012);
      p.position.y = b.max.y - h / 2 - 0.01;
      p.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), (i - 1) * 0.035));
      p.userData.y0 = p.position.y;
      p.name = 'about_peek_paper';
      p.userData.noFocus = true; // không tính vào khung hình khi zoom tới hộp
      p.updateMatrixWorld();
      (box || holder).attach(p); // con của hộp -> rê chuột vào giấy cũng tính là hộp
      return p;
    });
  })();
  function peekCards(on) {
    peekPapers.forEach((p, i) => {
      const parentUp = new THREE.Vector3(0, on ? CARD_PEEK.rise * (1 - i * 0.18) : 0, 0);
      p.parent.updateWorldMatrix(true, false);
      parentUp.applyMatrix3(new THREE.Matrix3().setFromMatrix4(p.parent.matrixWorld).invert());
      p.userData.p0 ??= p.position.clone();
      const to = p.userData.p0.clone().add(parentUp);
      p.userData.q0 ??= p.quaternion.clone();
      gsap.killTweensOf([p.position, p.scale]);
      if (on) {
        // "bật" lên kiểu pop-up: vọt quá rồi nảy về + phồng nhẹ + lắc nghiêng, tờ sau bật ngay sau tờ trước
        const d = i * CARD_PEEK.stagger;
        gsap.to(p.position, { x: to.x, y: to.y, z: to.z, duration: 0.55, delay: d, ease: 'elastic.out(1.1, 0.45)' });
        gsap.fromTo(p.scale, { x: 1, y: 1, z: 1 }, { x: 1.06, y: 1.06, z: 1, duration: 0.12, delay: d, yoyo: true, repeat: 1, ease: 'power2.out' });
        const tilt = (i % 2 ? -1 : 1) * 0.09, s = { a: 0 };
        gsap.to(s, { a: 1, duration: 0.6, delay: d, ease: 'none',
          onUpdate: () => p.quaternion.copy(p.userData.q0).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1),
            tilt * Math.sin(s.a * Math.PI * 3) * (1 - s.a))) });
      } else {
        gsap.to(p.position, { x: to.x, y: to.y, z: to.z, duration: 0.25, ease: 'power2.out' });
        p.quaternion.copy(p.userData.q0);
      }
    });
  }

  // đèn bàn: trộn lightmap bật / tắt + bóng đèn + nón sáng (mood.setLamp)
  function toggleLamp() {
    const lamp = N[OBJECTS.lamp[2]] || N[OBJECTS.lamp[0]];
    if (lamp) gsap.fromTo(lamp.scale, { x: 0.97, y: 0.97, z: 0.97 }, { x: 1, y: 1, z: 1, duration: 0.3, ease: 'back.out(3)' }); // "tách" nhẹ khi bấm
    mood.toggleLamp();
    sfx.play(mood.lampOn ? 'lamp_on' : 'lamp_off');
  }

  function clickBook(o) {
    if (lifted === o) { progress.mark('book', 'completed'); return openBook(o); }
    progress.mark('book');
    lift(o);
  }

  // xoay mượt bằng quaternion (tránh lật sai mặt khi tween góc Euler)
  function tweenQuat(o, to, duration, ease, onComplete) {
    const from = o.quaternion.clone();
    const s = { t: 0 };
    gsap.to(s, { t: 1, duration, ease, onUpdate: () => o.quaternion.slerpQuaternions(from, to, s.t), onComplete });
  }

  // sách đang cầm: lơ lửng + nghiêng theo chuột (BOOK_FLOAT trong config.js)
  const floatState = { ready: false };
  const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _v = new THREE.Vector3();
  function updateFloat(dt) {
    const o = lifted, s = floatState;
    if (!o || !s.ready || bookOpen.active) return;
    const F = BOOK_FLOAT, cam = rig.camera;
    s.t += dt;
    const k = 1 - Math.exp(-dt * 6); // mượt
    s.yaw += (mouse.x * F.yaw - s.yaw) * k;
    s.pitch += (-mouse.y * F.pitch - s.pitch) * k;
    const up = _v.set(0, 1, 0).applyQuaternion(cam.quaternion);
    _qa.setFromAxisAngle(up, s.yaw + Math.sin(s.t * 0.7) * F.drift);
    _qb.setFromAxisAngle(new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), s.pitch);
    o.quaternion.copy(_qa).multiply(_qb).multiply(s.q0);
    // giữ tâm sách cố định (+ nhấp nhô) -> vị trí gốc = tâm - (xoay * tâm cục bộ)
    const C = s.C0.clone().addScaledVector(up, Math.sin(s.t * F.speed) * F.bob);
    o.position.copy(C).sub(s.c.clone().multiply(o.scale).applyQuaternion(o.quaternion));
  }

  function lift(o) {
    if (lifted && lifted !== o) putBack();
    lifted = o;
    hoverFx.reset(o); // bỏ trạng thái nhô lên khi rê chuột -> lưu đúng chỗ gốc của sách
    o.userData.home ??= { pos: o.position.clone(), quat: o.quaternion.clone(), parent: o.parent };
    shadows?.fade(o, false); // bóng dưới vật mờ đi khi nhấc
    const cam = rig.camera;
    // khoảng cách theo kích thước vật: vật chiếm ~1/2 chiều cao khung hình
    const box = new THREE.Box3().setFromObject(o);
    const size = box.getSize(new THREE.Vector3());
    const dist = THREE.MathUtils.clamp(size.length() / Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * 0.9, 2.5, 9);
    // gốc sách ở đáy -> hạ xuống nửa chiều cao để vật nằm giữa khung hình
    const spot = new THREE.Vector3(0, -size.y * 0.5, -dist).applyMatrix4(cam.matrixWorld);
    scene.attach(o);
    o.traverse((m) => { m.layers.set(1); if (m.isMesh) m.renderOrder = 60; }); // lớp 1: vẽ sau nền đã làm mờ + tối
    bookOpen.setDim(true, dist); // nền tối ngay khi sách bay lên
    rig.controls.enabled = false; // đang cầm sách: không xoay phòng
    sfx.play('book_pull');
    sfx.duck(true);
    floatState.ready = false;
    gsap.to(o.position, { x: spot.x, y: spot.y, z: spot.z, duration: 0.8, ease: 'power3.out' });
    // bìa trước (+X của sách) quay về camera, nghiêng nhẹ cho có khối
    const target = cam.quaternion.clone()
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2 + 0.25))
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.08));
    tweenQuat(o, target, 0.8, 'power3.out', () => {
      if (lifted !== o) return;
      // bay lên xong: lơ lửng nhẹ + xoay theo chuột quanh tâm cuốn sách
      o.updateWorldMatrix(true, true);
      const inv = o.matrixWorld.clone().invert(), lb = new THREE.Box3();
      o.traverse((m) => { if (m.isMesh) { m.geometry.computeBoundingBox(); lb.union(m.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld))); } });
      const c = lb.getCenter(new THREE.Vector3());
      Object.assign(floatState, { ready: true, t: 0, yaw: 0, pitch: 0, q0: o.quaternion.clone(), c, C0: c.clone().applyMatrix4(o.matrixWorld) });
    });
    setFlatLight(o, 1);
    dimBackground(mood.night ? 0 : 1, o);
    backBtn.hidden = false;
  }

  function putBack() {
    const o = lifted;
    if (!o) return;
    if (bookOpen.active) { sfx.play('book_close'); bookOpen.close().then(putBack); return; } // gập sách lại trước
    lifted = null;
    floatState.ready = false;
    bookOpen.setDim(false);
    if (overlay?.isConnected) sfx.play('book_close');
    setTimeout(() => sfx.play('book_place'), 550); // chạm kệ gần cuối đường bay 0.7 s
    if (!rig.focused) sfx.duck(false);
    const h = o.userData.home;
    h.parent.attach(o);
    shadows?.fade(o, true);
    setFlatLight(o, 0);
    gsap.to(o.position, { x: h.pos.x, y: h.pos.y, z: h.pos.z, duration: 0.7, ease: 'power3.inOut' });
    tweenQuat(o, h.quat, 0.7, 'power3.inOut',
      () => o.traverse((m) => { m.layers.set(0); if (m.isMesh) m.renderOrder = 0; })); // về lại lớp phòng
    if (!rig.focused) rig.controls.enabled = true;
    dimBackground(0);
    closeOverlay();
  }

  // vật đang nhấc: chuyển sang ánh sáng đều (bỏ vệt sáng + bóng đen bake từ chỗ cũ) – LIFT_LIGHT trong config.js
  function setFlatLight(o, v) {
    const k = mood.night ? LIFT_LIGHT.night : LIFT_LIGHT.day;
    o.traverse((m) => {
      const u = m.material?.uniforms;
      if (!u?.uFlat) return;
      if (v) u.uFlatLight.value.setRGB(...k);
      gsap.to(u.uFlat, { value: v, duration: 0.6, ease: 'power2.out' });
    });
  }

  // làm tối nền (trừ vật đang nhấc)
  function dimBackground(v, except) {
    const keep = new Set();
    except?.traverse((m) => { if (m.material) keep.add(m.material); });
    for (const m of room.baked) gsap.to(m.uniforms.uDim, { value: keep.has(m) ? 0 : v, duration: 0.6 });
  }

  // Mở sách: tạm thời hiện thông tin dự án (TODO: model sách mở + lật trang skinned, 4 trang/dự án)
  function openBook(o) {
    if (bookOpen.active) return; // đã mở (bước sau: lật trang)
    const i = OBJECTS.books.indexOf(o.name);
    sfx.play('book_open');
    bookOpen.open(o, { ...PROJECTS[i], index: i });
  }

  // win: null = desktop trống | 'works' | 'ps' | 'bl' | 'chrome'
  async function openMonitor(win = null) {
    if (desktop?.active && !flying) { notebook.close(); desktop.open(win); return; } // đang ở màn hình rồi: chỉ đổi cửa sổ
    leaveAll(); // đóng cả About me (trước đây còn mở -> bấm gì cũng bị đưa về nhà)
    sfx.duck(true);
    const v = desktop?.view(rig.camera); // nhìn thẳng màn hình, màn hình chiếm ~86% khung
    if (!await flyTo(N[OBJECTS.monitor], v ? { ...v, offset: [0, 0, 0], exact: true } : { distance: 2.6 })) return;
    desktop?.open(win);
    backBtn.hidden = false;
  }

  // dọn mọi thứ đang mở trước khi zoom tới vật khác
  function leaveAll() {
    clearHover();
    if (about.active) { about.close(); dimBackground(0); }
    pinView = null;
    putBack();
    closeOverlay();
    notebook.close();
    desktop?.close();
    if (scratch?.active) trueTablet?.set(false);
    if (gallery?.active) trueIpad?.set(false);
    scratch?.stop();
    gallery?.stop();
    document.body.classList.remove('ipad-open');
  }

  async function openBooks() {
    leaveAll();
    if (!await flyTo(N.BOOKS_root || N[OBJECTS.books[0]])) return;
    backBtn.hidden = false;
  }

  async function openTablet() {
    leaveAll();
    if (N[OBJECTS.tabletRoot]) hoverFx.reset(N[OBJECTS.tabletRoot]); // bảng phải nằm phẳng trước khi vẽ
    sfx.duck(true);
    // nhìn thẳng từ trên xuống, mặt bảng song song mắt nhìn, gần kín màn hình (CAMERA.screenFill)
    if (!await flyTo(N[OBJECTS.tablet], { fill: CAMERA.screenFill, flatTilt: 0 })) return;
    scratch?.start();
    trueTablet?.set(true);
    backBtn.hidden = false;
  }

  // Card box (About me): TODO Phase 4 – hộp mở, 4 thẻ. Tạm: bay tới hộp + khung báo "sắp có".
  async function openAbout() {
    leaveAll();
    const box = N[OBJECTS.cardBox];
    if (!box) return openPinboard();
    progress.mark('about');
    // nhìn từ trên cao xuống hộp (không bị ghế che)
    const c = new THREE.Box3().setFromObject(box).getCenter(new THREE.Vector3());
    const dir = rig.camera.position.clone().sub(c).setY(0).normalize().add(new THREE.Vector3(0, 0.9, 0)).normalize();
    sfx.duck(true);
    if (!await flyTo(box, { dir, fill: 0.4 })) return;
    about.open();
    sfx.play('paper_cover');
    dimBackground(mood.night ? 0.6 : 1);
    progress.mark('about', 'completed');
    backBtn.hidden = false;
  }

  // iPad: xem tranh – zoom vào màn hình rồi hiện nút ‹ › (screens/gallery.js, IPAD trong config.js)
  async function openIpad() {
    if (gallery?.active && !flying) return;
    leaveAll();
    const pad = N[OBJECTS.ipad] || N[OBJECTS.ipadRoot];
    if (!pad) return;
    sfx.duck(true);
    if (!await flyTo(pad, { fill: CAMERA.screenFill })) return; // màn hình iPad gần kín khung hình
    gallery?.start();
    trueIpad?.set(true);
    document.body.classList.add('ipad-open'); // giấu nút Notebook (đè lên nút play / loa của iPad)
    backBtn.hidden = false;
  }

  // pinView: null | 'board' (xem cả bảng) | nhóm giấy đang zoom sát
  let pinView = null;
  async function openPinboard() {
    if (pinView === 'board' && !flying) return; // đang xem cả bảng rồi
    leaveAll();
    pinView = 'board';
    progress.mark('pinboard');
    sfx.play('pin_tap');
    sfx.duck(true);
    if (!await flyTo(N[OBJECTS.pinboardBoard] || N[OBJECTS.pinboard[0]], { fill: 0.8 })) return;
    progress.mark('pinboard', 'completed');
    backBtn.hidden = false;
  }
  async function openPinGroup(o) {
    if (pinView === o && !flying) return; // đang zoom nhóm này rồi
    leaveAll();
    pinView = o;
    progress.mark('pinboard');
    sfx.play('pin_rustle');
    sfx.duck(true);
    if (!await flyTo(o, { fill: CAMERA.pinGroupFill })) return;
    progress.mark('pinboard', 'completed');
    backBtn.hidden = false;
  }
  // bay tới 1 góc nhìn cố định (PUZZLE.views): nhìn vào trong cabinet / ngăn kéo, nhìn ghế – né ghế che tầm nhìn
  async function viewSpot(v, obj) {
    if (!v || (rig.focused === obj && !flying)) return;
    leaveAll();
    const pos = new THREE.Vector3(...v.pos), target = new THREE.Vector3(...v.target);
    const off = pos.clone().sub(target);
    sfx.duck(true);
    if (!await flyTo(obj, { center: target, dir: off.clone().normalize(), distance: off.length(), exact: true })) return;
    backBtn.hidden = false;
  }
  // mèo bắt đầu nhảy từ ngăn kéo sang ghế -> camera bay sang ghế luôn
  if (cat && puzzle) cat.onLeap = () => viewSpot(PUZZLE.views.chair, N.CHAIR_root);
  function drawerView(o) {
    const k = PUZZLE?.views?.drawerOffset;
    if (!k) return null;
    const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
    c.z += 0.6; // ngăn kéo đang trượt ra (toggleDrawer) – nhìn vào chỗ nó sẽ dừng
    return { target: c.toArray(), pos: c.clone().add(new THREE.Vector3(...k)).toArray() };
  }

  // nút Back / bấm ra nền: đang zoom 1 nhóm giấy -> lùi về cả bảng; còn lại -> về bàn
  function back() {
    if (pinView && pinView !== 'board') return openPinboard();
    return home();
  }

  // mở thẳng 1 cuốn sách (từ bảng ghim): nhấc sách lên rồi mở
  function openBookAt(i) {
    const o = N[OBJECTS.books[i]];
    if (!o) return;
    leaveAll();
    clickBook(o); // sách bay tới trước mặt camera (dù đang nhìn bảng ghim)
    setTimeout(() => { if (lifted === o && !bookOpen.active) clickBook(o); }, 900);
  }

  function toggleDrawer(o) {
    if (cat?.holds(o)) return;
    if (puzzle && !drawerOpen.get(o) && !puzzle.canOpenDrawer(o)) return; // hộc phải kẹt (mini game)
    const open = !drawerOpen.get(o);
    drawerOpen.set(o, open);
    o.userData.z0 ??= o.position.z;
    // Blender -Y (ra phía trước) = +Z trong glTF
    gsap.to(o.position, { z: o.userData.z0 + (open ? 0.6 : 0), duration: 0.6, ease: 'power2.out' });
    sfx.play(open ? 'drawer_open' : 'drawer_close');
    if (open && puzzle) viewSpot(drawerView(o), o); // mở ra -> zoom nhìn vào trong ngăn kéo
    // ngăn kéo có mèo ngủ bên trong: mèo nhảy lên ghế xong -> máy quay theo sang ghế
    cat?.onDrawer(o, open); // mèo ngủ trong ngăn kéo: thức dậy, nhảy sang ghế (camera bay theo – cat.onLeap bên dưới)
  }

  async function toggleDoor(o) {
    if (puzzle && !drawerOpen.get(o) && !(await puzzle.canOpenCabinet(o))) return; // hộc trái khoá (mini game)
    const open = !drawerOpen.get(o);
    drawerOpen.set(o, open);
    o.userData.ry0 ??= o.rotation.y;
    gsap.to(o.rotation, { y: o.userData.ry0 + (open ? -1.4 : 0), duration: 0.8, ease: 'power2.out' });
    sfx.play(open ? 'cabinet_open' : 'cabinet_close');
    if (open && puzzle) viewSpot(PUZZLE.views.cabinet, o); // mở ra -> zoom nhìn vào trong (né ghế)
  }

  // ---------- overlay đơn giản cho nội dung ----------
  let overlay;
  function showOverlay(html) {
    overlay ??= Object.assign(document.createElement('div'), { className: 'overlay' });
    overlay.innerHTML = html;
    Object.assign(overlay.style, { position: 'fixed', right: '6vw', top: '22vh', maxWidth: '360px', padding: '24px',
      background: 'rgba(20,18,24,.6)', backdropFilter: 'blur(12px)', borderRadius: '16px', zIndex: 30 });
    document.body.appendChild(overlay);
  }
  function closeOverlay() { overlay?.remove(); }

  async function home() {
    navId++; flying = false; // huỷ lượt mở vật đang bay dở
    leaveAll();
    backBtn.hidden = true;
    sfx.duck(false);
    await rig.goHome();
  }

  return {
    home,
    back,
    openMonitor,
    openPinboard,
    openBooks,
    openAbout,
    openTablet,
    openIpad,
    openNotebook: () => { if (!notebook.isOpen) sfx.play('book_open'); notebook.open(); },
    radio,
    update: (dt = 0.016) => { cat?.update(dt); desktop?.update(rig.camera); mug?.update(dt); hoverFx.update(dt); radio.update?.(dt); updateFloat(dt); bookOpen.update(dt, mouse); },
  };
}
