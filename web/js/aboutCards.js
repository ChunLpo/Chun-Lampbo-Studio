// About me: 4 tờ giấy xếp chồng trước mặt người xem. Bấm tờ trên cùng -> tờ đó rút ra rồi lùi xuống dưới cùng,
// tờ tiếp theo hiện lên. Ảnh từng tờ: ABOUT_CARDS trong config.js (để image: null = tờ giấy tạm có chữ).
import * as THREE from 'three';
import gsap from 'gsap';
import { ABOUT_CARDS } from './config.js';

const CW = 1200; // độ phân giải tờ giấy tạm (px)

function placeholder(card, i, n, aspect) {
  const H = Math.round(CW / aspect);
  const c = Object.assign(document.createElement('canvas'), { width: CW, height: H });
  const g = c.getContext('2d');
  g.fillStyle = card.color || '#f4ead5'; g.fillRect(0, 0, CW, H);
  g.strokeStyle = 'rgba(46,42,38,.12)'; g.lineWidth = 3;
  for (let y = 250; y < H - 60; y += 64) { g.beginPath(); g.moveTo(80, y); g.lineTo(CW - 80, y); g.stroke(); } // dòng kẻ
  g.fillStyle = '#2e2a26'; g.font = '800 92px Montserrat, sans-serif'; g.fillText(card.title, 80, 170);
  g.font = '600 42px Montserrat, sans-serif'; g.fillStyle = '#4d4236';
  (card.lines || []).forEach((t, k) => g.fillText(t, 80, 300 + k * 64));
  g.font = '700 36px Montserrat, sans-serif'; g.fillStyle = '#7a6a52'; g.fillText(`${i + 1} / ${n}`, CW - 190, H - 60);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createAboutCards(scene, camera) {
  const A = ABOUT_CARDS;
  const group = new THREE.Group();
  group.name = 'about_cards_fx';
  const loader = new THREE.TextureLoader();
  const cards = A.cards.map((card, i) => {
    const mat = new THREE.MeshBasicMaterial({ map: placeholder(card, i, A.cards.length, A.aspect), toneMapped: false, side: THREE.DoubleSide });
    if (card.image) loader.load(card.image, (t) => { t.colorSpace = THREE.SRGBColorSpace; mat.map = t; mat.needsUpdate = true; });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(A.aspect, 1), mat);
    m.renderOrder = 20;
    // bóng đổ nhẹ phía sau mỗi tờ
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(A.aspect * 1.04, 1.05),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false, toneMapped: false }));
    sh.position.set(0.025, -0.035, -0.004);
    sh.renderOrder = 19;
    m.add(sh);
    return m;
  });
  let order = cards.map((_, i) => i); // order[0] = tờ trên cùng
  let active = false, busy = false;

  // vị trí tờ thứ k trong chồng (k = 0 trên cùng)
  const slot = (k) => ({ x: k * 0.035, y: -k * 0.03, z: -k * 0.02, rz: [0, -0.035, 0.03, -0.02][k % 4] });
  function layout(instant = false) {
    order.forEach((ci, k) => {
      const m = cards[ci], s = slot(k);
      m.renderOrder = 20 + (cards.length - k) * 2; m.children[0].renderOrder = m.renderOrder - 1;
      if (instant) { m.position.set(s.x, s.y, s.z); m.rotation.set(0, 0, s.rz); }
      else {
        gsap.to(m.position, { x: s.x, y: s.y, z: s.z, duration: 0.45, ease: 'power2.out' });
        gsap.to(m.rotation, { z: s.rz, duration: 0.45, ease: 'power2.out' });
      }
    });
  }

  // đặt cả chồng giấy trước mặt camera, rộng ~A.fill khung hình
  function place() {
    const dist = A.distance;
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const visibleW = 2 * dist * t * camera.aspect, visibleH = 2 * dist * t;
    const s = Math.min(visibleW * A.fill / A.aspect, visibleH * A.fill * 1.1);
    group.scale.setScalar(s);
    group.position.copy(camera.position).add(new THREE.Vector3(0, 0, -dist).applyQuaternion(camera.quaternion));
    group.quaternion.copy(camera.quaternion);
  }

  return {
    get active() { return active; },
    meshes: cards,
    open() {
      if (active) return;
      active = true;
      order = cards.map((_, i) => i);
      cards.forEach((m) => group.add(m));
      layout(true);
      place();
      scene.add(group);
      // bay vào từ dưới lên
      const y0 = group.position.y;
      group.position.y -= 1.2;
      gsap.to(group.position, { y: y0, duration: 0.6, ease: 'back.out(1.4)' });
    },
    close() {
      if (!active) return;
      active = false;
      gsap.killTweensOf(group.position);
      scene.remove(group);
    },
    isTop: (mesh) => active && mesh === cards[order[0]],
    // rút tờ trên cùng ra (sang phải + lên), rồi đặt xuống dưới cùng
    next() {
      if (busy || !active) return;
      busy = true;
      const m = cards[order[0]];
      const tl = gsap.timeline({ onComplete: () => { busy = false; } });
      tl.to(m.position, { x: A.aspect * 0.85, y: 0.25, z: 0.05, duration: 0.35, ease: 'power2.in' })
        .to(m.rotation, { z: -0.25, duration: 0.35, ease: 'power2.in' }, 0)
        .add(() => { order.push(order.shift()); layout(); });
    },
  };
}
