// Mở sách + lật trang.
//  - Bấm cuốn sách đang cầm: sách 3D được thay bằng cuốn sách dựng sẵn cùng kích thước -> bìa lật mở,
//    2 tờ giấy bay theo, sách trượt vào giữa và phóng to gần full màn hình.
//  - Lật trang: bấm nửa phải / phím → / lăn chuột xuống = trang sau; nửa trái / phím ← / lăn lên = trang trước.
//    Tờ giấy cong khi lật như giấy thật. Sách đang mở nghiêng rất nhẹ theo chuột.
//  - Bấm ra ngoài: gập lại theo chiều ngược rồi đặt về kệ.
// Ảnh trang: PROJECTS[i].pages = ['textures/content/p1_01.jpg', ...] (trang 0 = trang đầu bên trái).
// Chưa có ảnh -> trang tạm có chữ. Thông số: BOOK_OPEN trong config.js
import * as THREE from 'three';
import gsap from 'gsap';
import { BOOK_OPEN } from './config.js';
import { sfx } from './sound.js';

const SEG = 24;

// trang giấy vẽ bằng canvas (ảnh trang thật nếu có, không thì trang tạm)
function makePage(project, i, total, side) {
  const c = Object.assign(document.createElement('canvas'), { width: 700, height: 980 });
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const paper = () => {
    g.fillStyle = BOOK_OPEN.pageColor; g.fillRect(0, 0, 700, 980);
  };
  const gutter = () => { // tối nhẹ phía gáy sách
    const x0 = side === 'left' ? 700 : 0, x1 = side === 'left' ? 640 : 60;
    const sh = g.createLinearGradient(x0, 0, x1, 0); sh.addColorStop(0, 'rgba(0,0,0,.2)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sh; g.fillRect(Math.min(x0, x1), 0, 60, 980);
  };
  const num = () => {
    g.fillStyle = '#7a6a52'; g.font = '600 22px Montserrat, sans-serif'; g.textAlign = 'center';
    g.fillText(`— ${i + 1} —`, 350, 940);
  };
  paper();
  const src = project?.pages?.[i];
  if (src) {
    const im = new Image();
    im.onload = () => { paper(); g.drawImage(im, 0, 0, 700, 980); gutter(); tex.needsUpdate = true; };
    im.src = src;
  } else if (i === 0) {
    g.fillStyle = '#3b3027'; g.textAlign = 'center';
    g.font = '800 62px Montserrat, sans-serif'; g.fillText(project?.title || 'Project', 350, 430);
    g.font = '500 32px Montserrat, sans-serif'; g.fillText(project?.role || '', 350, 490);
    num();
  } else {
    // trang tạm: khung tranh + vài dòng chữ
    g.fillStyle = '#e4d8bf'; g.fillRect(70, 110, 560, 520);
    g.fillStyle = '#b9a98a'; g.font = '600 30px Montserrat, sans-serif'; g.textAlign = 'center';
    g.fillText(`Artwork ${i}`, 350, 380);
    g.fillStyle = 'rgba(59,48,39,.25)';
    for (let k = 0; k < 4; k++) g.fillRect(70, 690 + k * 44, k === 3 ? 300 : 560, 14);
    num();
  }
  gutter();
  return tex;
}

// tấm phẳng chia nhỏ theo chiều ngang (để uốn cong), mép trái ở x = 0 (gáy sách)
function sheet(W, H, mat) {
  const geo = new THREE.PlaneGeometry(W, H, SEG, 1);
  geo.translate(W / 2, 0, 0);
  const m = new THREE.Mesh(geo, mat);
  m.userData.x0 = Float32Array.from(geo.attributes.position.array);
  return m;
}
function bend(mesh, W, amt) {
  const p = mesh.geometry.attributes.position, x0 = mesh.userData.x0;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((x0[i * 3] / W) * Math.PI * 0.9) * amt * W * 0.35);
  p.needsUpdate = true;
}

// tờ giấy 2 mặt (mặt trước / mặt sau là 2 trang khác nhau) cho lúc lật
function flipMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uFront: { value: null }, uBack: { value: null } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uFront, uBack; varying vec2 vUv;
      void main(){
        vec4 c = gl_FrontFacing ? texture2D(uFront, vUv) : texture2D(uBack, vec2(1.0 - vUv.x, vUv.y));
        gl_FragColor = c;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.DoubleSide,
  });
}

