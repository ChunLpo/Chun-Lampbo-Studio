// Vệt sáng dưới đèn bàn: nón sáng giả (cộng sáng, mờ ở mép và càng xuống càng nhạt) + bụi lấp lánh nhẹ.
// Cảm hứng: "fake volumetric light cone" (three.js forum / Codrops). Thông số: LAMP_CONE trong config.js
import * as THREE from 'three';
import { LAMP_CONE, OBJECTS } from './config.js';
import { worldPoints, pca } from './pca.js';

// Tâm + trục + bán kính miệng chụp đèn, tính từ hình dạng lưới (PCA): chụp đèn gần như cái đĩa
// -> hướng có độ trải nhỏ nhất chính là trục chiếu sáng.
function shadeFrame(mesh) {
  const pts = worldPoints(mesh, 1e9);
  const { center: c, axes } = pca(pts);
  const axis = axes[2].clone();                                              // trục chụp đèn
  if (axis.y > 0) axis.negate();                                             // chiếu xuống
  let r = 0;
  for (const p of pts) r = Math.max(r, p.clone().sub(c).projectOnPlane(axis).length());
  return { center: c, axis, radius: r };
}

export function createLampCone(scene, room) {
  const C = LAMP_CONE;
  const shade = room.byName[C.shadeMesh];
  const f = shade?.isMesh ? shadeFrame(shade) : null;
  const rTop = f ? f.radius * C.mouth : C.radiusTop;
  const rBottom = f ? rTop + C.height * C.spread : C.radiusBottom;
  const geo = new THREE.CylinderGeometry(rTop, rBottom, C.height, 48, 1, true);
  geo.translate(0, -C.height / 2, 0); // gốc toạ độ = đỉnh nón (chỗ bóng đèn)
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(...C.color) },
      uIntensity: { value: C.intensity.day },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying float vY; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main() {
        vY = uv.y;  // 1 = đỉnh (bóng đèn), 0 = đáy (mặt bàn)
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vP = wp.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uIntensity; uniform float uTime;
      varying float vY; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      void main() {
        float edge = pow(abs(dot(normalize(vN), normalize(vV))), 2.0);   // mờ ở mép nón
        float y = clamp(vY, 0.0, 1.0);
        float along = pow(y, 1.6) * smoothstep(0.0, 0.25, y);             // sáng gần đèn, nhạt dần xuống bàn
        float top = 1.0 - smoothstep(0.92, 1.0, y);                      // không lộ viền ở miệng chụp đèn
        // bụi lấp lánh rất nhẹ trôi chậm
        vec3 q = floor(vP * 60.0 + vec3(0.0, uTime * 0.6, 0.0));
        float dust = step(0.985, hash(q)) * 0.6;
        float a = edge * along * top * (1.0 + dust);
        gl_FragColor = vec4(max(uColor * uIntensity * a, 0.0), 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const cone = new THREE.Mesh(geo, mat);
  cone.name = 'lamp_cone_fx';
  cone.renderOrder = 10;
  if (f) {
    // đỉnh nón ở tâm miệng chụp đèn, trục nón trùng trục chụp đèn
    cone.position.copy(f.center).addScaledVector(f.axis, C.offset);
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), f.axis);
  } else {
    const bulb = room.byName[OBJECTS.lampBulb];
    if (bulb) {
      bulb.updateWorldMatrix(true, false);
      new THREE.Box3().setFromObject(bulb).getCenter(cone.position);
    }
    cone.rotation.set(C.tilt[0], 0, C.tilt[2]);
  }
  scene.add(cone);

  return {
    mesh: cone,
    setMood(v, lamp = 1) {
      mat.uniforms.uIntensity.value = THREE.MathUtils.lerp(C.intensity.day, C.intensity.night, v) * lamp;
      cone.visible = lamp > 0.01;
    },
    update(dt) { mat.uniforms.uTime.value += dt; },
  };
}
