// Con mèo (bản TẠM – mèo lowpoly Quaternius CC0, scripts/19_cat_placeholder.py -> models/cat.glb)
// Câu chuyện:
//   1. Mèo cuộn tròn ngủ trong ngăn kéo trên cùng (CAT.drawer).
//   2. Kéo ngăn kéo ra -> mèo thức dậy, nhảy phóc lên ghế, quay người, nằm.
//   3. Trên ghế: bấm mèo = vươn vai. Lâu không ai chơi -> ngủ; bấm lại = thức dậy vươn vai.
//   4. Bấm bát ăn (CAT.bowl) = đổ hạt -> mèo nhảy xuống ăn rồi nhảy lại lên ghế.
// Clip trong cat.glb (GIỮ TÊN khi thay mèo của Chun): Idle, Walking, Sleep, Lie, Jump, Stretch, Eat
// Thông số vị trí / tốc độ: CAT trong config.js
import * as THREE from 'three';
import gsap from 'gsap';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CAT } from './config.js';
import { sfx } from './sound.js';

const V = (a) => new THREE.Vector3(...a);

// matcap mềm: sáng phía trên-trái, tối dần ra viền -> mèo lowpoly có khối dù phòng không có đèn thật
function softMatcap() {
  const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(46, 40, 6, 64, 64, 66);
  grd.addColorStop(0, '#d9d4cb'); grd.addColorStop(0.5, '#8d8890'); grd.addColorStop(1, '#2e2b33');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// bóng tròn mờ dưới mèo
function blobShadow() {
  const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  grd.addColorStop(0, 'rgba(0,0,0,0.55)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 2;
  m.name = 'cat_shadow_fx';
  return m;
}

// bát ăn lowpoly tạm (Chun thay bằng model thật sau): thân bát + lớp hạt (ẩn khi bát rỗng)
function makeBowl(room) {
  const g = new THREE.Group();
  g.name = 'CAT_bowl';
  const pts = [[0, 0], [0.2, 0], [0.24, 0.03], [0.26, 0.13], [0.22, 0.13], [0.2, 0.04], [0, 0.04]].map(([x, y]) => new THREE.Vector2(x, y));
  const bm = new THREE.MeshBasicMaterial({ color: new THREE.Color(...CAT.bowlColor) });
  bm.userData.baseColor = bm.color.clone();
  room.unbaked.push(bm);
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 10), bm));
  const fm = new THREE.MeshBasicMaterial({ color: new THREE.Color(...CAT.foodColor) });
  fm.userData.baseColor = fm.color.clone();
  room.unbaked.push(fm);
  const food = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.06, 9), fm);
  food.position.y = 0.08;
  food.name = 'CAT_bowl_food';
  food.visible = false;
  g.add(food);
  g.position.copy(V(CAT.bowl));
  return { group: g, food };
}

