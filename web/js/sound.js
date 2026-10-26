// Âm thanh tương tác + nền (Howler.js). Danh sách file / âm lượng: web/sounds/sounds.json.
// Dùng ở bất kỳ file nào:  import { sfx } from './sound.js';  sfx.play('drawer_open');
// - Chỉ phát sau lần click/chạm đầu tiên (trình duyệt chặn tự phát).
// - Nền ngày (chim) / đêm (mưa) trộn theo mood; nhỏ lại khi đang xem 1 vật hoặc khi radio bật.
// - Nút loa (góc phải dưới) bật/tắt tất cả, nhớ lựa chọn cho lần sau.
import { Howl, Howler } from 'howler';

const BASE = 'sounds/';
const STORE = 'chun.sound.muted';

let cfg = null;
const howls = {};            // tên -> [Howl, ...] (nhiều bản = chọn ngẫu nhiên)
let unlocked = false;
let moodV = 0;               // 0 = ngày, 1 = đêm
let duck = 1;                // nền nhỏ lại khi đang xem vật
let musicDuck = 1;           // nền nhỏ lại khi radio đang bật
let muted = false;
try { muted = localStorage.getItem(STORE) === '1'; } catch { /* trình duyệt chặn lưu */ }
const listeners = new Set();

const ready = fetch(BASE + 'sounds.json')
  .then((r) => r.json())
  .then((json) => {
    cfg = json;
    if (cfg.master?.startMuted && localStorageEmpty()) muted = true;
    for (const [name, s] of Object.entries(cfg.sounds)) {
      if (typeof s !== 'object') continue; // dòng ghi chú
      const files = s.variants || [s.file];
      howls[name] = files.map((f) => new Howl({ src: [BASE + f], loop: !!s.loop, volume: 0, preload: true }));
    }
    Howler.mute(muted);
    if (unlocked) startAmbience();
  })
  .catch((err) => console.warn('sound: không đọc được sounds/sounds.json', err));

function localStorageEmpty() {
  try { return localStorage.getItem(STORE) === null; } catch { return true; }
}

const sfxVol = (name) => (cfg?.master?.sfx ?? 1) * (cfg?.sounds[name]?.volume ?? 1);
const ambVol = (name) => (cfg?.master?.ambience ?? 1) * (cfg?.sounds[name]?.volume ?? 1);

// ---------- nền ----------
let ambStarted = false;
function startAmbience() {
  if (ambStarted || !cfg) return;
  ambStarted = true;
  for (const n of ['amb_day', 'amb_night']) {
    const h = howls[n]?.[0];
    if (!h) continue;
    h.volume(0);
    h.play();
  }
  updateAmbience(1.5);
}
function updateAmbience(fadeSec = 0.6) {
  if (!ambStarted) return;
  const k = duck * musicDuck;
  const set = (n, target) => {
    const h = howls[n]?.[0];
    if (h) h.fade(h.volume(), target * k, fadeSec * 1000);
  };
  set('amb_day', ambVol('amb_day') * (1 - moodV));
  set('amb_night', ambVol('amb_night') * moodV);
}

// mở khoá âm thanh ở lần tương tác đầu tiên
function unlock() {
  if (unlocked) return;
  unlocked = true;
  removeEventListener('pointerdown', unlock, true);
  removeEventListener('keydown', unlock, true);
  startAmbience();
}
addEventListener('pointerdown', unlock, true);
addEventListener('keydown', unlock, true);

// chuyển tab khác: im hết; quay lại: như cũ
document.addEventListener('visibilitychange', () => Howler.mute(muted || document.hidden));

// ---------- tiếng bút trên Wacom: mỗi nét = 1 tiếng wacom_draw (lần lượt 1 -> 2 -> 3), kéo dài thì nối tiếng sau ----------
let drawBusyUntil = 0;
function scrub(speed) {
  if (!unlocked || speed < 0.5) return;
  const now = performance.now();
  if (now < drawBusyUntil) return; // tiếng trước chưa hết
  const h = sfx.play('wacom_draw', { volume: Math.min(1, 0.6 + speed / 40) });
  drawBusyUntil = now + (h ? h.duration() * 1000 * 0.9 : 400);
}
const cycleIdx = {};         // tên -> file kế tiếp (sound có "cycle")

// ---------- tiếng gõ bàn phím cơ (tự tạo bằng WebAudio, đi qua loa chung của Howler -> nút tắt tiếng vẫn áp dụng) ----------
function keyClick(ctx, out, t, vol) {
  // "tách" (nhiễu ngắn lọc cao) + "thock" (âm trầm tắt nhanh)
  const len = 0.05, buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 6);
  const n = ctx.createBufferSource(); n.buffer = buf;
  const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 2500 + Math.random() * 1500; hp.Q.value = 0.8;
  const g1 = ctx.createGain(); g1.gain.value = vol * 0.9;
  n.connect(hp).connect(g1).connect(out); n.start(t);
  const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(190 + Math.random() * 60, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.05);
  const g2 = ctx.createGain(); g2.gain.setValueAtTime(vol * 0.5, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
  o.connect(g2).connect(out); o.start(t); o.stop(t + 0.07);
}
function typing() {
  if (!unlocked || !Howler.ctx) return;
  const ctx = Howler.ctx, out = Howler.masterGain || ctx.destination;
  const vol = (cfg?.master?.sfx ?? 0.7) * 0.5;
  let t = ctx.currentTime + 0.01;
  const n = 4 + Math.floor(Math.random() * 4); // gõ 4–7 phím liền
  for (let i = 0; i < n; i++) { keyClick(ctx, out, t, vol * (0.7 + Math.random() * 0.3)); t += 0.06 + Math.random() * 0.09; }
}

export const sfx = {
  ready,
  typing,
  // phát 1 âm ngắn; opts.volume nhân thêm (0..1)
  play(name, opts = {}) {
    if (!unlocked || !cfg) return;
    const list = howls[name];
    if (!list?.length) return;
    // cycle: lần lượt theo số thứ tự; còn lại: ngẫu nhiên
    let i;
    if (cfg.sounds[name]?.cycle) { i = (cycleIdx[name] ?? 0) % list.length; cycleIdx[name] = i + 1; }
    else i = Math.floor(Math.random() * list.length);
    const h = list[i];
    const j = cfg.sounds[name]?.pitchJitter ?? 0;
    const id = h.play();
    h.volume(sfxVol(name) * (opts.volume ?? 1), id);
    h.rate(1 + (Math.random() * 2 - 1) * j, id);
    return h;
  },
  hover() { if (cfg?.master?.hoverTick !== false) this.play('ui_hover'); },
  scrub,
  setMood(v) { moodV = v; updateAmbience(0.25); }, // gọi liên tục trong lúc chuyển ngày/đêm -> nền trộn theo
  duck(on) { const d = on ? 0.5 : 1; if (d !== duck) { duck = d; updateAmbience(0.6); } },
  setMusic(on) { const d = on ? 0.4 : 1; if (d !== musicDuck) { musicDuck = d; updateAmbience(0.8); } },
  get muted() { return muted; },
  setMuted(m) {
    muted = m;
    Howler.mute(muted || document.hidden);
    try { localStorage.setItem(STORE, m ? '1' : '0'); } catch { /* bỏ qua */ }
    listeners.forEach((f) => f(muted));
  },
  toggleMute() { this.setMuted(!muted); },
  onChange: (f) => listeners.add(f),
};
