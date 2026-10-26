// Bóng tiếp xúc mềm dưới đồ trên bàn.
// Mặt bàn được bake KHI ĐÃ GIẤU đồ di chuyển (07_bake.py) -> không có vết đen in sẵn;
// bóng ở đây là tấm mờ đi theo vật: nhấc vật lên thì bóng mờ đi, đặt xuống thì hiện lại.
import * as THREE from 'three';
import gsap from 'gsap';
import { OBJECTS } from './config.js';

const OPACITY = 0.55;
const DESK_ATLASES = new Set(['movable', 'glossy']);

let shadowTex;
function texture() {
  if (shadowTex) return shadowTex;
  const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
  const g = c.getContext('2d');
  g.filter = 'blur(14px)';
  g.fillStyle = '#000';
  g.beginPath();
  g.roundRect(26, 26, 76, 76, 18); // khối bo góc -> làm mờ thành bóng mềm
  g.fill();
  shadowTex = new THREE.CanvasTexture(c);
  shadowTex.colorSpace = THREE.SRGBColorSpace;
  return shadowTex;
}

function atlasOf(mesh) {
  return mesh.userData?.lm_atlas || mesh.material?.userData?.lm_atlas;
}

export function createContactShadows(room, scene) {
  const desk = room.byName.desk_table;
  if (!desk) return { list: [] };
  const deskTop = new THREE.Box3().setFromObject(desk).max.y;

  // nhóm gốc = node cấp cao nhất dưới scene glTF (vd. MUG_root, keyboard...)
  const topOf = (o) => { while (o.parent && o.parent !== room.root) o = o.parent; return o; };
  const targets = new Set();
  room.root.traverse((m) => {
    if (!m.isMesh || !DESK_ATLASES.has(atlasOf(m))) return;
    const book = OBJECTS.books.find((n) => room.byName[n] && (m === room.byName[n] || m.parent === room.byName[n]));
    targets.add(book ? room.byName[book] : topOf(m));
  });

  const list = [];
  for (const t of targets) {
    const box = new THREE.Box3().setFromObject(t);
    if (box.isEmpty() || Math.abs(box.min.y - deskTop) > 0.25) continue; // chỉ vật đặt trên mặt bàn
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const mat = new THREE.MeshBasicMaterial({
      map: texture(), transparent: true, opacity: OPACITY, depthWrite: false, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: -2,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    plane.rotation.x = -Math.PI / 2;
    plane.scale.set(size.x * 1.45, size.z * 1.45, 1);
    plane.position.set(center.x, deskTop + 0.004, center.z);
    plane.renderOrder = 1;
    plane.name = `shadow_${t.name}`;
    scene.add(plane);
    t.userData.contactShadow = plane;
    list.push(plane);
  }

  return {
    list,
    // vật được nhấc / đặt lại
    fade(obj, visible) {
      for (let o = obj; o; o = o.parent) {
        const s = o.userData?.contactShadow;
        if (s) { gsap.to(s.material, { opacity: visible ? OPACITY : 0, duration: 0.4 }); return; }
      }
    },
  };
}
