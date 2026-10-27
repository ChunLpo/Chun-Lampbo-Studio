// Màn chờ "The Lamp Breathes" (Notion – Loading): màn đen -> hiện CHUN LAMPBO -> CHUN và BO tắt trước,
// LAMP sáng ấm thành ánh đèn cuối cùng -> chờ tải xong -> LAMP mờ dần như 1 nhịp thở -> hiện phòng.
// Lần sau vào lại (đã xem): nhịp ngắn. prefers-reduced-motion: chỉ mờ chữ, không phát sáng.
// Bấm / phím bất kỳ khi đã tải xong = vào luôn (không giữ người xem trong hiệu ứng).
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function createLoader(el) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  try { seen = localStorage.getItem('cl_intro_seen') === '1'; } catch { /* trình duyệt chặn lưu */ }
  const fast = reduced || seen;
  el.classList.add(fast ? 'fast' : 'full');
  if (reduced) el.classList.add('reduced');

  let skip = null;
  const skipped = new Promise((r) => { skip = r; });
  let ready = false;
  const onSkip = () => { if (ready) skip(); };

  // giai đoạn 1 (chạy ngay): hiện chữ, rồi CHUN/BO tắt, LAMP sáng
  // (chữ đã bắt đầu hiện từ script nhỏ trong index.html -> tính thời gian từ lúc mở trang)
  const intro = (async () => {
    el.classList.add('reveal');
    await Promise.race([wait(Math.max(0, (fast ? 700 : 1800) - performance.now())), skipped]);
    el.classList.add('lamp');
    await Promise.race([wait(fast ? 600 : 1700), skipped]);
  })();

  return {
    // gọi khi phòng đã sẵn sàng; trả về khi màn chờ đã mờ xong (bắt đầu cho camera bay vào)
    async finish() {
      ready = true;
      addEventListener('pointerdown', onSkip);
      addEventListener('keydown', onSkip);
      await Promise.race([intro, skipped]);
      el.classList.add('dim'); // LAMP mờ dần = thở ra
      await Promise.race([wait(fast ? 500 : 1500), skipped]);
      el.classList.add('done');
      removeEventListener('pointerdown', onSkip);
      removeEventListener('keydown', onSkip);
      try { localStorage.setItem('cl_intro_seen', '1'); } catch { /* bỏ qua */ }
      setTimeout(() => el.remove(), 900);
    },
    error(msg) {
      el.classList.add('error');
      el.querySelector('.loader-msg').textContent = msg;
    },
  };
}
