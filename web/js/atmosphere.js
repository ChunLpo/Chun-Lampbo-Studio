// Không khí cozy: tia nắng qua cửa sổ (ban ngày) + quầng sáng cửa sổ + bụi lơ lửng trôi chậm,
// bụi sáng lên khi nằm trong tia nắng hoặc trong nón sáng đèn bàn. Thông số: ATMOS trong config.js
// Cảm hứng: "god rays / volumetric light shafts" giả bằng khối cộng sáng + nhiễu trôi (không tốn ray-march).
import * as THREE from 'three';
import { ATMOS, OBJECTS } from './config.js';

const NOISE = /* glsl */ `
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }`;

export function createAtmosphere(scene, room, cone) {
  const A = ATMOS;
  const sunDir = new THREE.Vector3(...A.sunDir).normalize();
  const glass = room.byName[OBJECTS.glass];
  const gb = glass ? new THREE.Box3().setFromObject(glass) : new THREE.Box3(new THREE.Vector3(-0.17, 2.96, -1.31), new THREE.Vector3(3.71, 5.62, -1.31));
  const win = { x0: gb.min.x, x1: gb.max.x, y0: gb.min.y, y1: gb.max.y, z: gb.max.z };

  // ---------------------------------------------------------------- tia nắng: khối kéo dài từ ô cửa theo hướng nắng
  const L = A.beamLength;
  const c0 = [[win.x0, win.y0], [win.x1, win.y0], [win.x1, win.y1], [win.x0, win.y1]].map(([x, y]) => new THREE.Vector3(x, y, win.z + 0.01));
  const c1 = c0.map((p) => p.clone().addScaledVector(sunDir, L));
  const pos = [], tt = [];
  const quad = (a, b, c, d, ta, tb, tc, td) => { pos.push(...a.toArray(), ...b.toArray(), ...c.toArray(), ...a.toArray(), ...c.toArray(), ...d.toArray()); tt.push(ta, tb, tc, ta, tc, td); };
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(c0[i], c0[j], c1[j], c1[i], 0, 0, 1, 1); } // 4 mặt bên
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  bg.setAttribute('aT', new THREE.Float32BufferAttribute(tt, 1));
  bg.computeVertexNormals();
  const beamMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uI: { value: 0 }, uColor: { value: new THREE.Color(...A.beamColor) },
      uWin: { value: new THREE.Vector4(win.x0, win.x1, win.y0, win.y1) }, uZ: { value: win.z }, uDir: { value: sunDir } },
    vertexShader: /* glsl */ `
      attribute float aT; varying float vT; varying vec3 vP; varying vec3 vN; varying vec3 vV;
      void main(){ vT = aT; vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix)*normal);
        vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uI, uZ; uniform vec3 uColor, uDir; uniform vec4 uWin;
      varying float vT; varying vec3 vP; varying vec3 vN; varying vec3 vV;
      ${NOISE}
      void main(){
        // chiếu điểm ngược về mặt kính -> toạ độ trên ô cửa (để tạo các vệt tia + bóng song cửa)
        vec3 q = vP - uDir * ((vP.z - uZ) / uDir.z);
        vec2 w = vec2((q.x - uWin.x) / (uWin.y - uWin.x), (q.y - uWin.z) / (uWin.w - uWin.z));
        // (smoothstep luôn để cạnh nhỏ trước – ngược chiều sẽ ra màu lỗi đen trên một số card)
        float edge = smoothstep(0.0, 0.12, w.x) * (1.0 - smoothstep(0.88, 1.0, w.x)) * smoothstep(0.0, 0.15, w.y) * (1.0 - smoothstep(0.85, 1.0, w.y));
        float mull = smoothstep(0.03, 0.06, abs(w.x - 0.5)); // song cửa giữa chặn sáng
        float shafts = 0.55 + 0.45 * n(vec2(w.x * 9.0 + uTime * 0.05, w.y * 2.0));
        float drift = 0.75 + 0.25 * n(vec2(w.x * 3.0 - uTime * 0.08, vT * 4.0 - uTime * 0.12)); // không khí trôi nhẹ
        float along = smoothstep(0.0, 0.08, vT) * pow(1.0 - vT, 1.6);
        float soft = pow(clamp(abs(dot(normalize(vN + 1e-5), normalize(vV))), 0.0, 1.0), 1.5); // mờ ở mép khối
        along = clamp(along, 0.0, 1.0);
        float a = uI * edge * mull * shafts * drift * along * soft;
        if (!(a >= 0.0) || a > 10.0) a = 0.0; // chặn NaN (NaN bị bloom loang thành mảng đen)
        gl_FragColor = vec4(uColor * clamp(a, 0.0, 1.0), 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const beam = new THREE.Mesh(bg, beamMat);
  beam.name = 'sun_beam_fx';
  beam.renderOrder = 9;
  scene.add(beam);

  // ---------------------------------------------------------------- quầng sáng ô cửa (ban ngày "glow" như ánh đèn)
  const glowMat = new THREE.ShaderMaterial({
    uniforms: { uI: { value: 0 }, uColor: { value: new THREE.Color(...A.windowGlowColor) } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uI; uniform vec3 uColor; varying vec2 vUv;
      void main(){
        // chỉ sáng TRONG ô cửa (không loang lên tường): sáng mạnh sát khung, dịu ở giữa -> bloom tự toả quanh cửa
        vec2 d = abs(vUv - 0.5) * 2.0;                 // 0 giữa -> 1 mép ô cửa
        float m = max(d.x, d.y);
        float rim = smoothstep(0.55, 1.0, m);
        float a = 0.45 + 0.9 * rim;
        gl_FragColor = vec4(uColor * a * uI, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const gw = (win.x1 - win.x0) * A.windowGlowSpread, gh = (win.y1 - win.y0) * A.windowGlowSpread;
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), glowMat);
  glow.position.set((win.x0 + win.x1) / 2, (win.y0 + win.y1) / 2, win.z + 0.03);
  glow.name = 'window_glow_fx';
  glow.renderOrder = 8;
  scene.add(glow);

  // ---------------------------------------------------------------- bụi
  const N = A.dust.count, box = A.dust.box;
  const p = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    p[i * 3] = THREE.MathUtils.randFloat(box.min[0], box.max[0]);
    p[i * 3 + 1] = THREE.MathUtils.randFloat(box.min[1], box.max[1]);
    p[i * 3 + 2] = THREE.MathUtils.randFloat(box.min[2], box.max[2]);
    seed[i] = Math.random() * 100;
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.BufferAttribute(p, 3));
  dg.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const coneMesh = cone?.mesh;
  const apex = coneMesh ? coneMesh.position.clone() : new THREE.Vector3(-1.9, 3.7, 0);
  const axis = coneMesh ? new THREE.Vector3(0, -1, 0).applyQuaternion(coneMesh.quaternion) : new THREE.Vector3(0, -1, 0);
  const dustMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uSun: { value: 0 }, uLamp: { value: 0 }, uAir: { value: A.dust.air },
      uWin: { value: new THREE.Vector4(win.x0, win.x1, win.y0, win.y1) }, uZ: { value: win.z }, uDir: { value: sunDir },
      uApex: { value: apex }, uAxis: { value: axis }, uLampLen: { value: A.dust.lampReach },
      uSunC: { value: new THREE.Color(...A.beamColor) }, uLampC: { value: new THREE.Color(1.0, 0.7, 0.42) },
      uSize: { value: A.dust.size },
    },
    vertexShader: /* glsl */ `
      attribute float seed;
      uniform float uTime, uSun, uLamp, uAir, uZ, uLampLen, uSize; uniform vec4 uWin; uniform vec3 uDir, uApex, uAxis, uSunC, uLampC;
      varying vec3 vC; varying float vA;
      void main(){
        // trôi rất chậm + bay lên nhẹ (không khí ấm), quấn lại trong hộp
        vec3 q = position + vec3(sin(uTime*.11 + seed)*.25, mod(uTime*.03 + seed*.37, 1.0)*.6 - .3 + sin(uTime*.17 + seed*1.3)*.12, cos(uTime*.09 + seed*.7)*.25);
        // trong tia nắng?
        vec3 b = q - uDir * ((q.z - uZ) / uDir.z);
        float inSun = step(0.0, (q.z - uZ) / uDir.z) * step(uWin.x, b.x) * step(b.x, uWin.y) * step(uWin.z, b.y) * step(b.y, uWin.w);
        // trong nón đèn?
        vec3 d = q - uApex; float t = dot(d, uAxis);
        float inLamp = step(0.0, t) * step(t, uLampLen) * (1.0 - smoothstep(0.35, 0.6, length(d - uAxis * t) / max(t, .05)));
        float tw = 0.6 + 0.4 * sin(uTime * (1.5 + fract(seed) * 2.0) + seed * 6.0); // lấp lánh
        vec3 col = vec3(1.0, .93, .82) * uAir + uSunC * inSun * uSun * 1.6 + uLampC * inLamp * uLamp * 1.4;
        vC = col * tw;
        vA = .35 + .65 * fract(seed * 3.1);
        vec4 mv = modelViewMatrix * vec4(q, 1.0);
        gl_PointSize = (1.0 + fract(seed * 7.0) * 2.2) * uSize / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vC; varying float vA;
      void main(){ float d = length(gl_PointCoord - .5); float a = (1.0 - smoothstep(0.0, 0.5, d)) * vA; gl_FragColor = vec4(vC * a, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const dust = new THREE.Points(dg, dustMat);
  dust.name = 'dust_fx';
  dust.frustumCulled = false;
  scene.add(dust);

  return {
    setMood(v, lamp = 1) {
      const day = 1 - v;
      beamMat.uniforms.uI.value = A.beamIntensity * day;
      glowMat.uniforms.uI.value = A.windowGlow * day;
      beam.visible = day > 0.01; glow.visible = day > 0.01;
      dustMat.uniforms.uSun.value = day;
      dustMat.uniforms.uLamp.value = lamp * THREE.MathUtils.lerp(A.dust.lampDay, 1, v);
      dustMat.uniforms.uAir.value = A.dust.air * THREE.MathUtils.lerp(1, A.dust.airNight, v);
    },
    update(dt) {
      beamMat.uniforms.uTime.value += dt;
      dustMat.uniforms.uTime.value += dt;
    },
  };
}
