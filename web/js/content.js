// NỘI DUNG WEBSITE – nguồn chuẩn: Notion "Web Content" (hub Chun Studio OS — Command Center).
// Chữ tiếng Anh chép nguyên văn từ Notion (đang Draft, chờ Chun duyệt). Sửa ở Notion trước, rồi chép lại vào đây.
// Chú thích tranh chỉ ghi điều đã chắc (theo artwork_2025/2026.csv). Năm / vai trò / người cùng làm: để trống tới khi Chun xác nhận.
// Ảnh: scripts/19_portfolio_images.ps1 -> textures/content/works/<slug>.jpg (+ _t.jpg thumbnail)

export const BRAND = 'Chun Lampbo';

const img = (s) => `textures/content/works/${s}.jpg`;
const thumb = (s) => `textures/content/works/${s}_t.jpg`;

// ---------- Selected Works (màn hình máy tính) ----------
export const SELECTED_WORKS = {
  heading: 'SELECTED WORKS',
  subtitle: 'A selection of images, ideas, and things made to exist beyond the sketchbook.',
  categories: [
    { id: 'splash', name: 'Splash Art & Key Art', color: '#e8b85c', shade: '#b98a33',
      copy: 'Images built around a moment — character, composition, and atmosphere working together to make it count.',
      cta: 'Browse Splash Art & Key Art' },
    { id: 'fantasy', name: 'Fantasy & Illustration', color: '#9db69a', shade: '#6f8c6c',
      copy: 'Personal worlds, strange ideas, and visual experiments shaped by mood, light, and storytelling.',
      cta: 'Browse Fantasy & Illustration' },
    { id: 'gameui', name: 'Game Art & UI', color: '#7fa3c9', shade: '#5a7ea3',
      copy: 'Visuals designed to belong to a larger system — from individual assets to the interfaces players interact with.',
      cta: 'Browse Game Art & UI' },
    { id: 'interactive', name: 'Interactive & Experiments', color: '#d99a9a', shade: '#ad6d6d',
      copy: 'An ongoing collection of experiments in space, interaction, and the ways images can become experiences.',
      cta: 'Explore the experiments' },
  ],
  minItems: 1, // thư mục có ít hơn số này thì ẩn ("Add categories only when enough real projects exist")
};

// mỗi tranh: id, title, meta (IP · loại · khách – chỉ điều đã chắc), category, slug ảnh, process = ảnh quá trình thật (nếu có)
const W = (id, title, meta, category, slug, process = []) => ({
  id, title, meta, category, image: img(slug), thumb: thumb(slug),
  process: process.map(([s, label]) => ({ image: img(s), thumb: thumb(s), label })),
});
export const WORKS = [
  // Splash Art & Key Art
  W('dieuthuyen', 'Điêu Thuyền', 'Liên Quân Mobile (Arena of Valor) · Splash art · Garena', 'splash', 'aov_dieuthuyen',
    [['aov_dieuthuyen_colors', 'Color comps'], ['aov_dieuthuyen_process', 'Process']]),
  W('kahlii_tachi', 'Kahlii × Tachi', 'Liên Quân Mobile (Arena of Valor) · Splash art', 'splash', 'aov07_kahlii_tachi',
    [['aov07_step01', 'Early stage'], ['aov07_step06', 'Mid stage']]),
  W('wisp', 'Wisp', 'Liên Quân Mobile (Arena of Valor) · Splash art', 'splash', 'aov06_wisp'),
  W('hayate', 'Hayate', 'Liên Quân Mobile (Arena of Valor) · Splash art', 'splash', 'aov05_hayate'),
  W('veres_quillen', 'Veres & Quillen', 'Liên Quân Mobile (Arena of Valor) · Splash art', 'splash', 'aov04_veres_quillen'),
  W('board_conquest', 'Board and Conquest', 'Book cover · Board and Conquest', 'splash', 'board_and_conquest'),
  // Fantasy & Illustration
  W('dragon', 'Dragon', 'Personal work · Creature illustration', 'fantasy', 'dragon'),
  W('fantasy_warrior', 'Fantasy warrior', 'Personal work · Character illustration', 'fantasy', 'fantasy_warrior_2025'),
  W('shorekeeper', 'The Shorekeeper', 'Fan art · Wuthering Waves', 'fantasy', 'shorekeeper'),
  W('trial_seven', 'Trial of the Seven', 'Fan art · A Knight of the Seven Kingdoms', 'fantasy', 'trial_of_the_seven'),
  W('hwei', 'Hwei', 'Fan art · League of Legends', 'fantasy', 'hwei'),
  W('yone', 'Yone', 'Fan art · League of Legends', 'fantasy', 'yone'),
  // Game Art & UI
  W('spf_illustration', 'Game illustration', 'Mobile game art · Super Free Game', 'gameui', 'spf_illustration_fph'),
  W('spf_county_fair', 'County Fair background', 'Mobile game background · Super Free Game', 'gameui', 'spf_county_fair_bg'),
  W('spf_corgi', 'Corgi Ranger', 'Chibi character · Super Free Game', 'gameui', 'spf_corgi_ranger'),
  W('hungryfoo_feature', 'Store feature art', 'Mobile game · Hungryfoo', 'gameui', 'scrapsnake_feature'),
  W('hungryfoo_icon', 'App icon', 'Mobile game · Hungryfoo', 'gameui', 'scrapsnake_icon'),
  // Interactive & Experiments
  W('this_website', 'Chun Lampbo — the desk', 'Self-initiated · Interactive web · 3D · Work in progress', 'interactive', 'web_live_night',
    [['web_v000_original', 'Starting scene'], ['web_v002_lighting', 'Lighting tests'], ['web_v004_moods', 'Mood options'],
      ['web_v007_lightmap', 'Baked lightmap'], ['web_live_rain', 'On the web']]),
];

