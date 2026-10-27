// Camera: góc chính diện mặc định, xoay giới hạn, zoom khoá vài nấc, bay tới vật khi click.
//  - Xoay xa sang trái/phải/lên/xuống: máy quay tự tiến vào trong phòng (không xuyên tường) – CAMERA.bounds
//  - Zoom vào vật: nhìn thẳng mặt vật (tự tìm mặt chính của vật), vật chiếm ~CAMERA.focusFill khung hình
import * as THREE from 'three';
import gsap from 'gsap';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CAMERA } from './config.js';
import { worldPoints, pca } from './pca.js';

export function createCameraRig(renderer, glbCameras) {
  const camera = new THREE.PerspectiveCamera(CAMERA.fov, innerWidth / innerHeight, 0.1, 200);
  const home = {
    pos: new THREE.Vector3(...CAMERA.position),
    target: new THREE.Vector3(...CAMERA.target),
  };
  // ưu tiên CAM_front xuất từ Blender (khớp tuyệt đối với ảnh render)
  const camFront = glbCameras?.find((c) => c.name === 'CAM_front' || c.parent?.name === 'CAM_front');
  if (camFront) {
    camFront.updateWorldMatrix(true, false);
    home.pos.setFromMatrixPosition(camFront.matrixWorld);
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camFront.getWorldQuaternion(new THREE.Quaternion()));
    home.target.copy(home.pos).addScaledVector(dir, 12);
    camera.fov = camFront.fov;
  }
  camera.position.copy(home.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(home.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.rotateSpeed = 0.5;

  let homeMin = 0, homeMax = Infinity, locked = true;
  function lockToHome() {
    const off = home.pos.clone().sub(home.target);
    const sph = new THREE.Spherical().setFromVector3(off);
    const az = THREE.MathUtils.degToRad(CAMERA.orbitAzimuth);
    const po = THREE.MathUtils.degToRad(CAMERA.orbitPolar);
    controls.minAzimuthAngle = sph.theta - az;
    controls.maxAzimuthAngle = sph.theta + az;
    controls.minPolarAngle = Math.max(0.05, sph.phi - po);
    controls.maxPolarAngle = Math.min(Math.PI - 0.05, sph.phi + po);
    homeMin = controls.minDistance = sph.radius - CAMERA.zoomSteps * CAMERA.zoomStep;
    homeMax = controls.maxDistance = sph.radius + CAMERA.zoomSteps * CAMERA.zoomStep;
    locked = true;
  }
  lockToHome();
  function unlock() {
    locked = false;
    controls.minAzimuthAngle = -Infinity; controls.maxAzimuthAngle = Infinity;
    controls.minPolarAngle = 0; controls.maxPolarAngle = Math.PI;
    controls.minDistance = 0; controls.maxDistance = Infinity;
  }

  // khoảng cách xa nhất theo hướng hiện tại mà máy quay còn nằm trong phòng
  const bMin = new THREE.Vector3(...CAMERA.bounds.min), bMax = new THREE.Vector3(...CAMERA.bounds.max);
  const tmpDir = new THREE.Vector3();
  function roomLimit() {
    tmpDir.copy(camera.position).sub(controls.target).normalize();
    let r = Infinity;
    for (const k of ['x', 'y', 'z']) {
      const d = tmpDir[k], t = controls.target[k];
      if (d > 1e-4) r = Math.min(r, (bMax[k] - t) / d);
      else if (d < -1e-4) r = Math.min(r, (bMin[k] - t) / d);
    }
    return r;
  }
  // gọi mỗi khung hình trước controls.update(): xoay càng xa, máy quay càng tiến vào giữa phòng
  function update() {
    if (!locked) return;
    const lim = roomLimit();
    controls.maxDistance = Math.min(homeMax, lim);
    controls.minDistance = Math.min(homeMin, controls.maxDistance - 0.01);
  }

  let focused = null;

  // hướng nhìn thẳng mặt vật: trục mỏng nhất của vật (mặt tranh, mặt bảng...), quay về phía máy quay.
  // Vật nằm ngang (bảng vẽ, sổ): nhìn từ trên xuống, nghiêng nhẹ về phía người xem cho dễ nhìn.
  function faceDir(obj, flatTilt = CAMERA.flatTilt) {
    const pts = worldPoints(obj);
    if (pts.length < 3) return null; // mặt phẳng 4 đỉnh (vd. vùng vẽ Wacom) vẫn tính được
    const { center, axes, spread } = pca(pts);
    if (spread[2] > spread[1] * 0.55) { // vật khối (không dẹt): nhìn ngang, thẳng từ phía trước
      const d = home.pos.clone().sub(center); d.y = 0;
      return { center, dir: d.normalize(), size: spread };
    }
    const n = axes[2].clone();
    if (n.dot(home.pos.clone().sub(center)) < 0) n.negate();
    let up = null;
    if (Math.abs(n.y) > 0.85) { // nằm ngang -> nghiêng về phía người xem
      const toward = home.pos.clone().sub(center); toward.y = 0; toward.normalize();
      n.set(0, 1, 0).lerp(toward, Math.max(flatTilt, 0.015)).normalize(); // 0 = thẳng từ trên xuống
      // nhìn từ trên xuống: xoay khung hình theo cạnh ngắn của vật -> vật hiện thẳng hàng (cạnh dài nằm ngang)
      up = axes[1].clone().setY(0).normalize();
      if (up.dot(toward) > 0) up.negate(); // mép trên = phía xa người xem
    }
    return { center, dir: n, size: spread, up };
  }

  // bay tới 1 object
  //  straight (mặc định): nhìn thẳng mặt vật, vật chiếm CAMERA.focusFill khung hình
  //  dir/center/distance/exact: chỉ định tay (vd. nhìn thẳng màn hình máy tính)
  function focusOn(obj, { distance, offset = [0, 0, 0], dir: dirIn, center: centerIn, exact = false, fill = CAMERA.focusFill, flatTilt } = {}) {
    const box = new THREE.Box3().setFromObject(obj);
    let center = centerIn ? centerIn.clone() : box.getCenter(new THREE.Vector3());
    let dir = dirIn?.clone().normalize();
    let upTo = WORLD_UP;
    if (!dir) {
      const f = faceDir(obj, flatTilt);
      if (f) { dir = f.dir; if (f.up && flatTilt === 0) upTo = f.up; if (!centerIn) center = box.getCenter(new THREE.Vector3()); }
      else dir = home.pos.clone().sub(center).normalize();
    }
    tweenUp(upTo);
    let dist = distance;
    if (!exact) {
      // vừa khung: chiếu từng điểm của vật lên đúng 2 trục ngang / dọc của khung hình (kể cả khi khung xoay)
      const up = upTo.clone().projectOnPlane(dir);
      if (up.lengthSq() < 1e-6) up.set(0, 0, -1).projectOnPlane(dir);
      up.normalize();
      const right = new THREE.Vector3().crossVectors(up, dir).normalize();
      const pts = worldPoints(obj, 1500);
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z1 = -Infinity;
      const d = new THREE.Vector3();
      for (const p of pts) {
        d.copy(p).sub(center);
        const x = d.dot(right), y = d.dot(up), z = d.dot(dir);
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z1 = Math.max(z1, z);
      }
      if (pts.length) center.addScaledVector(right, (x0 + x1) / 2).addScaledVector(up, (y0 + y1) / 2); // vật nằm chính giữa khung
      else { x0 = y0 = -0.5; x1 = y1 = 0.5; z1 = 0; }
      const t = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      const fit = Math.max((y1 - y0) / 2 / t, (x1 - x0) / 2 / (t * camera.aspect)) / fill;
      dist = Math.max(fit + z1, distance ? Math.min(distance, fit + z1) : 0, CAMERA.focusMin);
    }
    const to = center.clone().addScaledVector(dir, dist).add(new THREE.Vector3(...offset));
    focused = obj;
    controls.enabled = false;
    unlock(); // bỏ giới hạn xoay/zoom của góc nhà, nếu không controls.update() kéo camera về
    return flyTo(to, center);
  }

  // hướng "lên" của khung hình (xoay khung khi nhìn thẳng từ trên xuống), chuyển mượt
  const WORLD_UP = new THREE.Vector3(0, 1, 0);
  function tweenUp(to, duration = 1.2) {
    gsap.killTweensOf(camera.up);
    gsap.to(camera.up, { x: to.x, y: to.y, z: to.z, duration, ease: 'power3.inOut', onUpdate: () => camera.up.normalize() });
  }

  function flyTo(pos, target, duration = 1.2) {
    gsap.killTweensOf(camera.position);
    gsap.killTweensOf(controls.target);
    return new Promise((resolve) => {
      const tl = gsap.timeline({ onComplete: resolve });
      tl.to(camera.position, { x: pos.x, y: pos.y, z: pos.z, duration, ease: 'power3.inOut' }, 0);
      tl.to(controls.target, { x: target.x, y: target.y, z: target.z, duration, ease: 'power3.inOut' }, 0);
    });
  }

  // mở trang: máy quay bắt đầu xa hơn, cao hơn, lệch sang 1 bên rồi trôi chậm vào góc mặc định (CAMERA.intro)
  async function intro() {
    const I = CAMERA.intro;
    if (!I) return;
    const off = home.pos.clone().sub(home.target);
    const sph = new THREE.Spherical().setFromVector3(off);
    sph.radius *= I.distance; sph.phi -= THREE.MathUtils.degToRad(I.up); sph.theta += THREE.MathUtils.degToRad(I.side);
    camera.position.copy(home.target).add(new THREE.Vector3().setFromSpherical(sph));
    controls.target.copy(home.target).add(new THREE.Vector3(0, I.lookUp, 0));
    controls.enabled = false;
    camera.lookAt(controls.target);
    await new Promise((resolve) => {
      const tl = gsap.timeline({ onComplete: resolve });
      tl.to(camera.position, { x: home.pos.x, y: home.pos.y, z: home.pos.z, duration: I.duration, ease: 'power2.inOut',
        onUpdate: () => camera.lookAt(controls.target) }, 0);
      tl.to(controls.target, { x: home.target.x, y: home.target.y, z: home.target.z, duration: I.duration, ease: 'power2.inOut' }, 0);
    });
    controls.enabled = true;
  }

  async function goHome() {
    focused = null;
    tweenUp(WORLD_UP);
    await flyTo(home.pos, home.target);
    lockToHome();
    controls.enabled = true;
  }

  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }

  return { camera, controls, focusOn, goHome, intro, resize, update, get focused() { return focused; } };
}
