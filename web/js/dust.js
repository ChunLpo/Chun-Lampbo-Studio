// Hạt bụi lơ lửng trong vệt nắng (ban ngày), mờ dần khi chuyển đêm.
import * as THREE from 'three';

export function createDust(scene, count = 220) {
  // vùng nắng trên bàn (toạ độ web: x, y = cao, z = về phía camera)
  const box = { x: [-1.2, 3.2], y: [2.6, 5.6], z: [-1.2, 1.0] };
  const g = new THREE.BufferGeometry();
  const p = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    p[i * 3] = THREE.MathUtils.randFloat(...box.x);
    p[i * 3 + 1] = THREE.MathUtils.randFloat(...box.y);
    p[i * 3 + 2] = THREE.MathUtils.randFloat(...box.z);
    seed[i] = Math.random() * 100;
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float seed; uniform float uTime; varying float vA;
      void main() {
        vec3 q = position + vec3(sin(uTime * .2 + seed) * .15, sin(uTime * .13 + seed * 1.7) * .2, cos(uTime * .17 + seed) * .15);
        vec4 mv = modelViewMatrix * vec4(q, 1.0);
        gl_PointSize = (1.5 + fract(seed) * 2.5) * 12.0 / -mv.z;
        vA = .35 + .65 * fract(seed * 3.1);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uOpacity; varying float vA;
      void main() { float d = length(gl_PointCoord - .5); gl_FragColor = vec4(1.0, .85, .6, smoothstep(.5, 0., d) * vA * uOpacity * .35); }`,
  });
  const pts = new THREE.Points(g, mat);
  scene.add(pts);
  return { update(dt, night) { mat.uniforms.uTime.value += dt; mat.uniforms.uOpacity.value = 1 - night; } };
}
