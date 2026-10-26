// Chỉ dùng khi phát triển (mở trang với ?dev): chụp ảnh duyệt 1280x720 lưu vào renders/web/ qua scripts/dev_server.py
export function installDevShots({ renderer, rig, fx, mood }) {
  const setView = (p, t) => { rig.camera.position.set(...p); rig.controls.target.set(...t); rig.controls.update(); };
  const shot = async (name) => {
    renderer.setPixelRatio(1); renderer.setSize(1280, 720, false);
    rig.camera.aspect = 1280 / 720; rig.camera.updateProjectionMatrix();
    fx.composer.setPixelRatio(1); fx.composer.setSize(1280, 720);
    if (!rig.controls.enabled) rig.camera.lookAt(rig.controls.target); // giống vòng lặp chính khi đang zoom vào vật
    fx.render(0.016);
    const b = await new Promise((r) => renderer.domElement.toBlob(r, 'image/jpeg', 0.92));
    await fetch('/__snap?name=' + name, { method: 'POST', body: b });
    return name;
  };
  const views = {
    home: [[0.34, 4.69, 10.9], [0.34, 3.64, -1.1]],
    ban: [[0.6, 4.3, 4.6], [0.6, 2.9, -0.3]],
    den: [[-0.6, 3.9, 3.2], [-1.9, 3.1, -0.2]],
  };
  const runShots = async (prefix, which = Object.keys(views)) => {
    for (const [mn, night] of [['ngay', false], ['dem', true]]) {
      mood.set(night, true);
      for (const vn of which) { setView(...views[vn]); await shot(`${prefix}_${mn}_${vn}`); }
    }
    mood.set(false, true); setView(...views.home); dispatchEvent(new Event('resize'));
    return 'ok';
  };
  document.getElementById('loader')?.remove();
  Object.assign(window, { setView, shot, views, runShots });
}
