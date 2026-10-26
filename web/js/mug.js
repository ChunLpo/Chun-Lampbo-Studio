// Cốc cà phê: khói bốc lên + bấm để "húp" (cốc nhấc lên, nghiêng, mực cà phê hạ dần).
// Hết cà phê thì tắt khói; bấm lần nữa = rót cốc mới. Thông số: MUG trong config.js
import * as THREE from 'three';
import gsap from 'gsap';
import { MUG } from './config.js';
import { sfx } from './sound.js';

export function createMug(room, scene, camera, { onEmpty, shadows } = {}) {
  const root = room.byName[MUG.root];
  const cup = room.byName[MUG.cup];
  const coaster = room.byName[MUG.coaster];
  if (!root || !cup) return null;

  // vị trí miệng cốc (thế giới)
  const cupBox = new THREE.Box3().setFromObject(cup);
  const baseBox = coaster ? new THREE.Box3().setFromObject(coaster) : cupBox;
  const c = baseBox.getCenter(new THREE.Vector3());
  const rim = new THREE.Vector3(c.x, cupBox.max.y, c.z);
  const rInner = (baseBox.max.x - baseBox.min.x) * MUG.innerRadius;

  // ---- mặt cà phê (đĩa nâu trong lòng cốc, gắn theo cốc) ----
  const liquid = new THREE.Mesh(
    new THREE.CircleGeometry(rInner, 40),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(MUG.coffeeColor) }),
  );
  liquid.rotation.x = -Math.PI / 2;
  cup.updateWorldMatrix(true, false);
  const full = cup.worldToLocal(rim.clone().add(new THREE.Vector3(0, -MUG.fullDepth, 0)));
  const empty = cup.worldToLocal(rim.clone().add(new THREE.Vector3(0, -MUG.emptyDepth, 0)));
  liquid.position.copy(full);
  // bù hướng/tỉ lệ của cốc để đĩa luôn nằm ngang, đúng cỡ lúc đứng yên
  const qInv = cup.getWorldQuaternion(new THREE.Quaternion()).invert();
  liquid.quaternion.premultiply(qInv);
  const ws = cup.getWorldScale(new THREE.Vector3());
  liquid.scale.set(1 / ws.x, 1 / ws.z, 1 / ws.y);
  const liquidScale = liquid.scale.clone();
  cup.add(liquid); // mặt cà phê đi theo cốc (đế lót đứng yên)
  let level = 1; // 1 = đầy, 0 = hết

  // ---- khói: tấm phẳng luôn quay về camera, nhiễu cuộn lên ----
  const steamMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOpacity: { value: MUG.steamOpacity } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uOpacity; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){
        vec2 p = vUv;
        float sway = sin(p.y * 6.0 - uTime * 1.3) * 0.08 * p.y;           // uốn lượn khi bốc lên
        float x = (p.x - 0.5 + sway) * 2.0;
        float wisp = n(vec2(x * 2.2, p.y * 3.0 - uTime * 0.7)) * n(vec2(x * 4.0 + 3.0, p.y * 5.0 - uTime * 1.1));
        float body = smoothstep(1.0, 0.15, abs(x)) * smoothstep(0.0, 0.18, p.y) * smoothstep(1.0, 0.45, p.y);
        float a = smoothstep(0.12, 0.55, wisp) * body * uOpacity;
        gl_FragColor = vec4(vec3(1.0, 0.97, 0.92), a);
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const steam = new THREE.Mesh(new THREE.PlaneGeometry(MUG.steamWidth, MUG.steamHeight), steamMat);
  steam.position.copy(rim).add(new THREE.Vector3(0, MUG.steamHeight / 2 - 0.02, 0));
  steam.renderOrder = 5;
  scene.add(steam);

  let busy = false;
  function setSteam(v, d = 0.6) { gsap.to(steamMat.uniforms.uOpacity, { value: v ? MUG.steamOpacity * (0.35 + 0.65 * level) : 0, duration: d }); }

  // húp 1 ngụm
  function sip() {
    if (busy) return;
    if (level <= 0.001) return refill();
    busy = true;
    const o = cup; // chỉ nhấc cốc, đế lót nằm yên
    const p0 = o.position.clone(), r0 = o.rotation.clone();
    // nhấc lên + kéo về phía camera, nghiêng miệng cốc về phía người xem
    const toCam = camera.position.clone().sub(o.getWorldPosition(new THREE.Vector3())).setY(0).normalize();
    o.parent.updateWorldMatrix(true, false);
    const lift = o.parent.worldToLocal(o.getWorldPosition(new THREE.Vector3())
      .add(new THREE.Vector3(0, MUG.lift, 0)).addScaledVector(toCam, MUG.toward));
    setSteam(false, 0.3);
    const tl = gsap.timeline({ onComplete: () => { busy = false; if (level > 0) setSteam(true, 1.2); else onEmpty?.(); } });
    tl.to(o.position, { x: lift.x, y: lift.y, z: lift.z, duration: 0.55, ease: 'power2.out' })
      .add(() => sfx.play('coffee_sip'), '-=0.15') // húp khi miệng cốc bắt đầu nghiêng
      .to(o.rotation, { x: r0.x + MUG.tilt * toCam.z, z: r0.z - MUG.tilt * toCam.x, duration: 0.45, ease: 'power2.inOut' }, '<')
      .add(() => {
        level = Math.max(0, level - 1 / MUG.sips);
        gsap.to(liquid.position, { ...lerpV(empty, full, level), duration: 0.6 });
        if (level <= 0.001) gsap.to(liquid.scale, { x: 0.001, y: 0.001, duration: 0.4, delay: 0.3 });
      })
      .to({}, { duration: 0.35 })
      .to(o.rotation, { x: r0.x, y: r0.y, z: r0.z, duration: 0.45, ease: 'power2.inOut' })
      .to(o.position, { x: p0.x, y: p0.y, z: p0.z, duration: 0.55, ease: 'power2.in' }, '-=0.2');
  }
  function refill() {
    level = 1;
    sfx.play('coffee_pour'); // rót đầy cốc
    liquid.scale.copy(liquidScale);
    gsap.fromTo(liquid.position, { ...lerpV(empty, full, 0) }, { ...lerpV(empty, full, 1), duration: 1.0, ease: 'power2.out' });
    setSteam(true, 1.5);
  }
  const lerpV = (a, b, t) => { const v = a.clone().lerp(b, t); return { x: v.x, y: v.y, z: v.z }; };

  return {
    root,
    sip,
    get level() { return level; },
    update(dt) {
      steamMat.uniforms.uTime.value += dt;
      // quay theo camera quanh trục đứng (khói luôn thẳng đứng)
      const d = camera.position.clone().sub(steam.position); d.y = 0;
      steam.rotation.set(0, Math.atan2(d.x, d.z), 0);
    },
  };
}
