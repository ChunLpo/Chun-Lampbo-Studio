// Tìm hướng "mặt" của một vật từ hình dạng lưới (PCA): trục trải nhỏ nhất = pháp tuyến mặt phẳng chính.
// Dùng cho: nón sáng đèn bàn (trục chụp đèn), camera zoom nhìn thẳng mặt vật.
import * as THREE from 'three';

export function worldPoints(obj, max = 4000) {
  const pts = [];
  const v = new THREE.Vector3();
  obj.updateWorldMatrix(true, true);
  obj.traverse((m) => {
    if (!m.isMesh || !m.visible || m.userData.noFocus) return; // noFocus: vật phụ tạm (vd. giấy nhô lên khi rê chuột)
    const pos = m.geometry.attributes.position;
    const step = Math.max(1, Math.floor(pos.count / max));
    for (let i = 0; i < pos.count; i += step) pts.push(v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).clone());
  });
  return pts;
}

// -> { center, axes: [lớn, vừa, nhỏ], spread: [độ lệch chuẩn theo từng trục] }
export function pca(pts) {
  const c = pts.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(pts.length);
  const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const p of pts) {
    const d = [p.x - c.x, p.y - c.y, p.z - c.z];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] += d[i] * d[j] / pts.length;
  }
  const mul = (M, x) => new THREE.Vector3(
    M[0][0] * x.x + M[0][1] * x.y + M[0][2] * x.z,
    M[1][0] * x.x + M[1][1] * x.y + M[1][2] * x.z,
    M[2][0] * x.x + M[2][1] * x.y + M[2][2] * x.z);
  const power = (M, x0) => { let x = x0.clone(); for (let k = 0; k < 80; k++) x = mul(M, x).normalize(); return x; };
  const e1 = power(C, new THREE.Vector3(1, 0.31, 0.17));
  const l1 = mul(C, e1).dot(e1);
  const C2 = C.map((r, i) => r.map((x, j) => x - l1 * e1.getComponent(i) * e1.getComponent(j)));
  const e2 = power(C2, new THREE.Vector3(0.17, 0.31, 1).projectOnPlane(e1).normalize());
  const e3 = new THREE.Vector3().crossVectors(e1, e2).normalize();
  const sd = (e) => Math.sqrt(Math.max(0, mul(C, e).dot(e)));
  return { center: c, axes: [e1, e2, e3], spread: [sd(e1), sd(e2), sd(e3)] };
}
