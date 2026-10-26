// Mưa ngoài cửa sổ (mood đêm): shader trên tấm kính cửa sổ
//   - mưa rơi phía ngoài: nhiều lớp vệt mảnh rơi nhanh (lớp xa mờ, lớp gần rõ)
//   - giọt nước đọng trên kính, thỉnh thoảng trượt xuống để lại vệt
// Cảm hứng: "Heartfelt" (Martijn Steinrucken, Shadertoy) – bản rút gọn, không cần khúc xạ ảnh nền.
import * as THREE from 'three';
import { RAIN, OBJECTS } from './config.js';

export function createRain(room) {
  const glass = room.byName[OBJECTS.glass];
  const streaks = room.byName[OBJECTS.rain];
  if (streaks) streaks.visible = false; // tấm vệt mưa tĩnh cũ
  if (!glass?.isMesh) return { setMood() {}, update() {} };
  const b = new THREE.Box3().setFromObject(glass);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uI: { value: 0 },
      uMin: { value: new THREE.Vector2(b.min.x, b.min.y) }, uSize: { value: new THREE.Vector2(b.max.x - b.min.x, b.max.y - b.min.y) },
      uColor: { value: new THREE.Color(...RAIN.color) },
    },
    vertexShader: /* glsl */ `varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uI; uniform vec2 uMin, uSize; uniform vec3 uColor; varying vec3 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      // mưa rơi: vệt mảnh theo cột ngẫu nhiên
      float streak(vec2 uv, float density, float speed, float len, float seed){
        uv.x += uv.y * 0.04;                       // hơi xiên theo gió
        vec2 g = vec2(uv.x * density, uv.y * density * 0.25 + uTime * speed);
        vec2 id = floor(g), f = fract(g);
        float r = h(id + seed);
        float x = abs(f.x - (0.2 + 0.6 * r));
        float line = (1.0 - smoothstep(0.0, 0.06, x)) * smoothstep(0.0, len, f.y) * smoothstep(len + 0.25, len, f.y);
        return line * step(0.55, h(id * 1.7 + seed)); // chỉ một phần cột có hạt mưa
      }
      // giọt đọng trên kính + giọt trượt có vệt
      float drops(vec2 uv, float scale, float seed){
        vec2 g = uv * scale; vec2 id = floor(g), f = fract(g);
        float r = h(id + seed);
        float slide = fract(uTime * (0.05 + 0.08 * r) + r);           // vị trí trượt
        bool moving = r > 0.72;
        vec2 c = vec2(0.25 + 0.5 * h(id * 3.1 + seed), moving ? 1.0 - slide : 0.3 + 0.5 * h(id * 5.7));
        vec2 d = (f - c) * vec2(1.0, 1.4);
        float l = length(d);
        float drop = (1.0 - smoothstep(0.035, 0.075, l)) * (0.6 + 0.4 * r);
        float rim = (1.0 - smoothstep(0.06, 0.075, l)) - (1.0 - smoothstep(0.045, 0.06, l));
        float trail = moving ? (1.0 - smoothstep(0.0, 0.03, abs(f.x - c.x))) * smoothstep(c.y, c.y + 0.35, f.y) * step(c.y, f.y) * 0.35 : 0.0;
        return drop * 0.5 + rim * 0.8 + trail;
      }
      void main(){
        vec2 uv = (vP.xy - uMin) / uSize.y;          // giữ tỉ lệ vuông
        float far = streak(uv, 70.0, 6.0, 0.5, 1.0) * 0.35 + streak(uv, 40.0, 4.5, 0.6, 7.0) * 0.55;
        float near = streak(uv, 22.0, 3.2, 0.7, 13.0);
        float d = drops(uv, 9.0, 3.0) + drops(uv * 1.7, 9.0, 11.0) * 0.6;
        float a = (far + near * 0.9) * ${RAIN.streaks.toFixed(2)} + d * ${RAIN.drops.toFixed(2)};
        gl_FragColor = vec4(uColor, clamp(a, 0.0, 1.0) * uI);
      }`,
    transparent: true, depthWrite: false,
  });
  glass.material = mat;
  glass.userData.rainFx = false; // không để mood.js đặt opacity kiểu cũ
  glass.renderOrder = 7;

  return {
    setMood(v) { mat.uniforms.uI.value = RAIN.intensity * THREE.MathUtils.smoothstep(v, 0.4, 1.0); glass.visible = v > 0.01; },
    update(dt) { mat.uniforms.uTime.value += dt; },
  };
}
