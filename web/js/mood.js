// Chuyển ngày <-> đêm: trộn ảnh bake, nhuộm vật không bake, lật nút công tắc, hiện mưa trên kính.
import gsap from 'gsap';
import * as THREE from 'three';
import { MOOD, OBJECTS, LAMP_CONE, LAMP } from './config.js';

export function createMood(room, renderer, onMix) {
  const state = { value: MOOD.start, night: MOOD.start > 0.5 };
  const lampState = { value: 1, on: true };
  const dayTint = new THREE.Color(...MOOD.unbakedTint.day);
  const nightTint = new THREE.Color(...MOOD.unbakedTint.night);
  const rocker = room.byName[OBJECTS.switchRocker];
  const rockerDay = rocker ? rocker.rotation.x : 0;

  function apply(v) {
    const L = lampState.value; // 1 = đèn bàn bật, 0 = tắt
    for (const m of room.baked) { m.uniforms.uMix.value = v; if (m.uniforms.uLamp) m.uniforms.uLamp.value = L; }
    const lerp = THREE.MathUtils.lerp;
    if (renderer) {
      renderer.toneMappingExposure = lerp(MOOD.exposure.day, MOOD.exposure.night, v)
        * lerp(lerp(LAMP.offExposure.day, LAMP.offExposure.night, v), 1, L); // tắt đèn: mắt "quen tối" nhẹ
    }
    onMix?.(v, L); // hậu kỳ màu theo mood + nón sáng đèn
    const tint = dayTint.clone().lerp(nightTint, v);
    const glow = lerp(MOOD.screenGlow.day, MOOD.screenGlow.night, v);
    const bulb = lerp(LAMP_CONE.bulbGlow.day, LAMP_CONE.bulbGlow.night, v) * lerp(LAMP.offBulb, 1, L);
    const unbakedK = lerp(lerp(LAMP.offUnbaked.day, LAMP.offUnbaked.night, v), 1, L);
    for (const m of room.unbaked) {
      let k;
      if (m.userData.isBulb) k = new THREE.Color(1, 1, 1).multiplyScalar(bulb); // bóng đèn sáng mạnh để bloom tỏa
      else if (m.userData.isScreen) k = new THREE.Color(glow, glow, glow);
      else if (m.userData.probeDay) k = m.userData.probeDay.clone().lerp(m.userData.probeNight, v).multiplyScalar(unbakedK); // ánh sáng tại chỗ
      else k = tint.clone().multiplyScalar(unbakedK);
      m.color.copy(m.userData.baseColor).multiply(k);
    }
    for (const o of Object.values(room.byName)) {
      // lớp kính tạm (chưa có shader hạt mưa): chỉ phủ rất nhẹ để không làm bạc trời đêm
      if (o.userData?.rainFx) o.material.opacity = (o.name === 'window_glass' ? 0.04 : 0.0) * v;
    }
    if (rocker) rocker.rotation.x = rockerDay * (1 - 2 * v); // lật nút gạt
  }

  function set(night, instant = false) {
    state.night = night;
    gsap.killTweensOf(state); // bấm công tắc liên tục: bỏ lần chuyển cũ
    if (instant) {
      state.value = night ? 1 : 0;
      apply(state.value);
      document.body.classList.toggle('is-night', night);
      return;
    }
    gsap.to(state, {
      value: night ? 1 : 0,
      duration: instant ? 0 : MOOD.duration,
      ease: 'power2.inOut',
      onUpdate: () => apply(state.value),
    });
    document.body.classList.toggle('is-night', night);
  }

  // đèn bàn bật / tắt (chuyển mượt)
  async function setLamp(on) {
    lampState.on = on;
    if (!on) await room.loadLampOff?.(); // chắc chắn đã có ảnh "đèn tắt"
    gsap.killTweensOf(lampState);
    gsap.to(lampState, { value: on ? 1 : 0, duration: LAMP.duration, ease: on ? 'power2.out' : 'power2.inOut', onUpdate: () => apply(state.value) });
    document.body.classList.toggle('lamp-off', !on);
  }

  apply(state.value);
  return { set, toggle: () => set(!state.night), refresh: () => apply(state.value),
    setLamp, toggleLamp: () => setLamp(!lampState.on),
    get lampOn() { return lampState.on; },
    get night() { return state.night; }, get value() { return state.value; } };
}
