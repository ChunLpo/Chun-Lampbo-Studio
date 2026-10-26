// Mưa trên kính cửa sổ (mood đêm) – kiểu "giọt nước trên kính" chân thực:
//   - kính đọng hơi nước: phố bên ngoài nhìn qua bị nhòe
//   - giọt nước = thấu kính nhỏ: nhìn xuyên thấy phố NÉT và LỘN NGƯỢC, viền giọt tối, có đốm sáng nhỏ
//   - giọt lăn xuống theo kiểu khựng – trượt, để lại vệt kính trong + vài hạt nước nhỏ
// Kính "nhìn" thẳng ảnh nền cửa sổ (window_backdrop) theo tia nhìn từ máy quay -> khúc xạ đúng phối cảnh.
// Ý tưởng tham khảo: "Raindrops on glass" (YeHaike) / "Heartfelt" (BigWings) trên Shadertoy – code tự viết lại.
// Thông số: RAIN trong config.js
import * as THREE from 'three';
import { RAIN, OBJECTS } from './config.js';

export function createRain(room) {
  const glass = room.byName[OBJECTS.glass];
  const bd = room.byName[OBJECTS.backdrop];
  const streaks = room.byName[OBJECTS.rain];
  if (streaks) streaks.visible = false; // tấm vệt mưa tĩnh cũ
  if (!glass?.isMesh || !bd?.isMesh || !bd.material.uniforms?.uNight) return { setMood() {}, update() {} };

  // lùi tấm kính ra sau khung cửa sổ -> khung luôn vẽ đè lên kính (kính giờ phủ kín ảnh phố)
  const wp = glass.getWorldPosition(new THREE.Vector3());
  wp.z += RAIN.glassShift;
  glass.parent.worldToLocal(wp);
  glass.position.copy(wp);
  glass.updateMatrixWorld(true);

  const gb = new THREE.Box3().setFromObject(glass);
  const bb = new THREE.Box3().setFromObject(bd);
  const bu = bd.material.uniforms;

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uI: { value: 0 },
      uDay: bu.uDay, uNight: bu.uNight, uMix: bu.uMix, uDim: bu.uDim, // dùng chung với ảnh nền
      uMin: { value: new THREE.Vector2(gb.min.x, gb.min.y) }, uSize: { value: new THREE.Vector2(gb.max.x - gb.min.x, gb.max.y - gb.min.y) },
      uBdMin: { value: new THREE.Vector2(bb.min.x, bb.min.y) }, uBdSize: { value: new THREE.Vector2(bb.max.x - bb.min.x, bb.max.y - bb.min.y) },
      uBdZ: { value: bb.min.z },
      uFog: { value: RAIN.fog }, uRefract: { value: RAIN.refract }, uAmount: { value: RAIN.amount }, uDrop: { value: RAIN.dropSize },
      uFogTint: { value: new THREE.Color(...RAIN.fogTint) },
    },
    vertexShader: /* glsl */ `varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uI, uMix, uDim, uFog, uRefract, uAmount, uBdZ, uDrop;
      uniform sampler2D uDay, uNight;
      uniform vec2 uMin, uSize, uBdMin, uBdSize;
      uniform vec3 uFogTint;
      varying vec3 vP;

      vec3 rnd3(vec2 p){
        vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
        q += dot(q, q.yxz + 33.33);
        return fract((q.xxy + q.yxx) * q.zyx);
      }

      // 1 giọt dạng vòm: d = khoảng cách tới tâm (đơn vị đều), rad = bán kính
      // trả về (độ nghiêng mặt giọt xy, độ phủ)
      vec3 dome(vec2 d, float rad){
        float q = length(d) / max(rad, 1e-4);
        float aa = fwidth(q) * 1.2 + 0.02;
        float m = 1.0 - smoothstep(1.0 - aa, 1.0, q);
        float h = sqrt(max(1.0 - q * q, 0.06));
        return vec3(d / max(rad, 1e-4) / h * m, m);
      }

      // giọt đọng đứng yên: hiện dần, đọng một lúc, khô đi
      vec3 beads(vec2 uv, float scale, float seed, float density){
        vec2 g = uv * scale + seed;
        vec2 id = floor(g), f = fract(g) - 0.5;
        vec3 r = rnd3(id + seed * 7.13);
        if (r.z > density) return vec3(0.0);
        vec2 c = (r.xy - 0.5) * 0.45;
        float life = fract(uTime * (0.02 + 0.03 * r.y) + r.x * 5.0);
        float rad = mix(0.1, 0.3, r.y * r.y) * smoothstep(0.0, 0.06, life) * mix(1.0, 0.55, smoothstep(0.6, 1.0, life));
        vec2 d = f - c;
        float a = atan(d.y, d.x);
        rad *= 1.0 + 0.09 * sin(a * 3.0 + r.x * 6.28) + 0.05 * sin(a * 5.0 + r.y * 6.28); // viền không tròn đều
        d.y *= d.y < 0.0 ? 0.88 : 1.08;                                                     // nặng phía dưới
        return dome(d, rad);
      }

      // giọt lăn: trả về (nghiêng xy, độ phủ giọt, vệt kính trong)
      vec4 runners(vec2 uv, float scale, float seed, float density){
        const float tall = 4.0;                    // ô cao gấp 4 lần rộng
        vec2 g = uv * scale;
        float col = floor(g.x);
        vec3 rc = rnd3(vec2(col, seed));
        float v = mix(0.12, 0.3, rc.x);           // tốc độ trung bình (ô / giây)
        float gy = g.y / tall + rc.y * 13.0 + uTime * v;
        vec2 id = vec2(col, floor(gy));
        vec3 r = rnd3(id * 1.37 + seed);
        if (r.z > density) return vec4(0.0);
        vec2 f = vec2(fract(g.x) - 0.5, fract(gy));
        // khựng – trượt: dao động nhẹ cộng với tốc độ đều, không bao giờ chạy ngược lên
        float w = 2.2 + 2.0 * r.x;
        float yl = 0.45 + 0.9 * v / w * sin(uTime * w + r.y * 6.28) * 1.0;
        float xl = (r.y - 0.5) * 0.4 + 0.06 * sin(uv.y * scale * 3.0 + r.x * 6.28) + 0.03 * sin(uv.y * scale * 7.1 + r.z * 6.28);
        float rad = mix(0.16, 0.3, r.x);
        vec2 d = vec2(f.x - xl, (f.y - yl) * tall);
        d.y *= d.y > 0.0 ? 0.62 : 1.05;            // đuôi kéo dài phía trên
        vec3 drop = dome(d, rad);
        // vệt phía trên giọt: kính trong (hết đọng hơi nước), mờ dần lên trên
        float above = (f.y - yl) * tall;
        float fade = smoothstep(0.0, 0.25, above) * (1.0 - smoothstep(0.0, tall * 0.85, above));
        float tw = rad * 0.4 * (1.0 - smoothstep(0.0, tall, above) * 0.6);
        float trail = (1.0 - smoothstep(tw * 0.6, tw, abs(f.x - xl))) * step(0.0, above) * (1.0 - smoothstep(tall * 0.5, tall * 0.95, above));
        // vài hạt nhỏ còn sót lại trên vệt
        float k = uv.y * scale * 2.5;
        vec2 dd = vec2(f.x - xl, (fract(k) - 0.5) / 2.5 * 1.0);
        vec3 rk = rnd3(vec2(col, floor(k)) + seed);
        vec3 bit = dome(dd, rad * 0.32 * rk.x * fade) * step(0.45, rk.y) * step(0.0, above - rad);
        return vec4(drop.xy + bit.xy, max(drop.z, bit.z), trail);
      }

      vec3 backdrop(vec2 hit, float lod){
        vec2 buv = vec2((hit.x - uBdMin.x) / uBdSize.x, 1.0 - (hit.y - uBdMin.y) / uBdSize.y);
        return mix(textureLod(uDay, buv, lod).rgb, textureLod(uNight, buv, lod).rgb, uMix);
      }

      void main(){
        vec2 uv = (vP.xy - uMin) / uSize.y / uDrop; // đơn vị đều theo chiều cao kính; uDrop nhỏ = giọt nhỏ
        vec3 s1 = beads(uv, 42.0, 1.0, 0.55 * uAmount);
        vec3 s2 = beads(uv, 95.0, 5.0, 0.7 * uAmount);
        vec4 r1 = runners(uv, 9.0, 3.0, 0.6 * uAmount);
        vec4 r2 = runners(uv + 0.37, 14.0, 9.0, 0.45 * uAmount);
        vec2 n = s1.xy + s2.xy + r1.xy + r2.xy;
        float drop = clamp(s1.z + s2.z + r1.z + r2.z, 0.0, 1.0);
        float clear = max(r1.w, r2.w);

        // tia nhìn -> ảnh nền; trong giọt: bẻ cong mạnh (thấu kính, ảnh lộn ngược)
        vec3 dir = normalize(vP - cameraPosition);
        dir.xy -= n * uRefract * drop;
        vec2 hit = vP.xy + dir.xy * ((uBdZ - vP.z) / dir.z);
        float lod = mix(uFog, 0.3, max(drop, clear * 0.7));
        vec3 c = backdrop(hit, lod);

        // kính đọng hơi nước: hơi xám, hơi sáng lên vì ánh phòng hắt vào
        float fogAmt = (1.0 - drop) * (1.0 - clear * 0.8);
        float luma = dot(c, vec3(0.3, 0.59, 0.11));
        c = mix(c, mix(vec3(luma), c, 0.85) * 0.9 + uFogTint * 0.02, fogAmt);
        // viền giọt tối + đốm sáng nhỏ
        float edge = smoothstep(0.9, 2.6, length(n));
        c *= 1.0 - 0.55 * edge * drop;
        vec3 nn = normalize(vec3(-n * 0.6, 1.0));
        c += pow(max(dot(nn, normalize(vec3(-0.35, 0.55, 0.75))), 0.0), 60.0) * 0.35 * drop;

        gl_FragColor = vec4(c * (1.0 - uDim * 0.55), uI);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
  glass.material = mat;
  glass.userData.rainFx = false; // không để mood.js đặt opacity kiểu cũ
  glass.renderOrder = 7;

  return {
    material: mat,
    setMood(v) { mat.uniforms.uI.value = RAIN.intensity * THREE.MathUtils.smoothstep(v, 0.4, 1.0); glass.visible = v > 0.01; },
    update(dt) { mat.uniforms.uTime.value += dt; },
  };
}
