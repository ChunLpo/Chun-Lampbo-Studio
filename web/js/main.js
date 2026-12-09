// Khởi động: renderer -> nạp phòng -> camera -> mood -> tương tác -> hiệu ứng -> vòng lặp.
import * as THREE from 'three';
import { NAV, DUST, OBJECTS, INTRO_HINT } from './config.js';
import { loadRoom } from './room.js';
import { createCameraRig } from './cameraRig.js';
import { createMood } from './mood.js';
import { createLensFX } from './lensFX.js';
import { createInteractions } from './interactions.js';
import { createAtmosphere } from './atmosphere.js';
import { createRain } from './rain.js';
import { createCat } from './cat.js';
import { createPuzzle } from './puzzle.js';
import { createContactShadows } from './contactShadows.js';
import { createEnvProbes } from './envProbe.js';
import { createLampCone } from './lampCone.js';
import { showWelcome, showCongrats } from './screens/popup.js';
import { shootModels } from './modelShots.js';
import { sfx } from './sound.js';
import { createLoader } from './loader.js';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.AgXToneMapping; // giống view transform AgX trong Blender

const scene = new THREE.Scene();
scene.background = new THREE.Color('#15131a');

// màn chờ "The Lamp Breathes" (loader.js) chạy song song với lúc tải phòng
const loader = createLoader(document.getElementById('loader'));

let room;
try {
  room = await loadRoom(scene, () => {});
} catch (err) {
  loader.error('Missing models/room.glb');
  console.error('Chưa có models/room.glb – chạy scripts/08_export_web.py trong Blender trước.', err);
  throw err;
}


const rig = createCameraRig(renderer, room.cameras);
const fx = createLensFX(renderer, scene, rig.camera);
const cone = createLampCone(scene, room); // vệt sáng dưới đèn bàn
const atmos = createAtmosphere(scene, room, cone); // tia nắng cửa sổ + quầng sáng + bụi lơ lửng
const rain = createRain(room); // mưa ngoài cửa sổ ban đêm
const mood = createMood(room, renderer, (v, lamp) => { fx.setMood(v); cone.setMood(v, lamp); atmos.setMood(v, lamp); rain.setMood(v); sfx.setMood(v); });
const env = createEnvProbes(renderer, scene, room, mood); // phản chiếu cho đồ bóng
const shadows = createContactShadows(room, scene);
const cat = await createCat({ scene, room }); // mèo: ngủ trong ngăn kéo trên cùng -> kéo ra thì nhảy lên ghế
const puzzle = createPuzzle({ room, camera: rig.camera, cat }); // mini game "bí ẩn con mèo" (nhánh thử nghiệm)
const inter = createInteractions({ room, rig, mood, renderer, scene, shadows, fx, cat, puzzle });
const dust = { update(dt) { atmos.update(dt); rain.update(dt); } }; // (dust.js cũ thay bằng atmosphere.js)

// menu
for (const el of document.querySelectorAll('[data-nav]')) {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    const nav = NAV[el.dataset.nav];
    if (nav.action === 'home') (el.classList.contains('back-btn') ? inter.back() : inter.home()); // Back: từ nhóm giấy lùi về cả bảng ghim
    if (nav.action === 'monitor') inter.openMonitor(nav.window);
    if (nav.action === 'books') inter.openBooks();
    if (nav.action === 'pinboard') inter.openPinboard();
    if (nav.action === 'about') inter.openAbout();
    if (nav.action === 'notebook') inter.openNotebook();
  });
}
document.body.classList.toggle('is-night', mood.night); // mood mở trang (MOOD.start)
// nút ngày / đêm (góc phải dưới; công tắc trên tường cũng bấm được); body.is-night do mood.js bật/tắt -> CSS trượt núm
const moodBtn = document.getElementById('mood-toggle');
moodBtn.onclick = () => { mood.toggle(); sfx.play(mood.night ? 'switch_off' : 'switch_on'); moodBtn.setAttribute('aria-checked', String(mood.night)); };
moodBtn.setAttribute('aria-checked', String(mood.night));

const fxBtn = document.getElementById('fx-btn');
fxBtn.textContent = `FX: ${fx.level}`;
fxBtn.onclick = () => { fxBtn.textContent = `FX: ${fx.cycle()}`; };

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  rig.resize();
  fx.resize();
});

await env.ready; // đủ ảnh + đã chụp phản chiếu -> mới mở màn (không thấy phòng đen chớp)
await loader.finish(); // LAMP mờ dần xong -> hiện phòng
const introDone = new URLSearchParams(location.search).has('dev') ? Promise.resolve() : rig.intro(); // máy quay trôi vào góc mặc định
setTimeout(() => room.loadLampOff(), 1500); // tải ngầm ảnh "đèn bàn tắt"

// bảng chào 2 bước (WELCOME trong config.js) + bảng chúc mừng khi mở đủ 4 ứng dụng trên máy tính (CONGRATS)
// hình minh hoạ = ảnh chụp model thật trong phòng (màn hình đang sáng như khi rê chuột, cuốn sổ, Wacom)
let shots = {};
introDone.then(() => setTimeout(() => { // camera trôi vào góc mặc định xong mới hiện bảng hướng dẫn
  try {
    shots = shootModels(renderer, rig.camera, {
      monitor: { obj: room.byName[OBJECTS.monitorRoot], yaw: -22, pitch: 10, lit: true },
      notebook: { obj: room.byName[OBJECTS.notebook], yaw: 18, pitch: 38, fill: 1.1 },
      tablet: { obj: room.byName[OBJECTS.tabletRoot], yaw: 10, pitch: 42, fill: 1.1 },
    });
  } catch (err) { console.warn('model shots', err); }
  showWelcome(shots);
}, 250));
// (bảng chúc mừng khi mở đủ 4 ứng dụng: đã bỏ theo yêu cầu Chun)

