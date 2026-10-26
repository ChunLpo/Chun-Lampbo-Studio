// Bảng ghim = About (Notion "Pinboard — About"): 5 tờ ghi chú hiện khi zoom vào bảng.
// Chữ + nút: PINBOARD trong js/content.js. Nút "See the process" mở dải ảnh quá trình ngay trong tờ giấy.
import { PINBOARD } from './content.js';
import { sfx } from './sound.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TILT = [-2.2, 1.6, -1.1, 2.4, -1.6];
const PAPER = ['#fbf3e2', '#f6e7c8', '#fbf3e2', '#efe6d3', '#fbe9c9'];

export function createPinNotes({ onGo = () => {}, onBackground = () => {} } = {}) {
  const root = Object.assign(document.createElement('div'), { className: 'pin-notes' });
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', 'About Chun Lampbo');
  let active = false, openProcess = false;

  function render() {
    root.innerHTML = PINBOARD.notes.map((n, i) => `
      <article class="pin-note${n.signal ? ' signal' : ''}" style="--tilt:${TILT[i % 5]}deg;--paper:${PAPER[i % 5]};--d:${i * 70}ms">
        <i class="pin" aria-hidden="true"></i>
        ${n.avatar ? `<img class="pin-avatar" src="${esc(n.avatar)}" alt="Shelby Duck, the Chun Lampbo mascot">` : ''}
        ${n.heading ? `<h3>${esc(n.heading)}</h3>` : ''}
        <p>${esc(n.text)}</p>
        ${n.process && openProcess ? `<div class="pin-strip">${n.process.steps.map((s) => `<button type="button" data-art="${esc(n.process.work)}"><img src="${esc(s.thumb)}" alt=""><span>${esc(s.label)}</span></button>`).join('')}</div>` : ''}
        ${n.cta ? `<button type="button" class="pin-cta" data-go="${esc(n.go)}">${esc(n.process && openProcess ? 'Hide the process' : n.cta)} →</button>` : ''}
      </article>`).join('');
  }

  root.addEventListener('click', (e) => {
    if (e.target === root) return onBackground(); // bấm khoảng trống giữa các tờ = về bàn
    const art = e.target.closest('[data-art]');
    if (art) { sfx.play('pin_tap'); return onGo(`art:${art.dataset.art}`); }
    const b = e.target.closest('[data-go]');
    if (!b) return;
    sfx.play('pin_tap');
    if (b.dataset.go === 'process') { openProcess = !openProcess; return render(); }
    onGo(b.dataset.go);
  });

  return {
    get active() { return active; },
    open() {
      if (active) return;
      active = true; openProcess = false;
      render();
      document.body.appendChild(root);
      requestAnimationFrame(() => root.classList.add('show'));
    },
    close() {
      if (!active) return;
      active = false;
      root.classList.remove('show');
      root.remove();
    },
  };
}