export function createBookOpen(scene, camera) {
  let st = null;

  // nền tối phía sau sách (cả ngày lẫn đêm): bật từ lúc sách vừa nhấc lên lơ lửng, tắt khi đặt lại kệ
  const dim = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false }));
  dim.renderOrder = 50;
  dim.visible = false;
  scene.add(dim);
  function setDim(on, dist = 4) {
    dispatchEvent(new CustomEvent('book:blur', { detail: on })); // lensFX.js làm mờ nền
    gsap.killTweensOf(dim.material);
    if (on) {
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      const tn = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2), d = dist + 0.6;
      dim.scale.set(2 * d * tn * camera.aspect * 1.5, 2 * d * tn * 1.5, 1);
      dim.position.copy(camera.position).addScaledVector(fwd, d);
      dim.quaternion.copy(camera.quaternion);
      dim.visible = true;
    }
    gsap.to(dim.material, { opacity: on ? BOOK_OPEN.dim : 0, duration: on ? 0.8 : 0.6, ease: 'power1.out',
      onComplete: () => { if (!on) dim.visible = false; } });
  }

  function open(book, project) {
    if (st) return;
    book.updateWorldMatrix(true, true);
    const inv = book.matrixWorld.clone().invert();
    const lb = new THREE.Box3();
    book.traverse((m) => {
      if (!m.isMesh) return;
      m.geometry.computeBoundingBox();
      lb.union(m.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)));
    });
    const s = lb.getSize(new THREE.Vector3()).toArray().sort((a, b) => a - b);
    const th = s[0], W = s[1], H = s[2];
    const center = new THREE.Box3().setFromObject(book).getCenter(new THREE.Vector3());
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);

    const total = project?.pages?.length || BOOK_OPEN.pages;
    const pages = Array.from({ length: total }, (_, i) => makePage(project, i, total, i % 2 ? 'right' : 'left'));
    const blank = makePage(null, -2, total, 'right'); // (không dùng tới khi đủ trang)

    const cream = new THREE.MeshBasicMaterial({ color: BOOK_OPEN.pageColor, side: THREE.DoubleSide });
    const coverOut = new THREE.MeshBasicMaterial({ color: new THREE.Color(BOOK_OPEN.coverColors[(project?.index ?? 0) % BOOK_OPEN.coverColors.length]) });
    if (project?.cover) new THREE.TextureLoader().load(project.cover, (t) => { t.colorSpace = THREE.SRGBColorSpace; coverOut.map = t; coverOut.color.set(0xffffff); coverOut.needsUpdate = true; }, undefined, () => {});
    const leftMat = new THREE.MeshBasicMaterial({ map: pages[0] });
    const rightMat = new THREE.MeshBasicMaterial({ map: pages[1] || blank });

    const g = new THREE.Group();
    g.name = 'book_open_fx';
    g.quaternion.copy(camera.quaternion);
    g.position.copy(center).addScaledVector(right, -W / 2);

    const block = new THREE.Mesh(new THREE.BoxGeometry(W * 0.97, H * 0.97, th * 0.8), cream);
    block.position.set(W * 0.5, 0, 0);
    const rp = sheet(W * 0.97, H * 0.97, rightMat);
    rp.position.z = th * 0.4 + 0.001;
    const back = new THREE.Mesh(new THREE.BoxGeometry(W, H, th * 0.1), coverOut);
    back.position.set(W * 0.5, 0, -th * 0.45);
    g.add(block, rp, back);

    const cover = new THREE.Group();
    cover.position.z = th * 0.5;
    const cOut = sheet(W, H, coverOut); cOut.position.z = 0.0015;
    const ig = new THREE.PlaneGeometry(W, H, 1, 1); ig.translate(-W / 2, 0, 0);
    const cIn = new THREE.Mesh(ig, leftMat); cIn.rotation.y = Math.PI; // mặt trong = trang trái
    cover.add(cOut, cIn);
    g.add(cover);

    const flyers = [0, 1].map((i) => {
      const pv = new THREE.Group();
      pv.position.z = th * 0.42 + 0.002 * i;
      const sh = sheet(W * 0.97, H * 0.97, cream);
      pv.add(sh);
      g.add(pv);
      return { pv, sh };
    });

    // tờ lật trang (ẩn cho tới khi lật)
    const fMat = flipMaterial();
    const flip = new THREE.Group();
    flip.position.z = th * 0.5 + 0.004;
    const fs = sheet(W * 0.97, H * 0.97, fMat);
    flip.add(fs);
    flip.visible = false;
    g.add(flip);

    // phóng to gần full màn hình: vừa cả bề ngang (2 trang) lẫn bề cao
    const dist = camera.position.distanceTo(center);
    const tn = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const visH = 2 * dist * tn, visW = visH * camera.aspect;
    const scaleTo = Math.min(BOOK_OPEN.maxScale, (visW * BOOK_OPEN.fill) / (2 * W), (visH * BOOK_OPEN.fill) / H);
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const endPos = camera.position.clone().addScaledVector(fwd, dist); // gáy sách ở chính giữa màn hình
    scene.add(g);
    book.visible = false;
    g.traverse((m) => { m.layers.set(1); if (m.isMesh) m.renderOrder = 60; }); // lớp 1: vẽ sau nền đã làm mờ + tối

    const D = BOOK_OPEN.duration;
    const tl = gsap.timeline({ onComplete: () => { if (st) st.ready = true; } });
    tl.to(g.position, { x: endPos.x, y: endPos.y, z: endPos.z, duration: D, ease: 'power2.inOut' }, 0)
      .to(g.scale, { x: scaleTo, y: scaleTo, z: scaleTo, duration: D, ease: 'power2.inOut' }, 0)
      .to(cover.rotation, { y: -Math.PI, duration: D * 0.85, ease: 'power2.inOut' }, D * 0.05);
    flyers.forEach(({ pv, sh }, i) => {
      const o = { r: 0 };
      tl.to(o, { r: 1, duration: D * 0.8, ease: 'power2.inOut',
        onUpdate: () => { pv.rotation.y = -Math.PI * o.r; bend(sh, W * 0.97, Math.sin(o.r * Math.PI) * (0.5 - i * 0.15)); } }, D * (0.18 + i * 0.12));
    });
    const bo = { b: 0 };
    tl.to(bo, { b: 1, duration: D * 0.85, ease: 'none', onUpdate: () => bend(cOut, W, Math.sin(bo.b * Math.PI) * 0.18) }, D * 0.05);

    st = { g, book, tl, pages, blank, leftMat, rightMat, fMat, flip, fs, W: W * 0.97, spread: 0, busy: false, ready: false,
      endPos, q0: camera.quaternion.clone(), t: 0, tiltX: 0, tiltY: 0, count: Math.ceil(total / 2) };
    addEventListener('keydown', onKey);
    addEventListener('wheel', onWheel, { passive: true });
  }

  const page = (i) => (i >= 0 && i < st.pages.length ? st.pages[i] : st.blank);

  // lật: dir = +1 trang sau, -1 trang trước
  function turn(dir) {
    if (!st || !st.ready || st.busy) return;
    const k = st.spread, n = k + dir;
    if (n < 0 || n >= st.count) return;
    st.busy = true;
    sfx.play('page_flip');
    const { flip, fs, fMat, W } = st;
    flip.visible = true;
    const o = { r: dir > 0 ? 0 : 1 };
    if (dir > 0) {
      // tờ phải (trang 2k+1) lật sang trái, mặt sau là trang trái mới (2n); trang phải mới lộ ra ngay
      fMat.uniforms.uFront.value = page(2 * k + 1);
      fMat.uniforms.uBack.value = page(2 * n);
      st.rightMat.map = page(2 * n + 1); st.rightMat.needsUpdate = true;
    } else {
      // tờ trái (trang 2k) lật về phải, mặt trước là trang phải cũ (2n+1); trang trái mới lộ ra ngay
      fMat.uniforms.uFront.value = page(2 * n + 1);
      fMat.uniforms.uBack.value = page(2 * k);
      st.leftMat.map = page(2 * n); st.leftMat.needsUpdate = true;
    }
    gsap.to(o, { r: dir > 0 ? 1 : 0, duration: BOOK_OPEN.flip, ease: 'power2.inOut',
      onUpdate: () => { flip.rotation.y = -Math.PI * o.r; bend(fs, W, Math.sin(o.r * Math.PI) * 0.45); },
      onComplete: () => {
        if (dir > 0) { st.leftMat.map = page(2 * n); st.leftMat.needsUpdate = true; }
        else { st.rightMat.map = page(2 * n + 1); st.rightMat.needsUpdate = true; }
        flip.visible = false;
        st.spread = n;
        st.busy = false;
      } });
  }
  const onKey = (e) => { if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1); };
  let wheelLock = 0;
  const onWheel = (e) => { const now = performance.now(); if (now < wheelLock) return; wheelLock = now + 450; turn(e.deltaY > 0 ? 1 : -1); };

  // bấm vào sách đang mở: nửa phải = trang sau, nửa trái = trang trước. Trả về true nếu trúng sách
  function click(ray) {
    if (!st) return false;
    const h = ray.intersectObject(st.g, true)[0];
    if (!h) return false;
    const local = st.g.worldToLocal(h.point.clone());
    turn(local.x >= 0 ? 1 : -1);
    return true;
  }

  // gập lại (chạy ngược) rồi trả cuốn sách 3D
  function close() {
    if (!st) return Promise.resolve();
    const s = st;
    st = null;
    removeEventListener('keydown', onKey);
    removeEventListener('wheel', onWheel);
    s.g.quaternion.copy(s.q0);
    s.g.position.copy(s.endPos);
    return new Promise((resolve) => {
      s.tl.timeScale(1.6).reverse();
      s.tl.eventCallback('onReverseComplete', () => {
        s.g.removeFromParent();
        s.g.traverse((m) => { m.geometry?.dispose(); });
        s.pages.forEach((t) => t.dispose());
        s.book.visible = true;
        resolve();
      });
    });
  }

  // sách đang mở: nghiêng rất nhẹ theo chuột + nhấp nhô
  function update(dt, mouse) {
    if (!st || !st.ready) return;
    st.t += dt;
    const k = 1 - Math.exp(-dt * 5), T = BOOK_OPEN.tilt;
    st.tiltY += ((mouse?.x ?? 0) * T - st.tiltY) * k;
    st.tiltX += (-(mouse?.y ?? 0) * T * 0.7 - st.tiltX) * k;
    st.g.quaternion.copy(st.q0).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(st.tiltX, st.tiltY, 0)));
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(st.q0);
    st.g.position.copy(st.endPos).addScaledVector(up, Math.sin(st.t * 1.4) * 0.01);
  }

  return { open, close, click, turn, update, setDim, get active() { return !!st; }, get group() { return st?.g; } };
}
