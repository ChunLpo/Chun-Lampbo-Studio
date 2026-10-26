// Hiệu ứng rê chuột vui nhộn cho vật trong phòng (HOVER_FX trong config.js):
//   rise  – nhô lên (sách)          tilt – nghiêng nhẹ quanh mép gần người xem (Wacom, notebook)
//   sway  – đung đưa liên tục khi rê chuột (cây trên bàn), dừng dần khi bỏ chuột
// Mọi chuyển động tính từ vị trí gốc của vật -> bỏ chuột là về đúng chỗ cũ.
import * as THREE from 'three';
import gsap from 'gsap';
import { HOVER_FX } from './config.js';

const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _t = new THREE.Matrix4(), _s = new THREE.Vector3();

export function createHoverFx(byName, camera) {
  const state = new Map(); // obj -> { base, cfg, pivot, axis, k, amp, time }

  function info(o) {
    const cfg = HOVER_FX[o.name];
    if (!cfg) return null;
    if (!state.has(o)) {
      o.updateWorldMatrix(true, false);
      const box = new THREE.Box3().setFromObject(o);
      const c = box.getCenter(new THREE.Vector3());
      // trục nghiêng: nằm ngang, vuông góc hướng nhìn từ góc nhà -> vật nghiêng "về phía" người xem
      const view = c.clone().sub(camera.position).setY(0).normalize();
      const axis = new THREE.Vector3(-view.z, 0, view.x).normalize();
      state.set(o, {
        cfg, axis,
        base: { pos: o.position.clone(), quat: o.quaternion.clone() },
        pivot: new THREE.Vector3(c.x, box.min.y, c.z), // xoay quanh đáy giữa vật
        k: 0, amp: 0, time: Math.random() * 10,
      });
    }
    return state.get(o);
  }

  // đặt vật = gốc, rồi xoay quanh pivot (toạ độ thế giới) + nâng lên
  function apply(o, s, angle, lift, axis = s.axis) {
    const p = o.parent;
    p.updateWorldMatrix(true, false);
    _m.compose(s.base.pos, s.base.quat, o.scale).premultiply(p.matrixWorld);
    _r.makeTranslation(s.pivot.x, s.pivot.y, s.pivot.z)
      .multiply(_t.makeRotationAxis(axis, angle))
      .multiply(new THREE.Matrix4().makeTranslation(-s.pivot.x, -s.pivot.y, -s.pivot.z));
    _t.makeTranslation(0, lift, 0).multiply(_r).multiply(_m);
    _m.copy(p.matrixWorld).invert().multiply(_t);
    _m.decompose(o.position, o.quaternion, _s);
  }

  function render(o, s) {
    const { cfg } = s;
    if (cfg.type === 'sway') {
      const a = s.amp * (cfg.angle ?? 0.06);
      apply(o, s, a * Math.sin(s.time * (cfg.speed ?? 4.5)), 0, s.swayAxis ?? s.axis);
      return;
    }
    apply(o, s, s.k * (cfg.angle ?? 0), s.k * (cfg.lift ?? 0));
  }

  // cây: đung đưa ngay từ đầu (idle), không cần rê chuột
  for (const [name, cfg] of Object.entries(HOVER_FX)) {
    if (cfg.type !== 'sway' || !byName[name]) continue;
    info(byName[name]).amp = 1;
  }

  return {
    has: (o) => !!HOVER_FX[o?.name],
    hover(o, on) {
      const s = info(o);
      if (!s) return;
      if (s.cfg.type === 'sway') {
        // đung đưa liên tục (idle); rê chuột vào thì đung đưa mạnh hơn chút
        gsap.to(s, { amp: on ? 1.8 : 1, duration: on ? 0.35 : 1.2, ease: on ? 'power2.out' : 'power2.inOut' });
        return;
      }
      gsap.killTweensOf(s);
      gsap.to(s, { k: on ? 1 : 0, duration: on ? 0.45 : 0.3, ease: on ? 'back.out(3)' : 'power2.out', onUpdate: () => render(o, s) });
    },
    // về ngay vị trí gốc (trước khi nhấc sách / zoom vào vật)
    reset(o) {
      const s = state.get(o);
      if (!s) return;
      gsap.killTweensOf(s);
      s.k = 0; s.amp = 0;
      o.position.copy(s.base.pos); o.quaternion.copy(s.base.quat);
    },
    base: (o) => state.get(o)?.base,
    update(dt) {
      for (const [o, s] of state) {
        if (s.cfg.type !== 'sway' || s.amp < 0.001) continue;
        s.time += dt;
        render(o, s);
      }
    },
  };
}
