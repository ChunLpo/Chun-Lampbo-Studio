// Nạp phòng (GLB): vật liệu lightmap (màu gốc × ánh sáng nướng ngày/đêm) cho đồ đã bake,
// vật liệu đơn giản cho phần còn lại (lá thẻ, màn hình...), phong cảnh crossfade 2 ảnh.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { PATHS, ATLASES, OBJECTS, MOOD, LM_FLOOR, LM_GAIN, GLOSS, TOY_COLOR, SWITCH_LOOK, LAMP, BACKDROP_SKIRT, CLIP_OUTSIDE, WINDOW_VIEW } from './config.js';

// Cắt bỏ phần mesh nằm ngoài tường cửa sổ (toạ độ thế giới z < cutZ). Giữ nguyên UV / lightmap (nội suy ở mép cắt).
function clipOutside(mesh, cutZ) {
  mesh.updateWorldMatrix(true, false);
  const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
  const names = Object.keys(g.attributes);
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  const zOf = (i) => v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld).z;
  const read = (i) => names.map((n) => { const a = g.attributes[n]; return Array.from({ length: a.itemSize }, (_, k) => a.array[i * a.itemSize + k]); });
  const lerp = (A, B, t) => A.map((arr, j) => arr.map((x, k) => x + (B[j][k] - x) * t));
  const out = names.map(() => []);
  for (let t = 0; t < pos.count; t += 3) {
    const vs = [0, 1, 2].map((k) => ({ d: zOf(t + k) - cutZ, a: read(t + k) }));
    const poly = [];
    for (let k = 0; k < 3; k++) { // Sutherland–Hodgman với 1 mặt phẳng
      const P = vs[k], Q = vs[(k + 1) % 3];
      if (P.d >= 0) poly.push(P.a);
      if ((P.d >= 0) !== (Q.d >= 0)) poly.push(lerp(P.a, Q.a, P.d / (P.d - Q.d)));
    }
    for (let k = 1; k + 1 < poly.length; k++) for (const p of [poly[0], poly[k], poly[k + 1]]) p.forEach((arr, j) => out[j].push(...arr));
  }
  const ng = new THREE.BufferGeometry();
  names.forEach((n, j) => ng.setAttribute(n, new THREE.Float32BufferAttribute(out[j], g.attributes[n].itemSize)));
  ng.computeBoundingBox(); ng.computeBoundingSphere();
  mesh.geometry = ng;
}
import { loadTex, makeLightmapMaterial, makeDisplayCrossfade, makeWindowView } from './bakedMaterial.js';

// Lá kiểu đồ chơi: giữ hình dáng lá (kênh trong suốt của texture) nhưng bỏ vân/bóng ảnh chụp,
// tô 1 màu phẳng, chỉ đậm nhạt rất nhẹ theo texture (TOY_COLOR.variation)
function makeToy(m, hex) {
  m.color.set(1, 1, 1);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uToy = { value: new THREE.Color(hex) };
    sh.uniforms.uToyVar = { value: TOY_COLOR.variation };
    sh.fragmentShader = 'uniform vec3 uToy;\nuniform float uToyVar;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
      #ifdef USE_MAP
        vec4 tx = texture2D( map, vMapUv );
        float l = dot(tx.rgb, vec3(0.299, 0.587, 0.114));
        diffuseColor *= vec4(uToy * (1.0 - uToyVar + uToyVar * 2.0 * smoothstep(0.05, 0.6, l)), tx.a);
      #endif`);
  };
  m.customProgramCacheKey = () => 'toy' + hex;
}

// matcap tự vẽ: sáng trên-trái, tối dần ra mép -> vật có khối mềm kiểu đồ chơi mà không cần đèn
let _matcap;
function toyMatcap() {
  if (_matcap) return _matcap;
  const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(46, 40, 4, 64, 64, 64);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#e9e4dc'); gr.addColorStop(0.85, '#a59c90'); gr.addColorStop(1, '#6f665c');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  _matcap = new THREE.CanvasTexture(c);
  _matcap.colorSpace = THREE.SRGBColorSpace;
  return _matcap;
}

