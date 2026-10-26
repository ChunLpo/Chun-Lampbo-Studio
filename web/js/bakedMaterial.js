// Vật liệu lightmap:  màu = màu gốc (texture UV0, hoặc atlas albedo UV1 cho vật liệu procedural)
//                           × lightmap (UV1) trộn ngày/đêm theo uMix.
// Lightmap HDR trong PNG: enc = (L / LM_SCALE)^(1/LM_POW)  ->  L = enc^LM_POW * LM_SCALE  (07_bake.py)
// Tone mapping AgX + exposure do renderer xử lý (giống Blender).
import * as THREE from 'three';

export const LM_SCALE = 16.0;
export const LM_POW = 4.0;

const vertex = /* glsl */ `
  attribute vec2 uv1;
  varying vec2 vUv0;
  varying vec2 vUv1;
  #ifdef GLOSSY
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  #endif
  #include <common>
  #include <logdepthbuf_pars_vertex>
  void main() {
    vUv0 = uv;
    vUv1 = uv1;
    #ifdef GLOSSY
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    #include <logdepthbuf_vertex>
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uAlbedo;     // texture gốc (UV0) hoặc atlas albedo (UV1)
  uniform bool uAlbedoOnUv1;
  uniform bool uHasAlbedo;
  uniform vec3 uColor;           // màu phẳng khi không có texture
  uniform sampler2D uLmDay;
  uniform sampler2D uLmNight;
  uniform sampler2D uLmLamp;
  uniform vec2 uLampK;
  uniform float uLampMinKeep;
  uniform float uLamp;
  uniform float uMix;
  uniform float uScale;
  uniform float uPow;
  uniform float uHighlight;
  uniform float uDim;
  uniform vec3 uFloorDay;
  uniform vec3 uFloorNight;
  uniform float uGain;
  uniform float uFlat;
  uniform vec3 uFlatLight;
  varying vec2 vUv0;
  varying vec2 vUv1;
  #ifdef GLOSSY
  // đồ bóng: phản chiếu ảnh chụp căn phòng (envProbe.js) theo độ nhám
  uniform samplerCube uEnvDay;
  uniform samplerCube uEnvNight;
  uniform float uRough;
  uniform float uMetal;
  uniform float uSpec;
  uniform float uEnvMaxLod;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  #endif
  #include <logdepthbuf_pars_fragment>
  vec3 decodeLm(vec3 e) { return pow(e, vec3(uPow)) * uScale; }
  void main() {
    #include <logdepthbuf_fragment>
    vec3 albedo = uColor;
    if (uHasAlbedo) albedo *= texture2D(uAlbedo, uAlbedoOnUv1 ? vUv1 : vUv0).rgb;
    vec3 light = mix(decodeLm(texture2D(uLmDay, vUv1).rgb), decodeLm(texture2D(uLmNight, vUv1).rgb), uMix);
    // đèn bàn tắt: trừ đi phần ánh sáng riêng của đèn (scripts/12_bake_lamp_off.py), ngày đèn yếu hơn -> nhân uLampK.x
    if (uLamp < 0.999) {
      vec3 lampL = decodeLm(texture2D(uLmLamp, vUv1).rgb) * mix(uLampK.x, uLampK.y, uMix);
      // giảm theo ĐỘ SÁNG (giữ màu gốc) – trừ từng kênh màu sẽ lệch màu ở vật nhỏ (ảnh đèn độ phân giải thấp)
      vec3 W = vec3(0.2126, 0.7152, 0.0722);
      float keep = clamp(1.0 - dot(lampL, W) / max(dot(light, W), 1e-4), uLampMinKeep, 1.0);
      vec3 cool = mix(vec3(1.0), vec3(0.86, 0.93, 1.12), (1.0 - keep) * uMix); // phần còn lại ban đêm ngả lạnh nhẹ
      light *= mix(1.0, keep, 1.0 - uLamp) * mix(vec3(1.0), cool, 1.0 - uLamp);
    }
    light = max(light, mix(uFloorDay, uFloorNight, uMix)); // sáng tối thiểu (lá mỏng bake ra quá tối)
    light *= uGain;                                         // làm tối/sáng riêng từng vật (LM_GAIN)
    light = mix(light, uFlatLight, uFlat);                  // vật đang nhấc lên: ánh sáng đều, không bóng môi trường
    vec3 col = albedo * light;
    #ifdef GLOSSY
    vec3 N = normalize(vWorldNormal) * (gl_FrontFacing ? 1.0 : -1.0);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 R = reflect(-V, N);
    float lod = uRough * uEnvMaxLod;
    vec3 env = mix(textureLod(uEnvDay, R, lod).rgb, textureLod(uEnvNight, R, lod).rgb, uMix);
    float NdV = clamp(dot(N, V), 0.0, 1.0);
    vec3 F0 = mix(vec3(0.04), albedo, uMetal);
    vec3 F = F0 + (max(vec3(1.0 - uRough), F0) - F0) * pow(1.0 - NdV, 5.0);
    float occ = clamp(dot(light, vec3(0.333)) * 3.0, 0.25, 1.0); // chỗ tối (bóng đổ) phản chiếu yếu hơn
    col = col * (1.0 - uMetal * 0.6) + env * F * uSpec * occ;
    #endif
    col += col * uHighlight * 0.35 + vec3(0.02) * uHighlight;
    col *= 1.0 - uDim * 0.55;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function loadTex(loader, url, srgb = true, onLoad = undefined) {
  const t = loader.load(url, onLoad, undefined, onLoad);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.flipY = false; // khớp UV glTF
  t.anisotropy = 4;
  return t;
}

/**
 * src: vật liệu gốc từ GLB (lấy map + color)
 * lm:  { day, night } lightmap của atlas
 * albedoAtlas: texture atlas albedo (dùng khi vật liệu procedural)
 */
export function makeLightmapMaterial(src, lm, albedoAtlas, gloss = null) {
  const useAtlas = !!src.userData?.albedo_bake;
  const map = useAtlas ? albedoAtlas : src.map;
  const glossy = !!(gloss && src.userData?.glossy);
  const glossUniforms = glossy ? {
    uEnvDay: { value: null },
    uEnvNight: { value: null },
    uRough: { value: THREE.MathUtils.clamp((src.userData.roughness ?? 0.4) * gloss.roughScale, gloss.minRough, 1) },
    uMetal: { value: src.userData.metallic ?? 0 },
    uSpec: { value: gloss.strength },
    uEnvMaxLod: { value: gloss.maxLod },
  } : {};
  return new THREE.ShaderMaterial({
    defines: glossy ? { GLOSSY: '' } : {},
    uniforms: {
      ...glossUniforms,
      uAlbedo: { value: map || null },
      uAlbedoOnUv1: { value: useAtlas },
      uHasAlbedo: { value: !!map },
      uColor: { value: useAtlas ? new THREE.Color(1, 1, 1) : (src.color?.clone() ?? new THREE.Color(1, 1, 1)) },
      uLmDay: { value: lm.day },
      uLmNight: { value: lm.night },
      uLmLamp: { value: lm.lamp || lm.night },
      uLampK: { value: new THREE.Vector2(0, 0) },  // 0 cho tới khi ảnh đèn tải xong
      uLampMinKeep: { value: 0.22 },
      uLamp: { value: 1 },
      uMix: { value: 0 },
      uScale: { value: LM_SCALE },
      uPow: { value: LM_POW },
      uHighlight: { value: 0 },
      uDim: { value: 0 },
      uFloorDay: { value: new THREE.Color(0, 0, 0) },
      uFloorNight: { value: new THREE.Color(0, 0, 0) },
      uGain: { value: 1 },
      uFlat: { value: 0 },
      uFlatLight: { value: new THREE.Color(1, 1, 1) },
    },
    vertexShader: vertex,
    fragmentShader: fragment,
    side: src.side,
  });
}

// Khung cảnh ngoài cửa sổ dựng từ panorama render của Chun (scripts/14_window_view_render.py):
//   trời (xoay chậm) + thành phố (ảnh có alpha) + lớp đèn đêm "thở" nhẹ. Mỗi điểm trên tấm nền -> tia nhìn -> toạ độ panorama
//   (cùng phép chiếu với scripts/13_pano_backdrop.py: khung camera của Chun phủ kín ô kính ở góc nhìn chính).
export function makeWindowView(T, meta, W) {
  const rad = Math.PI / 180;
  return new THREE.ShaderMaterial({
    uniforms: {
      uCityDay: { value: T.cityDay }, uCityNight: { value: T.cityNight }, uLights: { value: T.lights },
      uMix: { value: 0 }, uDim: { value: 0 }, uHighlight: { value: 0 }, uTime: { value: 0 },
      uVTop: { value: meta.vTop }, uPitch: { value: meta.pitchDeg * rad }, uT: { value: Math.tan(meta.hfovDeg * rad / 2) },
      uAspect: { value: meta.aspect },
      uBreath: { value: W.breath }, uBlur: { value: W.blur }, uCA: { value: W.aberration }, uNoise: { value: W.noise },
    },
    vertexShader: /* glsl */ `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uCityDay, uCityNight, uLights;
      uniform float uMix, uDim, uTime, uVTop, uPitch, uT, uAspect, uBreath, uBlur, uCA, uNoise;
      varying vec3 vW;
      const float PI = 3.14159265;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){
        // điểm trên tấm nền (toạ độ phòng) -> px trên ảnh nền 4096x2184 -> mặt phẳng ảnh của camera Chun
        float px = (vW.x + 11.25) / 22.5 * 4096.0;
        float py = (10.0 - vW.y) / 12.0 * 2184.0;
        float fh = 670.0, fw = fh * uAspect;
        float X = (px - 2435.5) / fw * 2.0 * uT;
        float Y = -(py - 1105.0) / fh * 2.0 * uT / uAspect;
        float cp = cos(uPitch), sp = sin(uPitch);
        float y2 = Y * cp + sp, z2 = -Y * sp + cp;
        float lon = atan(X, z2), lat = atan(y2, length(vec2(X, z2)));
        vec2 uv = vec2(0.5 + lon / (2.0 * PI), 0.5 - lat / PI);       // v = 0 trên cùng
        // ảnh panorama đã gồm cả trời (không xoay). Mờ (mip) + quang sai màu: kênh đỏ/xanh lệch nhẹ theo chiều ngang
        vec2 cu = vec2(uv.x, 1.0 - uv.y);
        vec2 ca = vec2(uCA, 0.0);
        vec3 cd = vec3(texture2D(uCityDay, cu + ca, uBlur).r, texture2D(uCityDay, cu, uBlur).g, texture2D(uCityDay, cu - ca, uBlur).b);
        vec3 cn = vec3(texture2D(uCityNight, cu + ca, uBlur).r, texture2D(uCityNight, cu, uBlur).g, texture2D(uCityNight, cu - ca, uBlur).b);
        vec3 li = texture2D(uLights, cu, uBlur).rgb;
        vec3 c = mix(cd, cn, uMix);
        // nhiễu hạt nhẹ (chuyển động) -> cảnh xa có chiều sâu, không phẳng như tranh
        c += (h(gl_FragCoord.xy + fract(uTime * 7.0) * 113.0) - 0.5) * uNoise;
        // đèn đêm "thở": nhịp chậm lệch pha theo vùng
        float b = sin(uTime * 1.1 + n(uv * vec2(60.0, 30.0)) * 6.283) * 0.5 + 0.5;
        c += li * (b - 0.5) * uBreath * uMix;
        c *= 1.0 - uDim * 0.55;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
    toneMapped: false,
  });
}

// Ảnh hiển thị thẳng (phong cảnh ngoài cửa): đã áp màu hiển thị trong Blender -> không tone map lại
export function makeDisplayCrossfade(dayTex, nightTex) {
  return new THREE.ShaderMaterial({
    uniforms: { uDay: { value: dayTex }, uNight: { value: nightTex }, uMix: { value: 0 },
      uHighlight: { value: 0 }, uDim: { value: 0 } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uDay, uNight; uniform float uMix, uDim; varying vec2 vUv;
      void main(){ vec3 c = mix(texture2D(uDay, vUv).rgb, texture2D(uNight, vUv).rgb, uMix) * (1.0 - uDim * 0.55);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
    toneMapped: false,
  });
}
