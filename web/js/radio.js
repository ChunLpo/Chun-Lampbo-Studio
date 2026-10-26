// Radio: 2 núm tròn. Rê chuột -> núm nổi nhẹ ra trước. Núm trái = bật/tắt, núm phải = đổi bài.
// Nhạc: RADIO.tracks trong config.js (mp3 của Chun). Chưa có file -> tự phát nhạc nền êm bằng WebAudio
// (3 "kênh" hợp âm lo-fi) để thử tương tác. Nguồn nhạc miễn phí gợi ý: Pixabay Music, Free Music Archive (CC0/CC-BY).
import * as THREE from 'three';
import gsap from 'gsap';
import { RADIO } from './config.js';
import { createRadioScreen } from './radioScreen.js';

export function createRadio(room) {
  const screen = createRadioScreen(room); // màn hình chữ 8-bit trên radio
  const knobs = [room.byName[RADIO.knobLeft], room.byName[RADIO.knobRight]].filter(Boolean);
  for (const k of knobs) k.userData.p0 = k.position.clone();
  let playing = false, idx = 0;

  // ---- núm nổi ra trước (theo hướng camera nhìn tới = +Z thế giới, đổi sang toạ độ cha) ----
  function pop(knob, on) {
    if (!knob) return;
    const out = new THREE.Vector3(0, 0, RADIO.pop);
    knob.parent.updateWorldMatrix(true, false);
    const inv = new THREE.Matrix3().setFromMatrix4(knob.parent.matrixWorld).invert();
    out.applyMatrix3(inv);
    const to = knob.userData.p0.clone().add(on ? out : new THREE.Vector3());
    gsap.to(knob.position, { x: to.x, y: to.y, z: to.z, duration: 0.25, ease: 'back.out(2)' });
    gsap.to(knob.scale, { x: on ? 1.08 : 1, y: on ? 1.08 : 1, z: on ? 1.08 : 1, duration: 0.25 });
  }
  function press(knob) {
    if (!knob) return;
    gsap.fromTo(knob.scale, { x: 0.92, y: 0.92, z: 0.92 }, { x: 1.08, y: 1.08, z: 1.08, duration: 0.3, ease: 'back.out(3)' });
  }

  // ---- nhạc: file mp3 ----
  const audio = new Audio();
  audio.loop = true;
  audio.volume = RADIO.volume;

  // ---- nhạc dự phòng: hợp âm êm bằng WebAudio ----
  let ctx, bus, timer;
  const STATIONS = [
    { name: 'Lo-fi afternoon', bpm: 68, chords: [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62]] },
    { name: 'Rainy night', bpm: 60, chords: [[50, 53, 57, 60], [46, 50, 53, 57], [48, 52, 55, 59], [45, 48, 52, 55]] },
    { name: 'Morning sketch', bpm: 76, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65]] },
  ];
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  function synthStart(st) {
    ctx ??= new AudioContext();
    ctx.resume();
    bus = ctx.createGain(); bus.gain.value = RADIO.volume * 0.5;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    bus.connect(lp).connect(ctx.destination);
    // tiếng rè đĩa than rất nhẹ
    const n = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() < 0.0008 ? (Math.random() - 0.5) * 0.8 : (Math.random() - 0.5) * 0.015;
    const crackle = ctx.createBufferSource(); crackle.buffer = n; crackle.loop = true; crackle.connect(bus); crackle.start();
    bus.userData = { crackle };
    const beat = 60 / st.bpm, bar = beat * 4;
    let i = 0, t0 = ctx.currentTime + 0.05;
    const playBar = () => {
      const t = t0 + i * bar, ch = st.chords[i % st.chords.length];
      for (const m of ch) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.value = hz(m); o.detune.value = (Math.random() - 0.5) * 8;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.4); g.gain.linearRampToValueAtTime(0.0001, t + bar);
        o.connect(g).connect(bus); o.start(t); o.stop(t + bar + 0.1);
      }
      // nốt bass
      const b = ctx.createOscillator(), bg = ctx.createGain();
      b.type = 'sine'; b.frequency.value = hz(ch[0] - 12);
      bg.gain.setValueAtTime(0.18, t); bg.gain.exponentialRampToValueAtTime(0.001, t + beat * 2);
      b.connect(bg).connect(bus); b.start(t); b.stop(t + beat * 2);
      i++;
    };
    playBar(); playBar();
    timer = setInterval(() => { while (t0 + (i - 1) * bar < ctx.currentTime + bar) playBar(); }, 500);
  }
  function synthStop() {
    clearInterval(timer);
    if (bus) { const b = bus; b.gain.setTargetAtTime(0, ctx.currentTime, 0.15); setTimeout(() => { b.userData.crackle.stop(); b.disconnect(); }, 600); bus = null; }
  }

  const tracks = RADIO.tracks.length ? RADIO.tracks : STATIONS.map((s) => ({ name: s.name, synth: s }));
  function start() {
    const tr = tracks[idx % tracks.length];
    if (tr.synth) synthStart(tr.synth);
    else { audio.src = tr.src; audio.play().catch(() => {}); }
    toast(`♪ ${tr.name}`);
    screen?.set(true, tr.name);
  }
  function stop() { synthStop(); audio.pause(); screen?.set(false); }

  // dòng chữ nhỏ báo tên bài
  let tip;
  function toast(text) {
    tip ??= Object.assign(document.createElement('div'), { className: 'radio-toast' });
    tip.textContent = text;
    document.body.appendChild(tip);
    tip.classList.remove('show'); void tip.offsetWidth; tip.classList.add('show');
    clearTimeout(tip.t); tip.t = setTimeout(() => tip.classList.remove('show'), 2200);
  }

  // báo cho nút "Music" ở góc màn hình khi nhạc bật/tắt (bấm radio hay bấm nút đều đồng bộ)
  const listeners = new Set();
  const changed = () => listeners.forEach((f) => f(playing));
  function setPlaying(on) {
    if (on === playing) return;
    playing = on;
    playing ? start() : (stop(), toast('Music off'));
    changed();
  }

  return {
    knobs,
    isKnob: (o) => knobs.includes(o),
    hover: (o, on) => pop(o, on),
    click(o) {
      press(o);
      if (o === knobs[0]) setPlaying(!playing);
      else if (o === knobs[1]) { idx++; if (playing) { stop(); start(); } else setPlaying(true); }
    },
    toggle: () => setPlaying(!playing),
    update: (dt) => screen.update(dt),
    get playing() { return playing; },
    onChange: (f) => listeners.add(f),
  };
}