// ---------- 4 cuốn sách (kệ sách) – book_01..04 ----------
// pages: trang tranh trong sách (sau 2 trang mở đầu). cta.go: 'works:<category>' | 'works' | 'chrome'
export const BOOKS = [
  {
    title: 'Building the Lighthouse',
    subtitle: 'Interactive Web · 3D · Creative Experiments',
    intro: "A portfolio seemed like a reasonable place to put my work. Then I decided to build a tiny world around it. This is the story of an artist's desk, a questionable amount of ambition, and the ongoing effort to make a 3D space feel like somewhere you can actually be.",
    cta: { label: 'Explore Selected Works', go: 'works' },
    cover: '#3f5e7a',
    pages: [
      { slug: 'web_v000_original', caption: 'Starting scene' },
      { slug: 'web_v002_lighting', caption: 'Lighting tests' },
      { slug: 'web_v004_moods', caption: 'Mood options' },
      { slug: 'web_v007_lightmap', caption: 'Baked lightmap' },
      { slug: 'web_live_night', caption: 'On the web' },
      { slug: 'web_live_rain', caption: 'On the web — rain on the glass' },
    ],
  },
  {
    title: 'Legends in Motion',
    subtitle: 'Liên Quân Mobile · Splash Art · Key Visuals',
    intro: 'A character can be powerful. A composition can be dramatic. The challenge is making both work in the same frame. This chapter explores the visual decisions behind my selected game illustrations — from gesture and silhouette to lighting, color, and the final image.',
    cta: { label: 'View project details', go: 'works:splash' },
    cover: '#b5553c',
    pages: [
      { slug: 'aov_dieuthuyen', caption: 'Điêu Thuyền — Splash art' },
      { slug: 'aov_dieuthuyen_colors', caption: 'Điêu Thuyền — Color comps' },
      { slug: 'aov_dieuthuyen_process', caption: 'Điêu Thuyền — Process' },
      { slug: 'aov07_kahlii_tachi', caption: 'Kahlii × Tachi — Splash art' },
      { slug: 'aov07_step01', caption: 'Kahlii × Tachi — Early stage' },
      { slug: 'aov06_wisp', caption: 'Wisp — Splash art' },
      { slug: 'aov05_hayate', caption: 'Hayate — Splash art' },
      { slug: 'aov04_veres_quillen', caption: 'Veres & Quillen — Splash art' },
    ],
  },
  {
    title: 'Worlds After Dark',
    subtitle: 'Fantasy Illustration · Personal Work · Visual Development',
    intro: 'Some worlds begin with a brief. Others begin with a question, a strange silhouette, or a lighting idea that refuses to leave. These are the images I make to explore what draws me in — the characters, places, and moments that suggest a much larger story.',
    cta: { label: 'Explore the worlds', go: 'works:fantasy' },
    cover: '#7a8f5c',
    pages: [
      { slug: 'dragon', caption: 'Dragon — Personal work' },
      { slug: 'fantasy_warrior_2025', caption: 'Fantasy warrior — Personal work' },
      { slug: 'trial_of_the_seven', caption: 'Trial of the Seven — Fan art' },
      { slug: 'shorekeeper', caption: 'The Shorekeeper — Fan art' },
      { slug: 'hwei', caption: 'Hwei — Fan art' },
      { slug: 'yone', caption: 'Yone — Fan art' },
    ],
  },
  {
    title: 'Worlds You Can Play',
    subtitle: 'Mobile Game Art · UI · Visual Systems',
    intro: 'Game visuals have another job to do. They need to belong to the world, communicate clearly, and work at the size players actually see. This chapter brings together selected mobile game art and interface work, where visual style meets practical constraints.',
    cta: { label: 'View project details', go: 'works:gameui' },
    cover: '#d9a441',
    pages: [
      { slug: 'spf_illustration_fph', caption: 'Game illustration — Super Free Game' },
      { slug: 'spf_county_fair_bg', caption: 'County Fair background — Super Free Game' },
      { slug: 'spf_corgi_ranger', caption: 'Corgi Ranger — Super Free Game' },
      { slug: 'scrapsnake_feature', caption: 'Store feature art — Hungryfoo' },
      { slug: 'scrapsnake_icon', caption: 'App icon — Hungryfoo' },
    ],
  },
].map((b) => ({ ...b, pages: b.pages.map((p) => ({ ...p, image: img(p.slug) })) }));