// nút nhạc (góc phải dưới) – cùng nhạc với radio trên bàn, bấm bên nào cũng đồng bộ
const musicBtn = document.getElementById('music-btn');
if (musicBtn) {
  const sync = (on) => {
    musicBtn.classList.toggle('on', on);
    musicBtn.setAttribute('aria-pressed', String(on));
    musicBtn.querySelector('span').textContent = `Music: ${on ? 'on' : 'off'}`;
  };
  musicBtn.onclick = () => inter.radio.toggle();
  inter.radio.onChange(sync);
  sync(inter.radio.playing);
}
inter.radio.onChange((on) => sfx.setMusic(on)); // nhạc bật: tiếng chim / mưa nhỏ lại

// nút loa (âm thanh tương tác + tiếng nền) – đặt ngay bên trái nút nhạc
const soundBtn = document.getElementById('sound-btn');
if (soundBtn) {
  const syncSound = (m) => { soundBtn.classList.toggle('muted', m); soundBtn.setAttribute('aria-pressed', String(!m)); };
  const place = () => { const ref = musicBtn || fxBtn; soundBtn.style.right = `${innerWidth - ref.getBoundingClientRect().left + 8}px`; };
  soundBtn.onclick = () => sfx.toggleMute();
  sfx.onChange(syncSound);
  syncSound(sfx.muted);
  place();
  addEventListener('resize', place);
  document.fonts?.ready.then(place);
}

// (cũ) dòng gợi ý lần đầu – INTRO_HINT = '' thì không hiện
if (INTRO_HINT) {
  const tip = Object.assign(document.createElement('div'), { className: 'intro-hint', textContent: INTRO_HINT });
  document.body.appendChild(tip);
  requestAnimationFrame(() => tip.classList.add('show'));
  const bye = () => { tip.classList.remove('show'); setTimeout(() => tip.remove(), 600); removeEventListener('pointerdown', bye); };
  setTimeout(bye, 6000);
  addEventListener('pointerdown', bye);
}
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  rig.update();
  // đang zoom vào vật (controls tắt): chỉ nhìn vào tâm vật – OrbitControls không hỗ trợ khung xoay (nhìn thẳng từ trên xuống)
  if (rig.controls.enabled) rig.controls.update(); else rig.camera.lookAt(rig.controls.target);
  inter.update(dt);
  dust.update(dt, mood.night ? 1 : 0);
  cone.update(dt);
  room.windowView?.update(dt); // trời xoay + đèn đêm thở
  fx.render(dt);
});

// Bảng chỉnh nhanh: mở trang với ?tune  (chỉnh xong chép số vào GRADE / MOOD trong config.js)
if (new URLSearchParams(location.search).has('tune')) {
  const { default: GUI } = await import('https://cdn.jsdelivr.net/npm/lil-gui@0.19.2/+esm');
  const { MOOD } = await import('./config.js');
  const gui = new GUI({ title: 'Chỉnh màu' });
  const toHex = (c) => '#' + new THREE.Color(...c).getHexString();
  const s = {
    night: false,
    dayLift: fx.grade.day.lift, dayColor: toHex(fx.grade.day.color),
    nightLift: fx.grade.night.lift, nightColor: toHex(fx.grade.night.color),
    dayExposure: MOOD.exposure.day, nightExposure: MOOD.exposure.night,
  };
  const upd = () => {
    fx.grade.day.lift = s.dayLift; fx.grade.night.lift = s.nightLift;
    fx.grade.day.color = new THREE.Color(s.dayColor).toArray();
    fx.grade.night.color = new THREE.Color(s.nightColor).toArray();
    MOOD.exposure.day = s.dayExposure; MOOD.exposure.night = s.nightExposure;
    mood.refresh();
  };
  gui.add(s, 'night').name('Đêm').onChange((v) => mood.set(v));
  const d = gui.addFolder('Ngày');
  d.add(s, 'dayLift', 0, 0.3, 0.005).name('Nâng vùng tối').onChange(upd);
  d.addColor(s, 'dayColor').name('Màu vùng tối').onChange(upd);
  d.add(s, 'dayExposure', 0.3, 3, 0.01).name('Độ sáng').onChange(upd);
  const n = gui.addFolder('Đêm');
  n.add(s, 'nightLift', 0, 0.3, 0.005).name('Nâng vùng tối').onChange(upd);
  n.addColor(s, 'nightColor').name('Màu vùng tối').onChange(upd);
  n.add(s, 'nightExposure', 0.3, 3, 0.01).name('Độ sáng').onChange(upd);
}

// tiện debug trong console
Object.assign(window, { THREE, scene, room, rig, mood, renderer, fx, inter, shadows, env, cone, cat, puzzle });
if (new URLSearchParams(location.search).has('dev')) {
  (await import('./devShots.js')).installDevShots({ renderer, rig, fx, mood });
}
