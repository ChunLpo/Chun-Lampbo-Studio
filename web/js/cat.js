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
      uPupil: { value: new THREE.Vector2(...E.pupil) }, uShine: { value: E.shine },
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

  // nhảy theo đường cong tới điểm 'to' (mặt đất), mặt hướng theo 'yaw'
  async function jumpTo(to, yaw, height = CAT.jumpArc) {
    const from = cat.getWorldPosition(new THREE.Vector3());
    room.root.attach(cat);
    await turnTo(Math.atan2(-(to.z - from.z), to.x - from.x), 0.35);
    let dur = play('Jump', 0.2, CAT.jumpSpeed);
    let t0, t1;
    if (dur) { t0 = (10 / 34) * dur; t1 = (22 / 34) * dur; } // khung cất cánh / chạm đất trong clip Jump
    else { // mèo không có clip nhảy: khom -> bật -> chạm đất (nén / giãn thân bằng code)
      play('Idle', 0.2);
      t0 = 0.28; t1 = t0 + CAT.jumpTime; dur = t1 + 0.3;
      squash(0.82, t0);
      setTimeout(() => squash(1.12, 0.15, () => squash(1, t1 - t0 - 0.15)), t0 * 1000);
      setTimeout(() => squash(0.85, 0.1, () => squash(1, 0.22)), t1 * 1000);
    }
    sfx.play('cat_jump');
    await wait(t0);
    const s = { k: 0 }, gy0 = ground.y;
    await new Promise((res) => gsap.to(s, { k: 1, duration: t1 - t0, ease: 'none', onComplete: res, onUpdate: () => {
      const p = from.clone().lerp(to, s.k);
      p.y += Math.sin(s.k * Math.PI) * (height + Math.max(0, to.y - from.y) * 0.5);
      cat.position.copy(p);
      ground.y = THREE.MathUtils.lerp(gy0, to.y, s.k); ground.lift = p.y - ground.y;
    } }));
    ground.y = to.y; ground.lift = 0;
    await wait(dur - t1);
    if (yaw !== undefined) await turnTo(yaw, 0.5);
  }
  // nén / giãn thân theo chiều đứng (khom người khi nhảy)
  function squash(k, duration, onComplete) {
    const s = CAT.scale;
    gsap.to(model.scale, { x: s * (2 - k) ** 0.5, y: s * k, z: s * (2 - k) ** 0.5, duration, ease: 'power2.out', onComplete });
  }
  // xoay mặt (quanh trục đứng) theo đường ngắn nhất
  function turnTo(yaw, duration) {
    let d = yaw - cat.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    if (Math.abs(d) < 0.02) return Promise.resolve();
    if (!play('Walking', 0.2, 0.8)) play('Idle', 0.2);
    return new Promise((res) => gsap.to(cat.rotation, { y: cat.rotation.y + d, duration, ease: 'power1.inOut', onComplete: () => { play('Idle', 0.25); res(); } }));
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
    sfx.play('cat_eat');
    treatT = CAT.treatTime;
    return true;
  }
  async function refuse() { // cho sai món: lắc đầu + kêu
    if (state === 'party' || state === 'drawer' || state === 'waking') return;
    state = 'busy';
    const sw = play('Swat', 0.25);
    sfx.play('cat_meow');
    if (sw) await wait(sw - 0.2);
    play('Idle', 0.3);
    const y0 = cat.rotation.y, k = { t: 0 };
    await new Promise((res) => gsap.to(k, { t: 1, duration: 0.8, ease: 'none', onComplete: res,
      onUpdate: () => { cat.rotation.y = y0 + Math.sin(k.t * Math.PI * 4) * 0.28 * (1 - k.t); } }));
    cat.rotation.y = y0;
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
    if (state === 'eating' && (treatT -= dt) <= 0) lieDown();
    mixer.update(dt);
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
    set onLeap(fn) { hooks.onLeap = fn; },
    get isOut() { return ['chair', 'sleep', 'eating', 'busy', 'party'].includes(state); },
    update,
    get state() { return state; },
    get label() { return state === 'sleep' ? 'Wake the cat' : 'Pet the cat'; },
    get clickable() { return state === 'chair' || state === 'sleep'; },
  };
}
