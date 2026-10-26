// Chụp ảnh 1 model trong phòng (nền trong suốt) để làm hình minh hoạ cho bảng hướng dẫn.
// Dùng 1 renderer phụ (tạm thời), vật liệu dùng chung với cảnh -> đúng màu + ánh sáng bake.
import * as THREE from 'three';

// obj: object trong phòng · yaw/pitch: góc xoay (độ) so với hướng camera chính · lit: sáng viền như khi rê chuột
export function shootModels(mainRenderer, mainCamera, shots, size = 420) {
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1);
  r.setSize(size, size, false);
  r.setClearColor(0x000000, 0);
  r.outputColorSpace = mainRenderer.outputColorSpace;
  r.toneMapping = mainRenderer.toneMapping;
  r.toneMappingExposure = mainRenderer.toneMappingExposure;
  const out = {};
  for (const [key, { obj, yaw = 0, pitch = 14, lit = false, fill = 1.0 }] of Object.entries(shots)) {
    if (!obj) continue;
    try {
      obj.updateWorldMatrix(true, true);
      const scene = new THREE.Scene();
      const copy = obj.clone(true);
      copy.matrixAutoUpdate = false;
      copy.matrix.copy(obj.matrixWorld);
      scene.add(copy);
      copy.updateMatrixWorld(true);
      const sphere = new THREE.Box3().setFromObject(copy).getBoundingSphere(new THREE.Sphere());
      // hướng nhìn: từ camera chính tới vật, xoay ngang yaw độ, nâng lên pitch độ (nhìn 3/4 cho có khối)
      const dir = mainCamera.position.clone().sub(sphere.center).setY(0).normalize();
      dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(yaw));
      const p = THREE.MathUtils.degToRad(pitch);
      dir.multiplyScalar(Math.cos(p)).setY(Math.sin(p));
      const cam = new THREE.PerspectiveCamera(28, 1, 0.01, 100);
      const dist = (sphere.radius / Math.sin(THREE.MathUtils.degToRad(14))) / fill;
      cam.position.copy(sphere.center).addScaledVector(dir, dist);
      cam.lookAt(sphere.center);
      // sáng viền (uHighlight) chỉ trong lúc chụp, rồi trả lại như cũ
      const restore = [];
      if (lit) copy.traverse((m) => { const u = m.material?.uniforms?.uHighlight; if (u) { restore.push([u, u.value]); u.value = 1; } });
      r.render(scene, cam);
      out[key] = r.domElement.toDataURL('image/png');
      for (const [u, v] of restore) u.value = v;
    } catch (err) { console.warn('model shot', key, err); }
  }
  r.dispose();
  r.forceContextLoss();
  return out;
}
