// Bảng thông báo kiểu kính trong suốt (đồng bộ với các nút ngoài trang: Notebook, FX...).
// Hình minh hoạ = ảnh chụp model thật trong phòng (modelShots.js): màn hình, cuốn sổ, Wacom.
// Chữ sửa trong config.js -> WELCOME / CONGRATS.
import { WELCOME, CONGRATS } from '../config.js';
import { esc } from './notebook.js';

const CURSOR = '<svg class="pp-cursor" width="30" height="38" viewBox="0 0 20 26" aria-hidden="true"><path d="M1 1 L1 21 L6.5 15.5 L10.5 24.5 L14 23 L10 14 L17 14 Z" fill="#fff" stroke="#1b1820" stroke-width="1.6" stroke-linejoin="round"/></svg>';
const DRAG = '<svg class="pp-drag" width="120" height="34" viewBox="0 0 120 34" aria-hidden="true"><path d="M14 22 Q60 2 106 22" fill="none" stroke="#fff" stroke-width="2.6" stroke-dasharray="5 6" stroke-linecap="round"/><path d="M14 22 l9 -9 M14 22 l12 2" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M106 22 l-9 -9 M106 22 l-12 2" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>';
const NB_CHIP = '<span class="pp-chip"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M9 9h6"/><path d="M9 13h6"/></svg>Notebook</span>';

const img = (src, alt) => (src ? `<img class="pp-model" src="${src}" alt="${esc(alt)}">` : '');

export function showPopup({ title, html, buttons = [], pointTo = null, wide = false }) {
  const back = Object.assign(document.createElement('div'), { className: 'pp-backdrop' });
  const btns = buttons.map((b, i) => `<button type="button" class="pp-btn${b.primary ? ' primary' : ''}" data-i="${i}">${esc(b.label)}</button>`).join('');
  back.innerHTML = `<div class="pp${wide ? ' wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <h2 class="pp-title">${esc(title)}</h2>${html}<div class="pp-actions">${btns}</div></div>`;
  document.body.appendChild(back);
  requestAnimationFrame(() => back.classList.add('show'));
  // mũi tên chỉ vào 1 nút trên trang (vd. nút Notebook)
  let pointer = null;
  const target = pointTo && document.querySelector(pointTo);
  if (target) {
    const r = target.getBoundingClientRect();
    pointer = Object.assign(document.createElement('div'), { className: 'pp-point' });
    pointer.innerHTML = '<svg width="30" height="40" viewBox="0 0 34 44" aria-hidden="true"><path d="M17 2 V34 M5 24 L17 38 L29 24" fill="none" stroke="#f3c58a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    Object.assign(pointer.style, { left: `${r.left + r.width / 2 - 15}px`, top: `${r.top - 50}px` });
    document.body.appendChild(pointer);
    target.classList.add('pp-target');
  }
  const close = () => {
    back.classList.remove('show');
    pointer?.remove();
    target?.classList.remove('pp-target');
    setTimeout(() => back.remove(), 300);
    removeEventListener('keydown', onKey);
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', onKey);
  back.addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]');
    if (!b) return;
    const spec = buttons[+b.dataset.i];
    close();
    spec.onClick?.();
  });
  setTimeout(() => back.querySelector('.pp-btn.primary, .pp-btn')?.focus(), 50);
  return { close };
}

// Bảng chào 2 bước. shots = { monitor, notebook } (ảnh dataURL)
export function showWelcome(shots = {}) {
  if (!WELCOME.show) return;
  showPopup({
    title: WELCOME.title,
    pointTo: '.nb-btn',
    wide: true,
    html: `<div class="pp-cards">
      <figure class="pp-card">
        <div class="pp-stage">${img(shots.monitor, 'Computer')}${CURSOR}${DRAG}</div>
        <figcaption>${esc(WELCOME.tips[0])}</figcaption>
      </figure>
      <figure class="pp-card">
        <div class="pp-stage">${img(shots.notebook, 'Notebook')}${NB_CHIP}</div>
        <figcaption>${esc(WELCOME.tips[1])}</figcaption>
      </figure>
    </div>`,
    buttons: [{ label: WELCOME.ok, primary: true }], // chỉ 1 bảng (Chun: bỏ bảng thứ 2)
  });
}

// Bảng chúc mừng khi đã mở đủ 4 ứng dụng trên máy tính. shots = { tablet }
export function showCongrats(shots = {}, onTry) {
  showPopup({
    title: CONGRATS.title,
    html: `<div class="pp-hero pp-confetti">${img(shots.tablet, 'Wacom tablet')}</div><p class="pp-text">${esc(CONGRATS.text)}</p>`,
    buttons: [{ label: CONGRATS.tryIt, primary: true, onClick: onTry }, { label: CONGRATS.later }],
  });
}