// Mắt mèo (LazyCat không có texture mắt): vẽ bằng shader trên khối mắt – tròng vàng hổ phách, viền tối,
// con ngươi đen, đốm sáng. Tính theo toạ độ gốc của lưới (trước khi gắn xương) -> con ngươi đi theo xương mắt khi liếc.
// Thông số: CAT.eye trong config.js
const PUPIL = new THREE.Vector2(); // cỡ con ngươi dùng chung 2 mắt (to ra khi thấy đồ ăn / vui, nhỏ lại khi khó chịu)
function eyeMaterial(geo) {
  const E = CAT.eye;
  geo.computeBoundingBox();
  const c = geo.boundingBox.getCenter(new THREE.Vector3());
  const h = geo.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  const side = Math.sign(c.x) || 1; // mắt bên nào -> con ngươi hơi lệch ra ngoài
  const f = new THREE.Vector3(side * E.out, E.up, 1).normalize(); // hướng nhìn (toạ độ gốc: mèo nhìn +Z)
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }); // giữ đúng màu mắt (không bị ánh phòng làm bạc)
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, {
      uC: { value: c }, uH: { value: h }, uF: { value: f },
      uIris: { value: new THREE.Color(...E.iris) }, uRim: { value: new THREE.Color(...E.rim) },
      uPupil: { value: PUPIL }, uShine: { value: E.shine },
    });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vEyeP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEyeP = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vEyeP; uniform vec3 uC, uH, uF, uIris, uRim; uniform vec2 uPupil; uniform float uShine;`)
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', `
        vec3 d = normalize((vEyeP - uC) / uH);
        vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), uF)), u = cross(uF, r);
        float x = dot(d, r), y = dot(d, u);
        float rho = length(vec2(x, y));
        // tròng: sáng ở giữa, đậm dần ra viền
        vec3 col = mix(uIris * 1.15, uRim, smoothstep(0.25, 0.85, rho));
        // con ngươi (elip đứng)
        float p = length(vec2(x / uPupil.x, y / uPupil.y));
        float aa = fwidth(p) * 1.5;
        col = mix(col, vec3(0.006), 1.0 - smoothstep(1.0 - aa, 1.0, p));
        // đốm sáng phía trên-trái + 1 đốm nhỏ dưới-phải
        float s1 = length(vec2(x + 0.17, y - 0.22)) / 0.085;
        float s2 = length(vec2(x - 0.15, y + 0.17)) / 0.04;
        col = mix(col, vec3(1.0), (1.0 - smoothstep(0.7, 1.0, s1) + (1.0 - smoothstep(0.6, 1.0, s2)) * 0.6) * uShine);
        vec4 diffuseColor = vec4(col, opacity);`);
  };
  return m;
}

export async function createCat({ scene, room }) {
  let gltf;
  try { gltf = await new GLTFLoader().loadAsync(CAT.model); } catch (e) { console.warn('Chưa có models/cat.glb (scripts/19_cat_placeholder.py)', e); return null; }
  const cat = new THREE.Group(); // gốc: đặt ở chân mèo, xoay quanh trục đứng
  cat.name = 'CAT_root';
  // YXZ: góc quanh trục đứng luôn nằm ở rotation.y. (XYZ mặc định: sau attach() góc > 90° bị tách thành x = z = π,
  // y = π − góc -> cộng trừ rotation.y xoay NGƯỢC -> mèo nhảy giật lùi)
  cat.rotation.order = 'YXZ';
  const model = gltf.scene;
  model.scale.setScalar(CAT.scale);
  cat.add(model);

  // vật liệu: matcap + màu nhuộm theo ngày/đêm (mood.js nhân màu cho room.unbaked)
  const cap = softMatcap();
  model.traverse((o) => {
    if (!o.isMesh) return;
    const name = o.material.name;
    if (CAT.eye && name === CAT.eye.material) { o.material = eyeMaterial(o.geometry); o.frustumCulled = false; return; }
    const m = new THREE.MeshMatcapMaterial({ matcap: cap, color: new THREE.Color(...(CAT.colors[name] || [0.6, 0.6, 0.6])), flatShading: CAT.flatShading ?? false });
    m.userData.baseColor = m.color.clone();
    room.unbaked.push(m);
    o.material = m;
    o.frustumCulled = false; // mesh có xương: hộp bao không theo tư thế -> tránh bị cắt mất
  });

  const mixer = new THREE.AnimationMixer(model);
  const acts = {};
  for (const clip of gltf.animations) acts[clip.name] = mixer.clipAction(clip);
  // clip chạy 1 lần (LazyCat – scripts/21_cat_lazy.py): còn lại (Idle, Sleep, Lie, Eat) lặp
  const ONCE = ['Jump', 'Stretch', 'Reach', 'CurlDown', 'Groom', 'Swat', 'Beg', 'Loaf'];
  for (const n of ONCE) if (acts[n]) { acts[n].setLoop(THREE.LoopOnce, 1); acts[n].clampWhenFinished = true; }
  let current = null;
  function play(name, fade = 0.35, timeScale = 1) {
    const a = acts[name];
    if (!a) return 0;
    a.reset().setEffectiveTimeScale(timeScale).setEffectiveWeight(1).play();
    if (current && current !== a) current.crossFadeTo(a, fade, false);
    current = a;
    return a.getClip().duration / timeScale;
  }
  const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
  const hooks = {}; // onLeap: mèo bắt đầu nhảy từ ngăn kéo sang ghế

  const shadow = blobShadow();
  scene.add(shadow);
  const bowl = CAT.bowl ? makeBowl(room) : null; // bát ăn (tắt khi chơi mini game cho ăn từ khay – js/puzzle.js)
  if (bowl) { room.root.add(bowl.group); room.byName[bowl.group.name] = bowl.group; }
  room.byName[cat.name] = cat;

  // vị trí mặt đất dưới mèo (để đặt bóng); nâng lên khi nhảy
  const ground = { y: 0, lift: 0 };
  let state = 'drawer'; // drawer | waking | chair | busy | sleep
  let idleT = 0;

  // ---- 1. ngủ trong ngăn kéo ----
  const drawer = room.byName[CAT.drawer];
  function putInDrawer() {
    cat.position.copy(V(CAT.inDrawer.pos));
    cat.rotation.set(0, CAT.inDrawer.yaw, 0);
    if (drawer) drawer.attach(cat); // con của ngăn kéo -> trượt ra theo ngăn kéo
    ground.y = CAT.inDrawer.pos[1];
    play('Sleep', 0);
  }
  room.root.add(cat);
  putInDrawer();

  // ================= LỚP "SỐNG ĐỘNG" (cộng thêm sau animation, mỗi khung) =================
  // nhìn theo chuột / chỗ sắp nhảy, chớp mắt (dáng mí nhắm lấy từ clip Sleep), giật tai, vẫy chóp đuôi,
  // lắc đầu + quất đuôi khi khó chịu, con ngươi to / nhỏ. Thông số: CAT.life trong config.js
  const L = CAT.life;
  let skel = null;
  model.traverse((o) => { if (o.isSkinnedMesh && !skel) skel = o.skeleton; });
  const bone = (suffix) => skel?.bones.find((b) => b.name.endsWith(suffix));
  const HEAD = bone('Head_M'), NECK = bone('NeckPart2_M');
  const EARS = [bone('Ear_L'), bone('Ear_R')].filter(Boolean);
  const TAIL = ['Tail2_M', 'Tail3_M', 'Tail4_M', 'Tail5_M', 'Tail6_M'].map(bone).filter(Boolean);
  // dáng mí "nhắm" = giá trị các xương mí ở khung đầu clip Sleep (mèo ngủ nhắm mắt)
  const LID_NAMES = ['bn_L_up', 'Eye_L_up', 'bn_L_d', 'Eye_L_d', 'bn_R_up', 'Eye_R_up', 'bn_R_d', 'Eye_R_d'];
  const lids = [];
  const sleepClip = acts.Sleep?.getClip();
  for (const n of LID_NAMES) {
    const b = bone(n);
    if (!b || !sleepClip) continue;
    const q = sleepClip.tracks.find((t) => t.name === b.name + '.quaternion');
    const pz = sleepClip.tracks.find((t) => t.name === b.name + '.position');
    lids.push({ b, q: q && new THREE.Quaternion().fromArray(q.values, 0), p: pz && new THREE.Vector3().fromArray(pz.values, 0) });
  }
  // hướng mặt + hướng lên của đầu (trong toạ độ xương đầu): từ tâm 2 khối mắt và 2 xương tai, không đoán trục
  const faceL = new THREE.Vector3(1, 0, 0), upL = new THREE.Vector3(0, 1, 0);
  if (HEAD && skel) {
    const hi = skel.bones.indexOf(HEAD);
    const eyes = [];
    model.traverse((o) => {
      if (!o.isSkinnedMesh || !/Eye/.test(o.name)) return;
      o.geometry.computeBoundingBox();
      eyes.push(o.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(o.bindMatrix).applyMatrix4(skel.boneInverses[hi]));
    });
    if (eyes.length === 2) {
      const mid = eyes[0].clone().add(eyes[1]).multiplyScalar(0.5);
      const lat = eyes[0].clone().sub(eyes[1]).normalize();          // đường nối 2 mắt (trái - phải)
      faceL.copy(mid).addScaledVector(lat, -mid.dot(lat)).normalize(); // hướng mặt: đối xứng giữa 2 mắt
      upL.copy(lat).cross(faceL).normalize();
    }
  }
  // AnimationMixer chỉ GHI LẠI khi giá trị animation đổi (kênh hằng số thì không ghi lại) -> phần mình cộng thêm
  // sẽ bị kẹt. Nên: lưu giá trị animation ngay trước khi cộng, khung sau trả lại đúng giá trị đó rồi mới phát tiếp.
  const touched = [HEAD, NECK, ...EARS, ...TAIL, ...lids.map((l) => l.b)].filter(Boolean);
  const saved = touched.map((b) => [b, b.position.clone(), b.quaternion.clone()]);
  function saveTouched() { for (const [b, p, q] of saved) { p.copy(b.position); q.copy(b.quaternion); } }
  function resetTouched() { for (const [b, p, q] of saved) { b.position.copy(p); b.quaternion.copy(q); } }
  const life = {
    t: 0, gaze: null, gazeUntil: 0, gazeW: 0,
    blinkAt: 2, blinkDur: 0.18, blinkT: -1,
    earAt: [3, 5], earT: [-1, -1],
    shake: 0, lash: 0, pupil: 1, pupilTo: 1,
  };
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
  function rotWorld(b, qw) { // xoay xương theo 1 phép quay trong toạ độ thế giới
    b.parent.getWorldQuaternion(_q2);
    const t = _q2.clone().invert().multiply(qw).multiply(_q2);
    b.quaternion.premultiply(t);
    b.updateMatrixWorld(true);
  }
  function aimHead(target, w) { // quay cổ (35%) + đầu (phần còn lại) nhìn về target, giới hạn góc
    for (const [b, k] of [[NECK, 0.35], [HEAD, 1]]) {
      if (!b) continue;
      HEAD.updateWorldMatrix(true, false);
      HEAD.getWorldQuaternion(_q);
      const f = _v.copy(faceL).applyQuaternion(_q).normalize();
      const d = _v2.setFromMatrixPosition(HEAD.matrixWorld).subVectors(target, _v2).normalize();
      const r = new THREE.Quaternion().setFromUnitVectors(f, d);
      const ang = 2 * Math.acos(Math.min(1, Math.abs(r.w)));
      const lim = Math.min(1, THREE.MathUtils.degToRad(L.lookMax) / Math.max(ang, 1e-4));
      rotWorld(b, new THREE.Quaternion().slerp(r, lim * w * k));
    }
  }
  function watch(p, hold = L.lookHold) { if (p) { life.gaze = p.clone(); life.gazeUntil = life.t + hold; } }
  function slowBlink() { life.blinkT = 0; life.blinkDur = L.slowBlink; }

  function updateLife(dt) {
    saveTouched(); // giá trị animation thuần của khung này
    const t = (life.t += dt);
    const awake = !['drawer', 'sleep', 'waking'].includes(state) || !!jumpCtl;
    // 1. nhìn: chuột / chỗ nhảy tới (mượt vào, mượt ra)
    const want = awake && life.gaze && t < life.gazeUntil ? 1 : 0;
    life.gazeW += (want - life.gazeW) * Math.min(1, dt * L.lookSpeed);
    if (HEAD && life.gaze && life.gazeW > 0.01) aimHead(life.gaze, life.gazeW);
    // 2. lắc đầu (khó chịu): xoay đầu qua lại quanh trục đứng
    if (HEAD && life.shake > 0) {
      life.shake = Math.max(0, life.shake - dt);
      const a = Math.sin(life.shake * 26) * 0.42 * Math.min(1, life.shake / 0.5);
      rotWorld(HEAD, _q.setFromAxisAngle(_v.set(0, 1, 0), a));
    }
    // 3. chớp mắt: mí chuyển về dáng "nhắm" của clip Sleep rồi mở lại
    if (awake && life.blinkT < 0 && t > life.blinkAt) { life.blinkT = 0; life.blinkDur = Math.random() < 0.15 ? L.slowBlink : L.blink; }
    if (life.blinkT >= 0) {
      life.blinkT += dt;
      const u = life.blinkT / life.blinkDur;
      const w = u < 0.35 ? u / 0.35 : u < 0.6 ? 1 : Math.max(0, 1 - (u - 0.6) / 0.4);
      for (const l of lids) { if (l.q) l.b.quaternion.slerp(l.q, w); if (l.p) l.b.position.lerp(l.p, w); }
      if (u >= 1) { life.blinkT = -1; life.blinkAt = t + L.blinkGap[0] + Math.random() * (L.blinkGap[1] - L.blinkGap[0]); }
    }
    // 4. giật tai ngẫu nhiên
    EARS.forEach((e, i) => {
      if (life.earT[i] < 0 && t > life.earAt[i]) life.earT[i] = 0;
      if (life.earT[i] >= 0) {
        life.earT[i] += dt;
        const u = life.earT[i] / 0.32;
        const w = u < 0.3 ? u / 0.3 : Math.max(0, 1 - (u - 0.3) / 0.7);
        e.quaternion.multiply(_q.setFromAxisAngle(_v.set(1, 0, 0), L.earTwitch * w * (i ? -1 : 1)));
        if (u >= 1) { life.earT[i] = -1; life.earAt[i] = t + 2.5 + Math.random() * 6; }
      }
    });
    // 5. chóp đuôi: vẫy nhẹ liên tục; quất mạnh khi khó chịu
    life.lash = Math.max(0, life.lash - dt);
    const amp = L.tailFlick + (life.lash > 0 ? L.tailLash * Math.min(1, life.lash) : 0);
    const spd = life.lash > 0 ? 9 : 2.2;
    TAIL.forEach((b, i) => b.quaternion.multiply(_q.setFromAxisAngle(_v.set(0, 0, 1), Math.sin(t * spd - i * 0.7) * amp * (0.4 + i * 0.2))));
    // 6. con ngươi
    life.pupil += (life.pupilTo - life.pupil) * Math.min(1, dt * 5);
    PUPIL.set(CAT.eye.pupil[0] * life.pupil, CAT.eye.pupil[1] * life.pupil);
  }
  PUPIL.set(...CAT.eye.pupil);

  // ================= NHẢY + XOAY NGƯỜI (chạy theo khung trong update) =================
  // Có clip 'Jump' (Chun làm trong cat_anim.blend): khớp theo khung cất cánh / chạm đất ở CAT.jumpClip.
  // Chưa có: khom người + lắc mông lấy đà -> bật (thân ngóc lên theo hướng bay) -> đáp (nén nhẹ) – làm bằng code.
  let jumpCtl = null, turnCtl = null;
  function turnTo(yaw, duration) { // xoay mặt (quanh trục đứng) theo đường ngắn nhất
    let d = yaw - cat.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    if (Math.abs(d) < 0.02) return Promise.resolve();
    if (!play(d > 0 ? 'TurnL' : 'TurnR', 0.2)) play('Idle', 0.2);
    return new Promise((res) => { turnCtl = { y0: cat.rotation.y, d, t: 0, dur: Math.max(duration, Math.abs(d) / L.turnSpeed), res }; });
  }
  async function jumpTo(to, yaw, height = CAT.jumpArc) {
    const from = cat.getWorldPosition(new THREE.Vector3());
    room.root.attach(cat);
    watch(to.clone().add(new THREE.Vector3(0, 0.15, 0)), 3); // nhìn chằm chằm chỗ sẽ đáp
    await turnTo(Math.atan2(-(to.z - from.z), to.x - from.x), 0.35);
    await wait(L.aimTime);
    await new Promise((res) => startJump(from, to, height, res));
    if (yaw !== undefined) await turnTo(yaw, 0.5);
  }
  function startJump(from, to, height, res) {
    const dist = Math.hypot(to.x - from.x, to.z - from.z);
    const J = CAT.jumpClip;
    let prep, air, settle;
    const dur = acts.Jump ? play('Jump', 0.15, J.speed) : 0;
    if (dur) { prep = J.takeoff / 24 / J.speed; air = (J.land - J.takeoff) / 24 / J.speed; settle = Math.max(0.1, dur - prep - air); }
    else { play('Idle', 0.2); prep = L.crouchTime; air = CAT.jumpTime * THREE.MathUtils.clamp(dist / 1.4, 0.8, 1.3); settle = 0.35; }
    jumpCtl = { from, to, h: height + Math.max(0, to.y - from.y) * 0.5, t: 0, prep, air, settle, clip: !!dur, res, gy0: ground.y, pitch: 0 };
    sfx.play('cat_jump');
  }
  function updateMotion(dt) {
    if (turnCtl) {
      const c = turnCtl;
      c.t += dt;
      const u = Math.min(1, c.t / c.dur);
      cat.rotation.y = c.y0 + c.d * (u * u * (3 - 2 * u));
      if (u >= 1) { turnCtl = null; play('Idle', 0.25); c.res(); }
    }
    if (!jumpCtl) return;
    const j = jumpCtl, s = CAT.scale;
    j.t += dt;
    let sy = 1, pitch = 0, wig = 0;
    if (j.t < j.prep) { // lấy đà: khom, chúi đầu, lắc mông (chỉ khi không có clip Jump)
      const u = j.t / j.prep;
      if (!j.clip) { sy = 1 - L.crouch * Math.sin(Math.min(1, u * 1.4) * Math.PI / 2); pitch = -0.1 * u; wig = Math.sin(u * Math.PI * 6) * L.wiggle * u; }
    } else if (j.t < j.prep + j.air) { // bay: parabol (ngang đều, dọc theo trọng lực), thân ngóc / chúi theo hướng bay
      const u = (j.t - j.prep) / j.air;
      const p = j.from.clone().lerp(j.to, u);
      p.y = THREE.MathUtils.lerp(j.from.y, j.to.y, u) + 4 * j.h * u * (1 - u);
      cat.position.copy(p);
      const vy = (j.to.y - j.from.y) + 4 * j.h * (1 - 2 * u), vx = Math.hypot(j.to.x - j.from.x, j.to.z - j.from.z) + 1e-3;
      pitch = THREE.MathUtils.clamp(Math.atan2(vy, vx) * 0.6, -0.5, 0.5);
      if (!j.clip) sy = 1 + 0.08 * Math.sin(u * Math.PI);
      ground.y = THREE.MathUtils.lerp(j.gy0, j.to.y, u); ground.lift = p.y - ground.y;
    } else { // đáp: nén nhẹ rồi đứng lại
      const u = Math.min(1, (j.t - j.prep - j.air) / j.settle);
      cat.position.copy(j.to);
      ground.y = j.to.y; ground.lift = 0;
      if (!j.clip) sy = 1 - 0.12 * Math.sin(u * Math.PI);
      if (u >= 1) { jumpCtl = null; model.scale.setScalar(s); model.rotation.set(0, 0, 0); play('Idle', 0.25); j.res(); return; }
    }
    j.pitch += (pitch - j.pitch) * Math.min(1, dt * 14);
    model.scale.set(s * (2 - sy) ** 0.5, s * sy, s * (2 - sy) ** 0.5);
    model.rotation.set(0, wig, j.pitch); // mèo nhìn +X: quay quanh Z = ngóc / chúi
  }

  // ---- 2. kéo ngăn kéo -> lên ghế ----
  async function onDrawer(o, open) {
    if (state !== 'drawer' || o !== drawer || !open) return;
    state = 'waking';
    await wait(0.55); // chờ ngăn kéo trượt ra
    sfx.play('cat_meow');
    const wake = play('Stretch', 0.5, CAT.stretchSpeed); // thức dậy, duỗi người, vươn vai rồi đứng lên
    await wait(wake ? wake - 0.3 : 1.3);
    play('Idle', 0.3);
    await wait(0.4);
    hooks.onLeap?.(); // báo ra ngoài: mèo bắt đầu nhảy sang ghế (camera bay theo)
    await jumpTo(V(CAT.chair.pos), CAT.chair.yaw);
    await lieDown();
  }
  async function lieDown() {
    play('Lie', 0.8);
    sfx.play('cat_purr');
    state = 'chair';
    idleT = 0;
  }

  async function goSleep() { // nằm lâu không ai chơi: cuộn tròn lại rồi ngủ
    state = 'sleep';
    const d = play('CurlDown', 0.6);
    if (d) await wait(d - 0.4);
    if (state === 'sleep') play('Sleep', 0.8);
  }

  // ---- 3. bấm mèo ----
  async function click() {
    if (state === 'chair' || state === 'sleep') {
      state = 'busy';
      play('Idle', 0.45);
      await wait(0.5);
      sfx.play('cat_meow');
      slowBlink(); life.pupilTo = 1.25; setTimeout(() => { life.pupilTo = 1; }, 2500); // chớp mắt chậm = "thương"
      const pick = CAT.petClips.filter((n) => acts[n]);
      const d = play(pick[Math.floor(Math.random() * pick.length)] || 'Stretch', 0.3, CAT.stretchSpeed);
      await wait(d - 0.2);
      play('Idle', 0.4);
      await wait(0.6);
      await lieDown();
    }
  }

  // ---- 4. cho ăn ----
  async function feed() {
    if (!bowl || bowl.food.visible) return;
    bowl.food.visible = true;
    sfx.play('kibble');
    if (state !== 'chair' && state !== 'sleep') return; // mèo chưa ra / đang bận: hạt chờ sẵn
    await eat();
  }
  async function eat() {
    state = 'busy';
    play('Idle', 0.4);
    await wait(0.5);
    const b = bowl.group.getWorldPosition(new THREE.Vector3());
    const dir = cat.getWorldPosition(new THREE.Vector3()).sub(b).setY(0).normalize();
    const spot = b.clone().addScaledVector(dir, CAT.eatGap).setY(0);
    await jumpTo(spot, Math.atan2(-(b.z - spot.z), b.x - spot.x));
    play('Eat', 0.4);
    sfx.play('cat_eat');
    await wait(CAT.eatTime);
    gsap.to(bowl.food.scale, { y: 0.01, duration: 0.4, onComplete: () => { bowl.food.visible = false; bowl.food.scale.y = 1; } });
    play('Idle', 0.4);
    await wait(0.6);
    await jumpTo(V(CAT.chair.pos), CAT.chair.yaw);
    await lieDown();
  }

  // ---- 5. mini game (js/puzzle.js): ăn từ khay, lắc đầu khi cho sai, ăn mừng khi đúng hết ----
  let treatT = 0;
  function treat() { // mỗi lần bấm món trong khay = 1 miếng; bấm liên tục thì ăn liền một mạch
    if (!['chair', 'sleep', 'eating'].includes(state)) return false;
    if (state !== 'eating') { play('Eat', 0.25); state = 'eating'; }
    life.pupilTo = 1.3;
    sfx.play('cat_eat');
    treatT = CAT.treatTime;
    return true;
  }
  async function refuse() { // cho sai món: kêu, lắc đầu, quất đuôi, con ngươi nhỏ lại (không vả, không xoay cả người)
    if (state === 'party' || state === 'drawer' || state === 'waking') return;
    state = 'busy';
    play('Idle', 0.25);
    sfx.play('cat_meow');
    life.shake = 0.9; life.lash = 1.6; life.pupilTo = 0.7;
    await wait(1.3);
    life.pupilTo = 1;
    await lieDown();
  }
  async function celebrate() { // TẠM: nhún nhảy theo nhịp (hoạt ảnh meme của Chun sẽ thay vào đây)
    state = 'party';
    sfx.play('cat_meow');
    play('Idle', 0.3);
    const s0 = CAT.scale;
    const tl = gsap.timeline({ repeat: -1 });
    if (acts.Beg) { // LazyCat: đứng thẳng 2 chân, chạy qua lại liên tục + lắc lư theo nhịp
      acts.Beg.setLoop(THREE.LoopPingPong, Infinity); acts.Beg.clampWhenFinished = false;
      play('Beg', 0.35);
      tl.to(model.rotation, { y: 0.25, duration: 0.45, yoyo: true, repeat: 1, ease: 'sine.inOut' });
    } else {
      tl.to(model.position, { y: 0.25, duration: 0.18, ease: 'power2.out' })
        .to(model.scale, { x: s0 * 0.94, y: s0 * 1.08, z: s0 * 0.94, duration: 0.18 }, '<')
        .to(model.position, { y: 0, duration: 0.18, ease: 'power2.in' })
        .to(model.scale, { x: s0 * 1.06, y: s0 * 0.92, z: s0 * 1.06, duration: 0.18 }, '<')
        .to(model.rotation, { z: 0.12, duration: 0.36, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 0);
    }
    await wait(CAT.partyTime);
    tl.kill();
    gsap.to(model.position, { y: 0, duration: 0.3 });
    gsap.to(model.rotation, { y: 0, z: 0, duration: 0.3 });
    if (acts.Beg) { acts.Beg.setLoop(THREE.LoopOnce, 1); acts.Beg.clampWhenFinished = true; }
    gsap.to(model.scale, { x: s0, y: s0, z: s0, duration: 0.3 });
    await lieDown();
  }

  const tmp = new THREE.Vector3();
  function update(dt) {
    if (state === 'eating' && (treatT -= dt) <= 0) { life.pupilTo = 1; lieDown(); }
    resetTouched(); // trả lại giá trị animation thuần (bỏ phần cộng của khung trước)
    mixer.update(dt);
    updateMotion(dt);
    updateLife(dt);
    cat.getWorldPosition(tmp);
    shadow.visible = state !== 'drawer' && state !== 'waking';
    const s = CAT.shadowSize * (1 - Math.min(ground.lift / 2, 0.6));
    shadow.position.set(tmp.x, ground.y + 0.01, tmp.z);
    shadow.scale.set(s, s * 0.75, 1);
    shadow.rotation.z = cat.rotation.y;
    // nằm trên ghế lâu không ai chơi -> ngủ; có hạt trong bát -> đi ăn
    if (state === 'chair') {
      idleT += dt;
      if (bowl?.food.visible) eat();
      else if (idleT > CAT.sleepAfter) { goSleep(); }
    }
  }

  return {
    root: cat,
    bowl: bowl?.group,
    onDrawer,
    holds: (o) => state === 'waking' && o === drawer, // mèo đang trèo ra: chưa cho đóng ngăn kéo
    click,
    feed,
    treat,
    refuse,
    celebrate,
    debugPlay: (name) => play(name, 0), // (dev) phát 1 clip để kiểm tra
    debugJump: (to) => new Promise((res) => { room.root.attach(cat); startJump(cat.getWorldPosition(new THREE.Vector3()), to, CAT.jumpArc, res); }),
    watch, // nhìn về 1 điểm (thế giới) – interactions.js gọi khi rê chuột
    slowBlink,
    set onLeap(fn) { hooks.onLeap = fn; },
    get isOut() { return ['chair', 'sleep', 'eating', 'busy', 'party'].includes(state); },
    update,
    get state() { return state; },
    get label() { return state === 'sleep' ? 'Wake the cat' : 'Pet the cat'; },
    get clickable() { return state === 'chair' || state === 'sleep'; },
  };
}
