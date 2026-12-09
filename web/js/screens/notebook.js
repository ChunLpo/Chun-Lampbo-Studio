// Notebook (menu + milestone): 1 thành phần, 2 chỗ mở
//  - trong màn hình desktop (tờ note vàng / nút "Chun" ở taskbar)
//  - giữa trang khi bấm cuốn sổ thật trên bàn
// Kích thước thiết kế: 1300 × 846 px (theo artboard "02 Notebook" trong bản Design).
import { MILESTONES, NOTEBOOK_CONTENTS, NOTEBOOK_NOTES, PUZZLE } from '../config.js';
import { progress } from '../progress.js';
import { sfx } from '../sound.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const TABS = [
  { id: 'contents', label: 'Contents', color: '#8fb98a', shade: '#66915f' },
  { id: 'milestones', label: 'Milestones', color: '#7fa3c9', shade: '#5a7ea3' },
  { id: 'notes', label: 'Notes', color: '#e8b85c', shade: '#b98a33' },
];
const DOT = {
  completed: '<span class="nb-dot" style="color:#5f9a5a">●</span>',
  discovered: '<span class="nb-dot" style="color:#c79a3e">◐</span>',
  none: '<span class="nb-dot" style="color:#b4a58c">○</span>',
};

function contentsPage() {
  return `<h2 class="nb-title">Chun's notebook</h2>
    <p class="nb-sub">Pick a page – go anywhere</p>
    <ul class="nb-list">
      ${NOTEBOOK_CONTENTS.map((c) => `<li><button type="button" class="nb-row" data-go="${esc(c.go)}">→ ${esc(c.label)}${c.note ? ` <span class="nb-note">${esc(c.note)}</span>` : ''}</button></li>`).join('')}
      <li><button type="button" class="nb-row nb-back" data-go="3d:home">← Back to studio</button></li>
    </ul>`;
}

function milestonesPage() {
  const { found, total } = progress.count();
  const row = (m) => {
    const st = progress.get(m.id);
    const label = m.hidden && !st ? '???' : m.label;
    const inner = `${DOT[st || 'none']} ${esc(label)}`;
    return `<li>${m.go && !(m.hidden && !st) ? `<button type="button" class="nb-row nb-ms" data-go="${esc(m.go)}">${inner}</button>` : `<div class="nb-row nb-ms">${inner}</div>`}</li>`;
  };
  return `<h2 class="nb-title nb-title-sm">Milestones</h2>
    <p class="nb-count">${found} of ${total} discoveries found</p>
    <div class="nb-bar"><i style="width:${(found / total) * 100}%"></i></div>
    <div class="nb-sec">THE ESSENTIALS</div>
    <ul class="nb-list">${MILESTONES.filter((m) => m.essential).map(row).join('')}</ul>
    <div class="nb-sec">LITTLE EXTRAS – NO PRESSURE</div>
    <ul class="nb-list">${MILESTONES.filter((m) => !m.essential).map(row).join('')}</ul>`;
}

function notesPage() {
  return `<h2 class="nb-title nb-title-sm">Notes</h2>
    <ul class="nb-list">${NOTEBOOK_NOTES.map((n) => `<li><div class="nb-row">${esc(n)}</div></li>`).join('')}</ul>`;
}

// mini game con mèo: tờ giấy nhỏ kẹp ở góc sổ thật – số lần cho mèo ăn mỗi món, tô theo màu món (PUZZLE.feedOrder)
const CLIP_COLOR = { yellow: '#d9a62c', red: '#c9473c', green: '#5d9a4f' };
const NB_CLIP = `<div class="nb-clip" aria-label="A scrap of paper: ${PUZZLE.feedOrder.map(([, k]) => k).join(' ')}"><i class="nb-clip-pin"></i>${
  PUZZLE.feedOrder.map(([c, k]) => `<span style="color:${CLIP_COLOR[c]}">${k}</span>`).join('')}</div>`;

// tab: 'contents' | 'milestones' | 'notes'. Trang trái luôn là Contents; trang phải = Milestones hoặc Notes.
// real = true: giao diện "sổ thật" (bìa da, giấy, cờ dán) cho cuốn sổ trên bàn; chức năng y hệt
export function notebookHTML(tab = 'milestones', real = false) {
  const right = tab === 'notes' ? notesPage() : milestonesPage();
  return `<div class="nb${real ? ' nb-real' : ''}" role="dialog" aria-label="Chun's notebook">${real ? '<i class="nb-ribbon"></i><i class="nb-band"></i>' : ''}
    ${real ? NB_CLIP : ''}
    <div class="nb-pages">
      <div class="nb-page nb-left">${contentsPage()}</div>
      <div class="nb-spine"></div>
      <div class="nb-page nb-right">${right}</div>
    </div>
    <div class="nb-tabs">
      <button type="button" class="nb-tab nb-close" data-nbclose aria-label="Close notebook">✕</button>
      ${TABS.map((t) => `<button type="button" class="nb-tab${t.id === tab ? ' on' : ''}" data-nbtab="${t.id}" style="background:${t.color};box-shadow:0 5px 0 ${t.shade}">${t.label}</button>`).join('')}
    </div>
  </div>`;
}

// Notebook giữa trang (khi bấm cuốn sổ thật trên bàn)
export function createNotebookOverlay(onGo) {
  const root = Object.assign(document.createElement('div'), { className: 'nb-overlay' });
  let tab = 'milestones';
  const fit = () => {
    const s = Math.min(1, (innerWidth - 80) / 1480, (innerHeight - 80) / 900);
    const box = root.querySelector('.nb');
    if (box) box.style.transform = `translate(-50%, -50%) scale(${s})`;
  };
  const draw = () => { root.innerHTML = notebookHTML(tab, true); fit(); };
  root.addEventListener('click', (e) => {
    const t = e.target;
    if (t === root || t.closest('[data-nbclose]')) return api.close();
    const tb = t.closest('[data-nbtab]');
    if (tb) { if (tab !== tb.dataset.nbtab) sfx.play('page_flip'); tab = tb.dataset.nbtab; return draw(); }
    const go = t.closest('[data-go]');
    if (go) { api.close(); onGo(go.dataset.go); }
  });
  addEventListener('resize', fit);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && api.isOpen) api.close(); });
  progress.onChange(() => { if (api.isOpen) draw(); });
  const api = {
    isOpen: false,
    open() { api.isOpen = true; draw(); document.body.appendChild(root); },
    close() { if (api.isOpen) sfx.play('book_close'); api.isOpen = false; root.remove(); },
  };
  return api;
}
