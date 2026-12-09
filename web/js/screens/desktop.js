// Desktop trên màn hình Dell – theo bản Design "Chun Studio – Desktop & Notebook".
// Khi zoom vào: HTML thật (chữ nét, nút bấm được) được dán khít lên 4 góc màn hình 3D (matrix3d).
// Khi nhìn từ xa: màn hình là ảnh (DESKTOP.idleImage trong config.js).
// Nội dung (thể loại, tranh, quá trình, link) sửa trong config.js -> DESKTOP.
import * as THREE from 'three';
import { DESKTOP } from '../config.js';
import { BRAND, SELECTED_WORKS, WORKS } from '../content.js';
import { progress } from '../progress.js';
import { notebookHTML, esc } from './notebook.js';
import { sfx } from '../sound.js';

const W = 1920, H = 1080; // kích thước thiết kế (px) = artboard trong bản Design

const FOLDER_SVG = (w, h) => `<svg width="${w}" height="${h}" viewBox="0 0 72 58" aria-hidden="true"><path d="M4 10a4 4 0 0 1 4-4h18l6 6h32a4 4 0 0 1 4 4v34a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#a8792a"/><path d="M4 22a4 4 0 0 1 4-4h56a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#fbe2a6"/></svg>`;
const BLENDER_SVG = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 64 64" aria-hidden="true"><circle cx="36" cy="34" r="20" fill="#fbe6da"/><circle cx="36" cy="34" r="11" fill="#3d5f8f"/><circle cx="36" cy="34" r="5" fill="#fbe6da"/><path d="M6 30 L22 22" stroke="#fbe6da" stroke-width="7" stroke-linecap="round"/><path d="M10 44 L20 38" stroke="#fbe6da" stroke-width="6" stroke-linecap="round"/></svg>`;
const CLOSE_SVG = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="#2e2a26" stroke-width="2.4" stroke-linecap="round"/></svg>';
const EYE = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2e2a26" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2e2a26" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 6.1A10 10 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3.2 3.7"/><path d="M6.6 6.6C3.9 8.4 2 12 2 12s4 6 10 6a9.6 9.6 0 0 0 5.4-1.6"/></svg>';
// chìa khoá (mini game con mèo): bấm được nhưng KHÔNG có hiệu ứng / tiếng khi rê chuột
const KEY_SVG = '<svg width="120" height="120" viewBox="0 0 64 64" aria-hidden="true"><circle cx="20" cy="32" r="12" fill="none" stroke="#f4ead5" stroke-width="6"/><path d="M32 32h26M50 32v9M43 32v6" stroke="#f4ead5" stroke-width="6" stroke-linecap="round"/></svg>';
const RED_FOLDER = (w = 96, h = 78) => `<svg width="${w}" height="${h}" viewBox="0 0 72 58" aria-hidden="true"><path d="M4 10a4 4 0 0 1 4-4h18l6 6h32a4 4 0 0 1 4 4v34a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#94302a"/><path d="M4 22a4 4 0 0 1 4-4h56a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#c9473c"/><rect x="30" y="30" width="12" height="10" rx="2" fill="#f4ead5"/><path d="M32 30v-3a4 4 0 0 1 8 0v3" fill="none" stroke="#f4ead5" stroke-width="2.4"/></svg>`;
const ARROW = (d) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2e2a26" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d === 'l' ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'}"/></svg>`;

// màu cửa sổ theo Style guide
const WIN_COLOR = {
  works: ['#e8b85c', '#b98a33'], gallery: ['#d99a9a', '#ad6d6d'], art: ['#3d5a4c', '#263b31'],
  ps: ['#7fa3c9', '#5a7ea3'], bl: ['#e07a52', '#b4552f'], chrome: ['#9db69a', '#6f8c6c'], lock: ['#5e1414', '#340808'], // Private: đỏ tối, chữ trắng – trông "nguy hiểm"
};

export function createDesktop(screenMesh, { onGo = () => {} } = {}) {
  const root = Object.assign(document.createElement('div'), { className: 'dk' });
  const S = { win: null, cat: null, art: 0, step: 0, proj: 0, psOff: new Set(), stage: null, nb: false, nbTab: 'milestones',
    form: { email: '', sending: false, sent: false, error: '' },
    keyTaken: false, passErr: 0 }; // mini game con mèo: chìa khoá đã lấy chưa / số lần nhập sai mật khẩu
  let active = false;

  // ---- màn hình khi nhìn từ xa: chụp chính giao diện desktop (html2canvas) dán lên màn hình 3D ----
  // -> luôn thấy đúng thứ đang mở trên máy (cửa sổ, ngày/đêm), không dùng ảnh chờ.
  const snapHost = Object.assign(document.createElement('div'), { className: 'dk-snaphost' });
  Object.assign(snapHost.style, { position: 'fixed', left: '-5000px', top: '0', width: W + 'px', height: H + 'px', pointerEvents: 'none' });
  let h2c = null, snapping = false, again = false, snapTimer = 0, screenTex = null;
  async function snapshot() {
    if (snapping) { again = true; return; }
    snapping = true;
    try {
      h2c ??= (await import('https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/+esm')).default;
      if (!active) { render(); snapHost.appendChild(root); document.body.appendChild(snapHost); }
      const cv = await h2c(root, {
        scale: DESKTOP.screenScale, width: W, height: H, windowWidth: W, windowHeight: H,
        backgroundColor: '#1d2622', logging: false, useCORS: true,
        onclone: (_doc, el) => { el.style.transform = 'none'; el.style.opacity = '1'; el.style.left = '0'; },
      });
      if (!active) { root.remove(); snapHost.remove(); }
      if (!screenTex) {
        screenTex = new THREE.CanvasTexture(cv);
        screenTex.flipY = false; // UV glTF: v = 0 ở mép trên
        screenTex.colorSpace = THREE.SRGBColorSpace;
        screenTex.anisotropy = 4;
        screenMesh.material.map = screenTex;
        screenMesh.material.needsUpdate = true;
      } else { screenTex.image = cv; screenTex.needsUpdate = true; }
    } catch (err) { console.warn('desktop snapshot', err); }
    snapping = false;
    if (again) { again = false; snapshot(); }
  }
  const snapSoon = (ms = 120) => { clearTimeout(snapTimer); snapTimer = setTimeout(snapshot, ms); };
  // ảnh đầu tiên: đợi font + ảnh tải xong
  (document.fonts?.ready || Promise.resolve()).then(() => snapSoon(400));

  // chuột 3D: lần lượt mở các cửa sổ trên màn hình
  const CYCLE = ['works', 'ps', 'bl', 'chrome'];
  function cycle() {
    const i = CYCLE.indexOf(S.win);
    S.nb = false;
    S.win = CYCLE[(i + 1) % CYCLE.length];
    sfx.play('window_open');
    render();
    snapSoon(60);
  }

  // ---- dữ liệu: Selected Works = 4 thư mục (content.js, theo Notion). Thư mục chưa đủ tranh thì ẩn ----
  const cats = SELECTED_WORKS.categories.map((c) => ({ ...c, items: WORKS.filter((a) => a.category === c.id) }))
    .filter((c) => c.items.length >= SELECTED_WORKS.minItems);
  const catOf = (id) => cats.find((c) => c.id === id) || cats[0];
  const proj = () => DESKTOP.process[S.proj] || DESKTOP.process[0];
  const tag = (id) => { const c = catOf(id); return `<span class="dk-tag" style="background:${c.color}">${esc(c.name)}</span>`; };
  const realEmail = /\S+@\S+\.\S+/.test(DESKTOP.email || '');

  // ---- khung cửa sổ ----
  // title = HTML đã an toàn (chuỗi từ config đã esc trước khi truyền vào)
  function frame(id, title, body, extra = '') {
    const [c, sh] = WIN_COLOR[id];
    const aria = { works: 'Selected Works', gallery: 'Gallery', art: 'Artwork', ps: 'Photoshop', bl: 'Blender', chrome: 'Chrome', lock: 'Private folder' }[id];
    return `<section class="dk-win${pop ? ' pop' : ''}" style="background:${c};box-shadow:0 10px 0 ${sh},0 30px 50px rgba(0,0,0,.45)" aria-label="${aria}">
      <div class="dk-bar"><i style="background:${sh}"></i><i style="background:${sh}"></i><i style="background:${sh}"></i>
        <div class="dk-title">${title}</div>
        <button type="button" class="dk-x" data-close aria-label="Close window" style="box-shadow:0 3px 0 ${sh}">${CLOSE_SVG}</button></div>
      ${extra}
      ${body}
    </section>`;
  }

  const WIN = {
    works() {
      return frame('works', 'Selected Works', `<div class="dk-body dk-pad">
        <div class="dk-h dk-sw"><h2>${esc(SELECTED_WORKS.heading)}</h2><span>${esc(SELECTED_WORKS.subtitle)}</span></div>
        <div class="dk-cats">${cats.map((c) => `<button type="button" class="dk-cat" data-cat="${esc(c.id)}">
          <span class="dk-folder"><b style="background:${c.shade}"></b><em style="background:${c.shade};filter:brightness(1.12)"></em>
            <img src="${esc(c.items[0].thumb)}" alt=""><u style="background:${c.color};box-shadow:0 7px 0 ${c.shade}"></u></span>
          <strong>${esc(c.name)}</strong><small>${c.items.length} work${c.items.length > 1 ? 's' : ''}</small>
          <p class="dk-catcopy">${esc(c.copy)}</p>
          <span class="dk-cta" style="background:${c.color};box-shadow:0 4px 0 ${c.shade}">${esc(c.cta)} ${ARROW('r')}</span></button>`).join('')}</div></div>`);
    },
    // folder đỏ "Private": màn hình mật khẩu. Số trong Notebook KHÔNG phải mật khẩu – bấm icon chìa khoá mới lấy được chìa
    lock() {
      return frame('lock', 'Private', `<div class="dk-body dk-lock">
        ${S.keyTaken ? '<span class="dk-keyicon gone"></span>' : `<span class="dk-keyicon" data-key>${KEY_SVG}</span>`}
        <span class="dk-warn">⚠ RESTRICTED</span>
        <h2>Password</h2>
        <form class="dk-pass${S.passErr ? ' err' : ''}" data-pass novalidate>
          <input name="pass" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="• • •" aria-label="Password">
          <button type="submit" class="dk-btn">Unlock</button>
        </form>
        <p class="dk-passmsg">${S.passErr ? 'Wrong password.' : '&nbsp;'}</p></div>`);
    },
    gallery() {
      const c = catOf(S.cat);
      // bộ lọc: 4 thư mục luôn hiện ở trên, bấm 1 lần là đổi
      const filters = `<div class="dk-filters">${cats.map((x) => `<button type="button" class="${x.id === c.id ? 'on' : ''}" data-cat="${esc(x.id)}" style="${x.id === c.id ? `background:${x.color};box-shadow:0 4px 0 ${x.shade}` : ''}">${esc(x.name)}</button>`).join('')}</div>`;
      return frame('gallery', esc(c.name), `<div class="dk-body dk-pad">
        <div class="dk-crumb"><button type="button" data-go="works">${ARROW('l')} Selected Works</button><span>/</span><b>${esc(c.name)}</b><em>${c.items.length} works</em></div>
        ${filters}
        <p class="dk-catline">${esc(c.copy)}</p>
        <div class="dk-grid">${c.items.map((a, i) => `<button type="button" class="dk-card" data-art="${i}">
          <span class="dk-mat"><img src="${esc(a.thumb)}" alt="${esc(a.title)}" loading="lazy"></span><strong>${esc(a.title)}</strong><small class="dk-meta">${esc(a.meta)}</small></button>`).join('')}</div></div>`);
    },
    art() {
      const c = catOf(S.cat);
      const a = c.items[S.art] || c.items[0];
      const stage = a.process[S.step - 1]?.image || a.image; // S.step 0 = tranh chính, 1.. = ảnh quá trình
      const strip = a.process.length ? `<div class="dk-label">PROCESS</div><div class="dk-strip">
          ${[{ thumb: a.thumb, label: 'Final' }, ...a.process].map((p, k) => `<button type="button" class="${k === S.step ? 'on' : ''}" data-pstep="${k}"><img src="${esc(p.thumb)}" alt=""><span>${esc(p.label)}</span></button>`).join('')}</div>` : '';
      return frame('art', esc(a.title), `<div class="dk-split">
        <div class="dk-stage dk-dark"><img src="${esc(stage)}" alt="${esc(a.title)}"></div>
        <div class="dk-side">
          <div class="dk-path">Selected Works / ${esc(c.name)}</div>
          <h2>${esc(a.title)}</h2>${tag(a.category)}
          <p>${esc(a.meta)}</p>
          ${strip}
          <div class="dk-row"><button type="button" class="dk-btn" data-step="-1">${ARROW('l')} Prev</button><button type="button" class="dk-btn" data-step="1">Next ${ARROW('r')}</button></div>
          <button type="button" class="dk-btn dk-ghost" data-cat="${esc(c.id)}">Back to ${esc(c.name)}</button>
          <div class="dk-count">${S.art + 1} / ${c.items.length}</div>
        </div></div>`);
    },
    ps() {
      const p = proj();
      const top = p.ps.find((l) => !S.psOff.has(l.name));
      const tabs = `<div class="dk-tabs">${DESKTOP.process.map((q, i) => `<button type="button" class="${i === S.proj ? 'on' : ''}" data-proj="${i}">${esc(q.title)}.psd</button>`).join('')}</div>`;
      return frame('ps', `Photoshop — ${esc(p.title)}.psd`, `<div class="dk-split">
        <div class="dk-stage" style="background:#2b2d34">${top ? `<img src="${esc(top.image)}" alt="${esc(top.name)}" style="filter:${top.filter || 'none'}"><span class="dk-pill">Showing: ${esc(top.name)}</span>` : '<span class="dk-pill">All layers hidden</span>'}</div>
        <div class="dk-side dk-layers"><div class="dk-label">LAYERS</div>
          ${p.ps.map((l) => { const off = S.psOff.has(l.name); const isTop = l === top;
            return `<button type="button" class="dk-layer${off ? ' off' : ''}${isTop ? ' sel' : ''}" data-layer="${esc(l.name)}" aria-pressed="${!off}">${off ? EYE_OFF : EYE}<img src="${esc(l.image)}" alt="" style="filter:${l.filter || 'none'}"><span>${esc(l.name)}</span></button>`; }).join('')}
          <p class="dk-help">Click the eye to peel a layer back and see the step before it.</p></div></div>`, tabs);
    },
    bl() {
      const p = proj();
      const st = p.bl.find((s) => s.name === S.stage) || p.bl[p.bl.length - 1];
      const tabs = `<div class="dk-tabs dk-stages">${p.bl.map((s, i) => `<button type="button" class="${s === st ? 'on' : ''}" data-stage="${esc(s.name)}">${i + 1} · ${esc(s.name)}</button>`).join('')}
        <span class="dk-sep"></span>${DESKTOP.process.map((q, i) => `<button type="button" class="dk-mini${i === S.proj ? ' on' : ''}" data-proj="${i}">${esc(q.title)}</button>`).join('')}</div>`;
      return frame('bl', `Blender — ${esc(p.title)}.blend`, `<div class="dk-split">
        <div class="dk-stage dk-grid-bg" style="background-color:#303236"><img src="${esc(st.image)}" alt="${esc(st.name)}" style="filter:${st.filter || 'none'}"></div>
        <div class="dk-side"><div class="dk-label">STEPS</div>
          <p class="dk-help">Blockout → lighting → final render.</p></div></div>`, tabs);
    },
    chrome() {
      const bm = DESKTOP.social.map((s) => `<button type="button" class="dk-bm${s.url ? '' : ' soon'}" data-social="${esc(s.name)}" style="background:${s.color};box-shadow:0 4px 0 ${s.shade}" ${s.url ? '' : 'title="Link coming soon"'}><i>${esc(s.mark)}</i>${esc(s.name)}</button>`).join('');
      return frame('chrome', `<span class="chromelogo" style="width:20px;height:20px"></span><span class="dk-url"><em>chunlampbo/</em>hello</span>`, `<div class="dk-body dk-chrome">
        <img class="dk-hero" src="${esc(DESKTOP.wallpaper)}" alt="">
        <div class="dk-contact">
          <div><h2>Let's work together</h2><p>Splash art, key art, card illustration and concept art for games and film.</p>
            <div class="dk-chips">${DESKTOP.services.map((s, i) => `<span style="background:${DESKTOP.categories[i % DESKTOP.categories.length].color}">${esc(s)}</span>`).join('')}</div></div>
          <div class="dk-mail"><div class="dk-label">EMAIL ME</div>
            <div class="dk-mailrow">
              ${realEmail ? `<a class="dk-btn" href="mailto:${esc(DESKTOP.email)}" data-mail>Email</a>` : '<button type="button" class="dk-btn" disabled>Email</button>'}
              <span class="dk-addr">${realEmail ? esc(DESKTOP.email) : '[your@email.com]'}</span>
              <button type="button" class="dk-btn dk-ghost dk-copy" data-copy>Copy</button>
            </div>
            <div class="dk-label">OR LEAVE YOUR EMAIL — I'LL WRITE BACK</div>
            ${S.form.sent
              ? `<div class="dk-sent"><b>✓ Sent</b><span>Thanks! A reply is on its way to ${esc(S.form.email)}.</span></div>`
              : `<form class="dk-form" data-form novalidate>
                  <input type="email" name="email" placeholder="you@studio.com" autocomplete="email" value="${esc(S.form.email)}" aria-label="Your email" ${S.form.sending ? 'disabled' : ''}>
                  <button type="submit" class="dk-btn" ${S.form.sending ? 'disabled' : ''}>${S.form.sending ? 'Sending…' : 'Send'}</button>
                </form>`}
            ${S.form.error ? `<p class="dk-err">${esc(S.form.error)}</p>` : ''}</div>
        </div></div>`, `<div class="dk-bms">${bm}</div>`);
    },
  };

  const ACTIVE_LABEL = { works: 'Selected Works', gallery: () => catOf(S.cat).name, art: 'Viewer', ps: 'Photoshop', bl: 'Blender', chrome: 'Chrome', lock: 'Private' };

  let pop = false, lastWin = null, lastNb = false;
  // đếm 4 ứng dụng đã mở (Selected Works, Photoshop, Blender, Chrome) -> đủ 4 thì báo 1 lần ('desk:allapps')
  const APP_OF = { works: 'works', gallery: 'works', art: 'works', ps: 'ps', bl: 'bl', chrome: 'chrome' };
  const seenApps = new Set();
  let allAppsSent = false;
  function noteApp() {
    const a = APP_OF[S.win];
    if (!a || seenApps.has(a)) return;
    seenApps.add(a);
    if (seenApps.size === 4 && !allAppsSent) {
      allAppsSent = true;
      setTimeout(() => dispatchEvent(new CustomEvent('desk:allapps')), 900); // để người xem kịp thấy cửa sổ thứ 4
    }
  }

  function render() {
    noteApp();
    pop = S.win !== lastWin; // chỉ nảy khi vừa mở cửa sổ mới
    const nbPop = S.nb && !lastNb;
    lastWin = S.win; lastNb = S.nb;
    const night = true; // màn hình máy tính luôn ở mood tối (không đổi theo ngày/đêm của phòng)
    const { found, total } = progress.count();
    const label = S.win ? (typeof ACTIVE_LABEL[S.win] === 'function' ? ACTIVE_LABEL[S.win]() : ACTIVE_LABEL[S.win]) : '';
    const activeColor = S.nb ? '#b9a3d0' : (S.win ? WIN_COLOR[S.win][0] : '');
    root.classList.toggle('day', !night);
    root.innerHTML = `
      <img class="dk-wall" src="${esc(DESKTOP.wallpaper)}" alt=""><div class="dk-tint"></div>
      <div class="dk-top"><span class="dk-logo"></span><b>${esc(BRAND)}</b><span class="dk-clock">${night ? '☾' : '☀'} ${esc(night ? DESKTOP.clock.night : DESKTOP.clock.day)}</span></div>
      <nav class="dk-dock" aria-label="Desktop">
        <button type="button" class="dk-icon" data-go="works"><span class="dk-tile" style="background:#e8b85c;box-shadow:0 8px 0 #b98a33">${FOLDER_SVG(70, 56)}</span>Selected Works</button>
        <button type="button" class="dk-icon" data-go="ps"><span class="dk-tile dk-ps" style="background:#23344a;box-shadow:0 8px 0 #152234">Ps</span>Photoshop</button>
        <button type="button" class="dk-icon" data-go="bl"><span class="dk-tile" style="background:#e07a52;box-shadow:0 8px 0 #b4552f">${BLENDER_SVG(62)}</span>Blender</button>
        <button type="button" class="dk-icon" data-go="chrome"><span class="dk-tile dk-cream"><span class="chromelogo" style="width:66px;height:66px"></span></span>Contact</button>
        <button type="button" class="dk-icon dk-private" data-go="lock"><span class="dk-tile" style="background:#5e1414;box-shadow:0 8px 0 #340808">${RED_FOLDER(70, 56)}</span>Private</button>
      </nav>
      ${S.nb ? '' : `<button type="button" class="dk-note" data-nb><strong>Notebook</strong><span>${found} of ${total} found<br>Open the menu</span></button>`}
      ${S.win ? WIN[S.win]() : ''}
      ${S.nb ? `<div class="dk-nb">${notebookHTML(S.nbTab).replace('class="nb"', nbPop ? 'class="nb pop"' : 'class="nb"')}</div>` : ''}
      <div class="dk-task">
        <button type="button" class="dk-chun${S.nb ? ' on' : ''}" data-nb><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2e2a26" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M9 9h6"/><path d="M9 13h6"/></svg>Chun</button>
        <span class="dk-div"></span>
        <button type="button" class="dk-pin" data-go="works" aria-label="Selected Works" style="background:#e8b85c;box-shadow:0 5px 0 #b98a33">${FOLDER_SVG(34, 28)}</button>
        <button type="button" class="dk-pin dk-ps" data-go="ps" aria-label="Photoshop" style="background:#23344a;box-shadow:0 5px 0 #152234">Ps</button>
        <button type="button" class="dk-pin" data-go="bl" aria-label="Blender" style="background:#e07a52;box-shadow:0 5px 0 #b4552f">${BLENDER_SVG(34)}</button>
        <button type="button" class="dk-pin dk-cream" data-go="chrome" aria-label="Chrome"><span class="chromelogo" style="width:36px;height:36px"></span></button>
        <button type="button" class="dk-pin" data-go="lock" aria-label="Private" style="background:#5e1414;box-shadow:0 5px 0 #340808">${RED_FOLDER(36, 29)}</button>
        ${label || S.nb ? `<span class="dk-div"></span><span class="dk-active"><i style="background:${activeColor}"></i>${esc(S.nb ? 'Notebook' : label)}</span>` : ''}
      </div>`;
  }

  // ---- điều hướng (dùng chung cho icon, taskbar, notebook) ----
  function go(target) {
    if (!target) return;
    if (target.startsWith('3d:')) { S.nb = false; return onGo(target); }
    S.nb = false;
    // 'works:<thư mục>' = mở thẳng thư mục; 'art:<id tranh>' = mở thẳng 1 tranh (dùng từ sách, bảng ghim)
    if (target.startsWith('works:') || target.startsWith('art:')) {
      const [kind, id] = target.split(':');
      const w = kind === 'art' ? WORKS.find((a) => a.id === id) : null;
      S.cat = w ? w.category : id;
      S.win = w ? 'art' : 'gallery';
      S.art = w ? catOf(S.cat).items.indexOf(w) : 0;
      S.step = 0;
      sfx.play('window_open');
      progress.mark('works', w ? 'completed' : undefined);
      return render();
    }
    if (S.win !== target) sfx.play('window_open');
    S.win = target;
    if (target === 'works') progress.mark('works');
    if (target === 'ps' || target === 'bl') progress.mark('process');
    if (target === 'chrome') progress.mark('contact');
    render();
  }

  root.addEventListener('click', async (e) => {
    const q = (s) => e.target.closest(s);
    let el;
    if ((el = q('[data-key]'))) {
      const r = el.getBoundingClientRect();
      S.keyTaken = true;
      render();
      dispatchEvent(new CustomEvent('puzzle:key', { detail: { x: r.left + r.width / 2, y: r.top + r.height / 2 } }));
      return;
    }
    if (q('button, a, [data-go], [data-cat], [data-art], [data-step], [data-proj], [data-layer], [data-stage], [data-close], [data-nb], [data-nbtab], [data-nbclose]')) sfx.play('mouse_click');
    if (q('[data-nbtab]')) sfx.play('page_flip');
    if (q('[data-nbclose]')) { S.nb = false; return render(); }
    if ((el = q('[data-nbtab]'))) { S.nbTab = el.dataset.nbtab; return render(); }
    if (q('[data-nb]')) { S.nb = !S.nb; return render(); }
    if (q('[data-close]')) { S.win = null; return render(); }
    if ((el = q('[data-cat]'))) { S.cat = el.dataset.cat; S.win = 'gallery'; progress.mark('works'); return render(); }
    if ((el = q('[data-art]'))) { S.art = +el.dataset.art; S.step = 0; S.win = 'art'; progress.mark('works', 'completed'); return render(); }
    if ((el = q('[data-pstep]'))) { S.step = +el.dataset.pstep; return render(); }
    if ((el = q('[data-step]'))) { const n = catOf(S.cat).items.length; S.art = (S.art + +el.dataset.step + n) % n; S.step = 0; return render(); }
    if ((el = q('[data-proj]'))) { S.proj = +el.dataset.proj; S.psOff.clear(); S.stage = null; return render(); }
    if ((el = q('[data-layer]'))) { const n = el.dataset.layer; S.psOff.has(n) ? S.psOff.delete(n) : S.psOff.add(n); progress.mark('process', 'completed'); return render(); }
    if ((el = q('[data-stage]'))) { S.stage = el.dataset.stage; progress.mark('process', 'completed'); return render(); }
    if ((el = q('[data-social]'))) {
      const s = DESKTOP.social.find((x) => x.name === el.dataset.social);
      if (s?.url) { window.open(s.url, '_blank', 'noopener'); progress.mark('contact', 'completed'); }
      return;
    }
    if (q('[data-copy]')) {
      if (realEmail) { try { await navigator.clipboard.writeText(DESKTOP.email); } catch { /* trình duyệt chặn copy */ } }
      progress.mark('contact', 'completed');
      const b = q('[data-copy]'); if (b) b.textContent = realEmail ? 'Copied!' : 'Email coming soon';
      return;
    }
    if (q('[data-mail]')) { progress.mark('contact', 'completed'); return; }
    if ((el = q('[data-go]'))) go(el.dataset.go);
  });
  // ---- form "để lại email": gửi tới DESKTOP.contactEndpoint (Formspree / Web3Forms...) ----
  root.addEventListener('input', (e) => { if (e.target.name === 'email') S.form.email = e.target.value; });
  root.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (e.target.matches('[data-pass]')) { S.passErr++; sfx.play('mouse_click'); return render(); } // không có mật khẩu đúng
    const email = S.form.email.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) { S.form.error = 'Please enter a valid email.'; return render(); }
    S.form.error = ''; S.form.sending = true; render();
    try {
      if (DESKTOP.contactEndpoint) {
        const r = await fetch(DESKTOP.contactEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ email, _subject: 'New contact from chun.studio', message: 'A visitor left their email on the website.' }),
        });
        if (!r.ok) throw new Error(r.status);
      } else await new Promise((res) => setTimeout(res, 700)); // chưa nối dịch vụ gửi: giả lập
      S.form.sent = true;
      sfx.play('email_sent');
      progress.mark('contact', 'completed');
    } catch { S.form.error = 'Could not send right now. Please use the Email button instead.'; }
    S.form.sending = false;
    render();
  });

  addEventListener('keydown', (e) => {
    if (!active || e.key !== 'Escape') return;
    if (S.nb) S.nb = false; else S.win = null;
    render();
  });
  progress.onChange(() => { if (active) render(); else snapSoon(300); });
  // (màn hình không còn đổi theo ngày/đêm của phòng -> không cần theo dõi mood)

  // ---- dán HTML lên 4 góc màn hình 3D ----
  // 4 góc theo UV: (0,0) trên-trái, (1,0) trên-phải, (0,1) dưới-trái, (1,1) dưới-phải
  function corners() {
    const pos = screenMesh.geometry.attributes.position, uv = screenMesh.geometry.attributes.uv;
    const pts = [];
    for (let i = 0; i < uv.count; i++) pts.push({ u: uv.getX(i), v: uv.getY(i), p: new THREE.Vector3().fromBufferAttribute(pos, i) });
    const near = (tu, tv) => pts.reduce((a, b) => (Math.hypot(b.u - tu, b.v - tv) < Math.hypot(a.u - tu, a.v - tv) ? b : a)).p;
    screenMesh.updateWorldMatrix(true, false);
    return [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => near(u, v).clone().applyMatrix4(screenMesh.matrixWorld));
  }
  let world = null;
  const v = new THREE.Vector3();
  function update(camera) {
    if (!active) return;
    world ??= corners();
    const px = world.map((p) => {
      v.copy(p).project(camera);
      return [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight];
    });
    root.style.transform = quadMatrix(W, H, px);
  }

  // góc nhìn thẳng vào màn hình, màn hình chiếm `fill` khung hình (dùng cho camera bay tới)
  function view(camera, fill = 0.86) {
    world ??= corners();
    const [tl, tr, bl] = world;
    const center = world.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(0.25);
    const right = tr.clone().sub(tl), down = bl.clone().sub(tl);
    let dir = down.clone().cross(right).normalize(); // pháp tuyến mặt màn hình
    if (dir.dot(camera.position.clone().sub(center)) < 0) dir.negate(); // quay về phía camera
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const dist = Math.max((down.length() / 2) / t, (right.length() / 2) / (t * camera.aspect)) / fill;
    return { center, dir, distance: dist };
  }

  return {
    get active() { return active; },
    view,
    open(win = null) {
      active = true;
      S.nb = false;
      if (win) go(win); else { S.win = null; render(); }
      document.body.appendChild(root);
      document.body.classList.add('desk-open');
      requestAnimationFrame(() => root.classList.add('show'));
    },
    close() {
      if (!active) return;
      active = false;
      root.classList.remove('show');
      root.remove();
      document.body.classList.remove('desk-open');
      snapSoon(30); // màn hình 3D giữ đúng cửa sổ vừa xem
    },
    cycle,
    update,
  };
}

// ---- toán: biến hình chữ nhật W×H thành tứ giác bất kỳ (CSS matrix3d) ----
function adj(m) {
  return [m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4],
    m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5],
    m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3]];
}
function mul(a, b) {
  const c = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    let s = 0; for (let k = 0; k < 3; k++) s += a[3 * i + k] * b[3 * k + j]; c[3 * i + j] = s;
  }
  return c;
}
const mulv = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
function basis(p) {
  const m = [p[0][0], p[1][0], p[2][0], p[0][1], p[1][1], p[2][1], 1, 1, 1];
  const s = mulv(adj(m), [p[3][0], p[3][1], 1]);
  return mul(m, [s[0], 0, 0, 0, s[1], 0, 0, 0, s[2]]);
}
function quadMatrix(w, h, dst) {
  const src = [[0, 0], [w, 0], [0, h], [w, h]];
  const t = mul(basis(dst), adj(basis(src)));
  for (let i = 0; i < 9; i++) t[i] /= t[8];
  return `matrix3d(${t[0]},${t[3]},0,${t[6]},${t[1]},${t[4]},0,${t[7]},0,0,1,0,${t[2]},${t[5]},0,${t[8]})`;
}
