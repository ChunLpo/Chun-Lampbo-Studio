// Ảnh phản chiếu cho đồ bóng: chụp căn phòng đã bake 1 lần cho ngày + 1 lần cho đêm (CubeCamera),
// rồi đồ bóng soi vào đó (bakedMaterial.js, nhánh GLOSSY). Không cần render thêm trong Blender.
import * as THREE from 'three';
import { GLOSS } from './config.js';

export function createEnvProbes(renderer, scene, room, mood) {
  const make = () => new THREE.WebGLCubeRenderTarget(GLOSS.size, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
  const day = make();
  const night = make();
  const cam = new THREE.CubeCamera(0.05, 100, day);
  cam.position.set(...GLOSS.probePos);
  scene.add(cam);

  function capture() {
    const was = mood.night;
    for (const o of room.glossy) o.visible = false; // không tự soi chính mình
    for (const [rt, night_] of [[day, false], [night, true]]) {
      mood.set(night_, true);
      cam.renderTarget = rt;
      cam.update(renderer, scene);
    }
    for (const o of room.glossy) o.visible = true;
    mood.set(was, true);
    for (const o of room.glossy) {
      o.material.uniforms.uEnvDay.value = day.texture;
      o.material.uniforms.uEnvNight.value = night.texture;
    }
  }

  for (const o of room.glossy) {
    o.material.uniforms.uEnvDay.value = day.texture;
    o.material.uniforms.uEnvNight.value = night.texture;
  }
  // chờ ảnh ánh sáng tải xong rồi mới chụp (chụp sớm sẽ ra toàn đen)
  const ready = room.ready.then(() => capture());
  return { capture, day, night, ready };
}
