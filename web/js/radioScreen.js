// Màn hình radio: chữ 8-bit kiểu LCD hổ phách. Dòng 1 = RADIO_SCREEN.title, dòng 2 = tên bài đang phát (chạy chữ).
// Font "Press Start 2P" (Google Fonts, đã nạp trong index.html). Thông số: RADIO_SCREEN trong config.js
import * as THREE from 'three';
import { RADIO_SCREEN } from './config.js';

export function createRadioScreen(room) {
  const S = RADIO_SCREEN;
  const glass = room.byName[S.mesh];
  if (!glass) return { set() {}, update() {} };
  const b = new THREE.Box3().setFromObject(glass);
  const w = (b.max.x - b.min.x) * S.inset, h = (b.max.y - b.min.y) * S.inset;
  const CW = 512, CH = Math.round(CW * h / w);
  const cv = Object.assign(document.createElement('canvas'), { width: CW, height: CH });
  const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter; // giữ chữ pixel sắc nét

  // màn hình bo oval (khớp ô kính oval của radio)
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, uOn: { value: 0 }, uTime: { value: 0 } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map; uniform float uOn, uTime; varying vec2 vUv;
      void main(){
        // hình chữ nhật bo góc phủ kín ô kính (bo góc = RADIO_SCREEN.radius x chiều cao)
        vec2 sz = vec2(${(w).toFixed(4)}, ${(h).toFixed(4)}) * 0.5;
        vec2 p = (vUv - 0.5) * 2.0 * sz;
        float rad = ${(h * S.radius).toFixed(4)};
        vec2 q = abs(p) - (sz - rad);
        float dRR = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;
        float mask = 1.0 - smoothstep(-0.004, 0.0, dRR);
        vec3 c = texture2D(map, vUv).rgb;
        float scan = 0.85 + 0.15 * sin(vUv.y * 180.0);      // vạch quét LCD
        float flick = 0.97 + 0.03 * sin(uTime * 13.0);
        c *= scan * flick * mix(0.35, 1.0, uOn);
        gl_FragColor = vec4(c * ${S.glow.toFixed(2)}, mask);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  plane.position.set((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2 + S.lift, b.max.z + 0.004);
  plane.name = 'radio_screen_fx';
  plane.renderOrder = 6;
  room.root.add(plane);

  let title = S.title, line2 = S.idle, playing = false, scroll = 0, acc = 0;
  function draw() {
    const fg = S.color, dim = 'rgba(255,170,60,0.12)';
    g.fillStyle = '#1a0d04'; g.fillRect(0, 0, CW, CH);
    // điểm ảnh LCD tắt (lưới mờ phía sau chữ)
    g.fillStyle = dim;
    for (let y = 2; y < CH; y += 6) for (let x = 2; x < CW; x += 6) g.fillRect(x, y, 4, 4);
    g.textBaseline = 'middle';
    g.shadowColor = fg; g.shadowBlur = 10;
    g.fillStyle = fg;
    // cỡ chữ vừa trong khung oval (thu nhỏ nếu tên dài)
    let fs = Math.round(CH * 0.28);
    g.font = `${fs}px "Press Start 2P", monospace`;
    while (g.measureText(title).width > CW * 0.84 && fs > 8) { fs--; g.font = `${fs}px "Press Start 2P", monospace`; }
    g.textAlign = 'center';
    g.fillText(title, CW / 2, CH * 0.38); // hạ xuống, cách viền trên
    // dòng 2: nghề (nhỏ)
    g.font = `${Math.round(CH * 0.08)}px "Press Start 2P", monospace`;
    g.globalAlpha = 0.85; g.fillText(S.subtitle, CW / 2, CH * 0.58); g.globalAlpha = 1;
    // dòng 3: tên bài, chạy chữ nếu dài
    g.font = `${Math.round(CH * 0.1)}px "Press Start 2P", monospace`;
    const text = playing ? `> ${line2}` : line2;
    const tw = g.measureText(text).width, box = CW * 0.76;
    g.save();
    g.beginPath(); g.rect((CW - box) / 2, CH * 0.68, box, CH * 0.16); g.clip();
    if (tw <= box) g.fillText(text, CW / 2, CH * 0.76);
    else {
      g.textAlign = 'left';
      const gap = 60, x0 = (CW - box) / 2 - (scroll % (tw + gap));
      g.fillText(text, x0, CH * 0.76); g.fillText(text, x0 + tw + gap, CH * 0.76);
    }
    g.restore();
    g.shadowBlur = 0;
    tex.needsUpdate = true;
  }
  (document.fonts?.load(`20px "Press Start 2P"`) || Promise.resolve()).then(draw);
  draw();

  return {
    // gọi khi radio bật/tắt hoặc đổi bài
    set(on, name) {
      playing = on;
      line2 = on ? (name || '') : S.idle;
      scroll = 0;
      mat.uniforms.uOn.value = on ? 1 : 0;
      draw();
    },
    update(dt) {
      mat.uniforms.uTime.value += dt;
      if (!playing) return;
      acc += dt;
      if (acc > 1 / 20) { scroll += acc * S.scrollSpeed; acc = 0; draw(); } // chạy chữ ~20 khung/giây là đủ kiểu 8-bit
    },
  };
}