export async function loadRoom(scene, onProgress) {
  const manager = new THREE.LoadingManager();
  manager.onProgress = (_url, loaded, total) => onProgress?.(loaded / total);
  const texLoader = new THREE.TextureLoader(manager);

  const draco = new DRACOLoader();
  draco.setDecoderPath(PATHS.draco);
  const gltfLoader = new GLTFLoader(manager);
  gltfLoader.setDRACOLoader(draco);

  const gltf = await gltfLoader.loadAsync(PATHS.model);
  const root = gltf.scene;
  // ánh sáng tại chỗ cho vật không bake (lá, đồ bị ẩn khỏi bake...)
  let probes = {};
  try { probes = await (await fetch(PATHS.probes)).json(); } catch { /* chưa có probe -> dùng màu nhuộm theo mood */ }
  const probeOf = (o) => {
    for (let p = o; p; p = p.parent) if (probes[p.name]) return probes[p.name];
    return null;
  };

  // theo dõi ảnh đã tải xong (envProbe cần chụp phòng khi đủ ảnh)
  const pending = [];
  const tex = (url, srgb = true) => {
    let done;
    pending.push(new Promise((r) => { done = r; }));
    return loadTex(texLoader, url, srgb, () => done());
  };

  const atlas = {};
  for (const a of ATLASES) {
    atlas[a] = {
      // lightmap mã hoá HDR riêng (không phải sRGB) -> đọc giá trị thô
      day: tex(PATHS.lightmap(a, 'day'), false),
      night: tex(PATHS.lightmap(a, 'night'), false),
      albedo: tex(PATHS.albedo(a)),
    };
  }

  const baked = [];
  const unbaked = [];
  const glossy = []; // mesh đồ bóng (envProbe.js gắn ảnh phản chiếu)
  const byName = {};

  // tìm thông số theo tên vật hoặc nhóm cha gần nhất
  const up = (table, o) => {
    for (let p = o; p; p = p.parent) if (table[p.name] !== undefined) return table[p.name];
    return undefined;
  };

  root.traverse((o) => {
    byName[o.name] = o;
    if (!o.isMesh) return;
    // atlas ghi ở vật liệu (extras) – mesh nhiều vật liệu bị glTF tách thành nhiều mesh con
    const a = o.material?.userData?.lm_atlas || o.userData.lm_atlas || o.parent?.userData?.lm_atlas;
    const cut = !!o.material?.userData?.alpha_cut; // phần lá/nhãn trong suốt của vật đã bake
    if (a && atlas[a] && o.geometry.attributes.uv1 && !cut) {
      const m = makeLightmapMaterial(o.material, atlas[a], atlas[a].albedo, GLOSS);
      o.userData.lm_atlas = a;                      // giữ lại (vật liệu mới không còn extras của GLB)
      o.userData.glossy = !!o.material.userData?.glossy;
      if (m.defines.GLOSSY !== undefined) glossy.push(o);
      const g = up(LM_GAIN, o);
      if (g !== undefined) m.uniforms.uGain.value = g;
      const toyB = up(TOY_COLOR, o);
      if (toyB) { m.uniforms.uHasAlbedo.value = false; m.uniforms.uColor.value.set(toyB); } // lá toy: màu phẳng × ánh sáng bake
      const fl = LM_FLOOR[o.name] || LM_FLOOR[o.parent?.name];
      if (fl) { // sáng tối thiểu (x màu nhuộm mood) cho chỗ bake ra quá tối
        m.uniforms.uFloorDay.value.setRGB(...MOOD.unbakedTint.day).multiplyScalar(fl.day);
        m.uniforms.uFloorNight.value.setRGB(...MOOD.unbakedTint.night).multiplyScalar(fl.night);
      }
      m.userData.lmAtlas = a;
      o.material = m;
      baked.push(m);
    } else {
      const src = o.material;
      const swc = SWITCH_LOOK[o.name];
      const m = swc
        // công tắc: shading matcap kiểu đồ chơi (có khối dù không bake) – SWITCH_LOOK trong config.js
        ? new THREE.MeshMatcapMaterial({ matcap: toyMatcap(), color: new THREE.Color(swc) })
        : new THREE.MeshBasicMaterial({
          map: src.map || null,
          color: src.color ? src.color.clone() : new THREE.Color(1, 1, 1),
          transparent: false,
          alphaTest: cut || src.alphaTest || src.transparent ? 0.5 : 0,
          side: cut ? THREE.DoubleSide : src.side,
        });
      const toy = up(TOY_COLOR, o);
      if (toy) makeToy(m, toy);
      m.userData.baseColor = m.color.clone();
      m.userData.isScreen = [OBJECTS.monitor, OBJECTS.ipad, OBJECTS.tablet, OBJECTS.lampBulb].includes(o.name);
      m.userData.isBulb = o.name === OBJECTS.lampBulb;
      const pr = m.userData.isScreen ? null : probeOf(o);
      if (pr) { // ánh sáng nướng tại chỗ (ngày / đêm)
        // lá mỏng nhận cả ánh sáng xuyên qua -> nhân thêm + chặn đáy để không đen kịt (MOOD.probe trong config.js)
        const lit = (c, tint) => {
          const k = new THREE.Color(...c).multiplyScalar(MOOD.probe.gain);
          const floor = new THREE.Color(...tint).multiplyScalar(MOOD.probe.floor);
          return new THREE.Color(Math.max(k.r, floor.r), Math.max(k.g, floor.g), Math.max(k.b, floor.b));
        };
        m.userData.probeDay = lit(pr.day, MOOD.unbakedTint.day);
        m.userData.probeNight = lit(pr.night, MOOD.unbakedTint.night);
        const g = up(LM_GAIN, o);
        if (g !== undefined) { m.userData.probeDay.multiplyScalar(g); m.userData.probeNight.multiplyScalar(g); }
        if (toy) m.userData.probeDay.multiplyScalar(TOY_COLOR.dayGain); // lá toy ban ngày dịu lại
      }
      o.material = m;
      unbaked.push(m);
    }
  });

  const bd = byName[OBJECTS.backdrop];
  let windowView = null;
  if (bd?.isMesh && WINDOW_VIEW.enabled) {
    // khung cảnh dựng từ panorama (window_view.blend) – 1 vật liệu dùng cho cả tấm chính + tấm phụ lớn phía sau
    const meta = await (await fetch(WINDOW_VIEW.dir + 'window.json')).json();
    const t = (f, rep = true) => { const x = tex(WINDOW_VIEW.dir + f); x.flipY = true; if (rep) x.wrapS = THREE.RepeatWrapping; return x; };
    const m = makeWindowView({ cityDay: t('city_day.jpg'), cityNight: t('city_night.jpg'), lights: t('city_night_lights.jpg') }, meta, WINDOW_VIEW);
    bd.material = m;
    baked.push(m);
    const S = BACKDROP_SKIRT;
    const skirt = new THREE.Mesh(new THREE.PlaneGeometry(S.x[1] - S.x[0], S.y[1] - S.y[0]), m);
    skirt.name = 'window_backdrop_skirt';
    skirt.position.set((S.x[0] + S.x[1]) / 2, (S.y[0] + S.y[1]) / 2, S.z);
    root.add(skirt);
    byName[skirt.name] = skirt;
    windowView = { update: (dt) => { m.uniforms.uTime.value += dt; } };
  } else if (bd?.isMesh) {
    const m = makeDisplayCrossfade(tex(PATHS.backdrop('day')), tex(PATHS.backdrop('night')));
    bd.material = m;
    baked.push(m);
    // tấm nền phụ rất lớn ngay phía sau: camera xoay sát cửa sổ nhìn xiên vẫn không thấy mép tấm nền chính
    const S = BACKDROP_SKIRT;
    const geo = new THREE.PlaneGeometry(S.x[1] - S.x[0], S.y[1] - S.y[0]);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); // ảnh nạp theo kiểu glTF (không lật dọc)
    const sm = makeDisplayCrossfade(tex(PATHS.backdropSkirt('day')), tex(PATHS.backdropSkirt('night')));
    const skirt = new THREE.Mesh(geo, sm);
    skirt.name = 'window_backdrop_skirt';
    skirt.position.set((S.x[0] + S.x[1]) / 2, (S.y[0] + S.y[1]) / 2, S.z);
    root.add(skirt);
    byName[skirt.name] = skirt;
    baked.push(sm);
  }
  for (const n of CLIP_OUTSIDE.names) if (byName[n]?.isMesh) clipOutside(byName[n], CLIP_OUTSIDE.cutZ);

  for (const n of [OBJECTS.glass, OBJECTS.rain]) {
    const o = byName[n];
    if (o?.isMesh) {
      o.material = new THREE.MeshBasicMaterial({ color: 0xbfd0ff, transparent: true, opacity: 0, depthWrite: false });
      o.userData.rainFx = true;
    }
  }

  // bóng đổ mềm của công tắc lên tường (công tắc không bake nên tự thêm) -> không còn trông "dính phẳng" vào tường
  const plate = byName.switch_plate;
  if (plate?.isMesh) {
    // dính công tắc vào mặt tường THẬT phía sau (chỗ này tường lõm sâu hơn ~24 cm): bắn tia ra sau, dời cả cụm công tắc
    const swRoot = byName[OBJECTS.switch[0]];
    root.updateWorldMatrix(true, true);
    if (swRoot) {
      const pb = new THREE.Box3().setFromObject(plate);
      const rc = new THREE.Raycaster(pb.getCenter(new THREE.Vector3()).setZ(pb.max.z + 0.01), new THREE.Vector3(0, 0, -1));
      const hit = rc.intersectObject(root, true).find((h) => !h.object.name.startsWith('switch'));
      if (hit) { swRoot.position.z += hit.point.z + 0.001 - pb.min.z; root.updateWorldMatrix(true, true); }
    }
    const b = new THREE.Box3().setFromObject(plate), sz = b.getSize(new THREE.Vector3());
    const c = Object.assign(document.createElement('canvas'), { width: 128, height: 160 });
    const g = c.getContext('2d');
    // bóng tiếp xúc ôm sát tấm công tắc (mép đậm, tan nhanh) -> trông gắn vào tường
    g.filter = 'blur(5px)'; g.fillStyle = `rgba(0,0,0,${SWITCH_LOOK.shadow})`;
    g.beginPath(); g.roundRect(20, 20, 88, 120, 8); g.fill();
    const t = new THREE.CanvasTexture(c);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(sz.x * 1.3, sz.y * 1.22),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
    sh.position.set(b.getCenter(new THREE.Vector3()).x + 0.006, b.getCenter(new THREE.Vector3()).y - 0.01, b.min.z + 0.001);
    sh.name = 'switch_shadow_fx';
    root.add(sh);
  }

  scene.add(root);
  const ready = Promise.all(pending); // mọi ảnh lightmap/albedo/phong cảnh đã tải

  // ánh sáng riêng của đèn bàn (1 ảnh nhỏ / atlas): tải ngầm sau khi trang mở
  let lampOffPromise = null;
  function loadLampOff() {
    lampOffPromise ??= Promise.all(ATLASES.map((a) => new Promise((res) => {
      const t = loadTex(new THREE.TextureLoader(), PATHS.lightmap(a, 'lamp'), false, () => res(t));
    }).then((t) => { atlas[a].lamp = t; }))).then(() => {
      for (const m of baked) {
        const a = m.userData.lmAtlas;
        if (!a || !m.uniforms?.uLmLamp) continue;
        m.uniforms.uLmLamp.value = atlas[a].lamp;
        m.uniforms.uLampK.value.set(LAMP.dayK * LAMP.calib.day, LAMP.calib.night);
        m.uniforms.uLampMinKeep.value = LAMP.minKeep;
      }
    });
    return lampOffPromise;
  }
  return { root, byName, baked, unbaked, glossy, ready, windowView, loadLampOff, cameras: gltf.cameras };
}
