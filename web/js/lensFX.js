// Hậu kỳ (làm trên ảnh đã chuyển sang màu hiển thị):
//  1. Nâng vùng tối + nhuộm màu theo mood (LUÔN bật)          -> GRADE trong config.js
//  2. Ống kính analog: quang sai màu, mờ viền, vignette, hạt film -> nút FX (on / low / off)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { HorizontalBlurShader } from 'three/addons/shaders/HorizontalBlurShader.js';
import { VerticalBlurShader } from 'three/addons/shaders/VerticalBlurShader.js';
import { CopyShader } from 'three/addons/shaders/CopyShader.js';
import gsap from 'gsap';
import { LENS, FX_DEFAULT, GRADE, BLOOM, BOOK_OPEN } from './config.js';

// vẽ riêng 1 lớp (layer) của cảnh
class LayerPass extends RenderPass {
  constructor(scene, camera, layer, overlay = false) { super(scene, camera); this.layer = layer; this.overlay = overlay; }
  render(...a) {
    const m = this.camera.layers.mask, bg = this.scene.background;
    this.camera.layers.set(this.layer);
    if (this.overlay) this.scene.background = null; // lớp vẽ chồng: không vẽ lại nền (sẽ che mất phòng)
    super.render(...a);
    this.scene.background = bg;
    this.camera.layers.mask = m;
  }
}

const OFF = { caCenter: 0, caEdge: 0, grain: 0, vignette: 0, edgeBlur: 0 };

const FinalShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uLift: { value: GRADE.day.lift },
    uLiftColor: { value: new THREE.Color(...GRADE.day.color) },
    caCenter: { value: 0 }, caEdge: { value: 0 }, grain: { value: 0 }, vignette: { value: 0 }, edgeBlur: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime, uLift, caCenter, caEdge, grain, vignette, edgeBlur;
    uniform vec3 uLiftColor;
    uniform vec2 uRes;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 c = vUv - 0.5;
      float r = length(c * vec2(uRes.x / uRes.y, 1.0)) / 0.9;
      float ca = mix(caCenter, caEdge, clamp(r * r, 0.0, 1.0));
      vec2 dir = normalize(c + 1e-5) * ca;
      vec3 col = vec3(texture2D(tDiffuse, vUv + dir).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - dir).b);
      if (edgeBlur > 0.0) {
        float b = smoothstep(0.45, 1.0, r) * edgeBlur * 2.5 / uRes.y;
        vec3 blur = (texture2D(tDiffuse, vUv + vec2(b, 0.0)).rgb + texture2D(tDiffuse, vUv - vec2(b, 0.0)).rgb +
                     texture2D(tDiffuse, vUv + vec2(0.0, b)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, b)).rgb) * 0.25;
        col = mix(col, blur, smoothstep(0.55, 1.0, r) * edgeBlur * 0.6);
      }
      // nâng vùng tối: chỉ tác động vùng tối (vùng sáng giữ nguyên -> không mất hướng sáng)
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float shadow = 1.0 - smoothstep(0.0, 0.45, luma);
      col += uLiftColor * uLift * shadow;
      col *= 1.0 - vignette * smoothstep(0.35, 1.05, r);
      col += (hash(vUv * uRes + fract(uTime) * 100.0) - 0.5) * grain;
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export function createLensFX(renderer, scene, camera) {
  // khử răng cưa: render target có MSAA 4x (hậu kỳ làm mất khử răng cưa mặc định của trình duyệt)
  const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  // lớp 0 = phòng; lớp 1 = cuốn sách đang cầm/đang mở (vẽ sau, không bị làm mờ)
  composer.addPass(new LayerPass(scene, camera, 0));
  // làm mờ nền khi đang cầm sách (BOOK_OPEN.blur) – 2 lượt ngang/dọc
  const blurs = [];
  for (let i = 0; i < 2; i++) {
    const h = new ShaderPass(HorizontalBlurShader), v = new ShaderPass(VerticalBlurShader);
    h.enabled = v.enabled = false;
    composer.addPass(h); composer.addPass(v);
    blurs.push(h, v);
  }
  const bookPass = new LayerPass(scene, camera, 1, true);
  bookPass.clear = false; bookPass.clearDepth = true;
  composer.addPass(bookPass);
  const blurState = { v: 0 };
  const applyBlur = () => {
    const on = blurState.v > 0.01;
    blurs.forEach((p, i) => {
      p.enabled = on;
      const k = blurState.v * BOOK_OPEN.blur * (i < 2 ? 1 : 0.6);
      if (p.uniforms.h) p.uniforms.h.value = k / innerWidth; else p.uniforms.v.value = k / innerHeight;
    });
  };
  addEventListener('book:blur', (e) => {
    gsap.to(blurState, { v: e.detail ? 1 : 0, duration: e.detail ? 0.8 : 0.6, ease: 'power1.out', onUpdate: applyBlur });
  });
  // phát sáng: làm trên ảnh HDR trước tone map -> chỉ chỗ rất sáng tỏa (BLOOM trong config.js)
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), BLOOM.day.strength, BLOOM.day.radius, BLOOM.day.threshold);
  composer.addPass(bloom);
  composer.addPass(new OutputPass()); // tone map AgX + sRGB
  const pass = new ShaderPass(FinalShader);
  composer.addPass(pass);
  const U = pass.uniforms;

  // màn hình đang mở (Wacom / iPad): vẽ lại đúng màu gốc của ảnh lên trên cùng – sau tone map, bloom,
  // nâng vùng tối, hạt film -> tranh không bị bạc màu. Lớp 2, chỉ bật khi đang dùng (tốn thêm 1 lượt copy).
  const truePass = new LayerPass(scene, camera, 2, true);
  truePass.clear = false; truePass.clearDepth = true;
  const copyPass = new ShaderPass(CopyShader);
  truePass.enabled = copyPass.enabled = false;
  composer.addPass(truePass);
  composer.addPass(copyPass);
  const trueOn = new Set();
  function trueColor(mesh) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: null }, uMix: { value: 0 } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D map; uniform float uMix; varying vec2 vUv;
        vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
        void main() { gl_FragColor = vec4(toSRGB(texture2D(map, vUv).rgb), uMix); }`,
      transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    });
    const m = new THREE.Mesh(mesh.geometry, mat);
    m.layers.set(2);
    m.visible = false;
    m.renderOrder = 100;
    mesh.add(m);
    const sync = () => { truePass.enabled = copyPass.enabled = trueOn.size > 0; };
    return {
      set(on) {
        mat.uniforms.map.value = mesh.material.map;
        gsap.killTweensOf(mat.uniforms.uMix);
        if (on) { m.visible = true; trueOn.add(m); sync(); }
        gsap.to(mat.uniforms.uMix, { value: on ? 1 : 0, duration: 0.4, ease: 'power1.out',
          onComplete: () => { if (!on) { m.visible = false; trueOn.delete(m); sync(); } } });
      },
    };
  }

  const weak = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4;
  let level = FX_DEFAULT === 'on' && weak ? 'low' : FX_DEFAULT;
  const levels = ['on', 'low', 'off'];
  const grade = { day: structuredClone(GRADE.day), night: structuredClone(GRADE.night), mix: 0 };

  function setLevel(l) {
    level = l;
    const p = l === 'off' ? OFF : LENS[l];
    for (const k in p) U[k].value = p[k];
    renderer.setPixelRatio(Math.min(devicePixelRatio, l === 'on' ? 2 : 1.5));
    resize();
  }

  // mood: 0 = ngày, 1 = đêm (gọi từ mood.js)
  function setMood(v) {
    grade.mix = v;
    U.uLift.value = THREE.MathUtils.lerp(grade.day.lift, grade.night.lift, v);
    U.uLiftColor.value.setRGB(...grade.day.color).lerp(new THREE.Color(...grade.night.color), v);
    const L = THREE.MathUtils.lerp;
    bloom.strength = L(BLOOM.day.strength, BLOOM.night.strength, v);
    bloom.radius = L(BLOOM.day.radius, BLOOM.night.radius, v);
    bloom.threshold = L(BLOOM.day.threshold, BLOOM.night.threshold, v);
  }

  function render(dt) {
    U.uTime.value += dt;
    composer.render(dt);
  }

  function resize() {
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(innerWidth, innerHeight);
    U.uRes.value.set(innerWidth, innerHeight);
  }

  setLevel(level);
  setMood(0);
  return {
    render, resize, setMood, grade, composer, bloom, trueColor,
    cycle() { setLevel(levels[(levels.indexOf(level) + 1) % levels.length]); return level; },
    get level() { return level; },
  };
}