// ---------- Bảng ghim (About) ----------
// go: 'works:<category>' | 'chrome' | 'book:<0-3>' | 'process' (mở dải ảnh quá trình ngay trong tờ giấy)
export const PINBOARD = {
  hoverLabel: 'Meet the artist',
  notes: [
    { avatar: img('shelby_duck'),
      text: "I'm Chun Lampbo, a visual artist working across game illustration, fantasy art, and visual experiments. I like images that feel as if something happened just before the frame — and something will happen just after it." },
    { heading: 'Things I Keep Looking For',
      text: 'Atmosphere over decoration. A strong silhouette over unnecessary detail. Lighting that tells you where to look. And just enough mystery to make you stay.',
      cta: 'Explore Fantasy & Illustration', go: 'works:fantasy' },
    { heading: 'How I Find My Way',
      text: "I rarely begin with the whole answer. I start with shapes, references, and a few possibilities. Then I test, remove, rebuild, and keep going until the image starts to say what I wanted it to say.",
      cta: 'See the process', go: 'process',
      process: { work: 'dieuthuyen', steps: [['aov_dieuthuyen_process', 'Process'], ['aov_dieuthuyen_colors', 'Color comps'], ['aov_dieuthuyen', 'Final']] } },
    { heading: 'Things Worth Getting Lost In',
      text: "Fantasy worlds. Unusual characters. Dramatic lighting. The relationship between a single image and the larger world it hints at. I'm interested in making work that gives the imagination somewhere to go.",
      cta: 'Explore the worlds', go: 'book:2' },
    { heading: 'Currently Looking for...',
      text: "Interesting worlds. Clear creative intentions. People who care about the image as much as I do. If you're building something worth getting lost in, I'd like to hear about it.",
      cta: 'Start a project', go: 'chrome', signal: true },
  ].map((n) => (n.process ? { ...n, process: { ...n.process, steps: n.process.steps.map(([s, label]) => ({ thumb: thumb(s), label })) } } : n)),
};
