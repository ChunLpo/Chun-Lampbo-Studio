// Tất cả thông số chỉnh tay nằm ở đây (Chun có thể sửa số mà không cần đọc code khác).

export const PATHS = {
  model: 'models/room.glb',
  lightmap: (atlas, mood) => `textures/bake/lm_${atlas}_${mood}.png`,   // từ scripts/07_bake.py
  albedo: (atlas) => `textures/bake/albedo_${atlas}.png`,
  backdrop: (mood) => `textures/bake/backdrop_${mood}.jpg`,   // ảnh ngoài cửa sổ (scripts/09_window_view.py)
  backdropSkirt: (mood) => `textures/bake/backdrop_${mood}_skirt.jpg`,   // tấm nền phụ lớn phía sau (scripts/13_pano_backdrop.py)
  probes: 'textures/bake/probes.json',   // ánh sáng ngày/đêm tại chỗ cho vật không bake (08_export_web.py)
  draco: 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/gltf/',
};

// Tấm nền phụ phía sau tấm nền chính (toạ độ cảnh: x ngang, y đứng, z sâu) – che mép khi camera xoay sát cửa sổ.
// Phải khớp SKIRT_X / SKIRT_Y trong scripts/13_pano_backdrop.py
// Khung cảnh ngoài cửa sổ dựng từ window_view.blend (scripts/14_window_view_render.py). enabled: false = dùng ảnh cũ
export const WINDOW_VIEW = {
  enabled: false,            // tắt: dùng lại ảnh nền cửa sổ cũ (backdrop_*.jpg) – chờ ảnh Chun tự render
  dir: 'textures/window/',
  breath: 0.5,       // đèn đêm "thở" mạnh bao nhiêu
  blur: 2.2,         // làm mờ (mip bias) – cảnh xa không cần nét
  aberration: 0.0005,// quang sai màu (lệch đỏ/xanh) tạo chiều sâu
  noise: 0.035,      // nhiễu hạt
};
export const BACKDROP_SKIRT = { x: [-80, 90], y: [-60, 70], z: -5.95 };
// Mái, sàn, 2 tường bên trong file Blender chìa ra ngoài tường cửa sổ -> nhìn qua cửa sổ thấy mép của chúng.
// Web cắt bỏ phần nằm ngoài mặt tường cửa sổ (z < cutZ) lúc nạp phòng. Không đổi file Blender.
export const CLIP_OUTSIDE = { names: ['roof', 'floor', 'wall001', 'wall002'], cutZ: -1.52 };

// Atlas lightmap (vật liệu có extras lm_atlas = 'shell' | 'props' | 'desk' | 'misc')
export const ATLASES = ['shell', 'props', 'decor', 'desk', 'movable', 'glossy'];

// Hậu kỳ màu (luôn bật): nâng vùng tối + nhuộm màu theo mood, để phòng tối mà không đen kịt.
// Chỉnh trực tiếp bằng bảng trượt: mở trang với ?tune
export const GRADE = {
  day:   { lift: 0.07, color: [0.36, 0.48, 0.38] },   // xanh rêu
  night: { lift: 0.06, color: [0.26, 0.24, 0.42] },   // tím than
};

// Camera chính diện (khớp CAM_front trong Blender; nếu GLB có CAM_front thì dùng camera đó)
export const CAMERA = {
  fov: 22.9,
  position: [0.34, 4.69, 10.9],
  target: [0.34, 3.64, -1.1],
  orbitAzimuth: 67.5,   // độ, mỗi bên (tổng 135°)
  orbitPolar: 50.5,     // độ, lên/xuống
  zoomSteps: 3,         // số nấc cuộn quanh khoảng cách mặc định
  zoomStep: 0.6,        // mỗi nấc (đơn vị cảnh)
  // hộp an toàn trong phòng: xoay xa thì máy quay tự tiến vào để không ra ngoài tường/trần/sàn
  bounds: { min: [-7.3, 0.5, -50], max: [9.4, 7.6, 50] },
  focusFill: 0.62,      // khi zoom vào vật: vật chiếm ~62% khung hình
  screenFill: 0.98,     // Wacom / iPad: màn hình gần kín khung hình (1 = chạm mép)
  pinGroupFill: 0.85,   // bảng ghim: bấm 1 nhóm giấy -> nhóm chiếm ~85% khung hình
  focusMin: 1.2,        // gần nhất (đơn vị cảnh)
  flatTilt: 0.35,
  // mở trang: máy quay trôi từ xa vào góc mặc định
  intro: { duration: 3.2, distance: 1.25, up: 6, side: -9, lookUp: 0.5 },   // giây, x khoảng cách, độ cao hơn, độ lệch ngang, nhìn cao hơn (m)      // vật nằm ngang (bảng vẽ, sổ): nghiêng góc nhìn về phía người xem
};

// Mood: 0 = ngày, 1 = đêm (trùng công tắc "night" trong Blender)
export const MOOD = {
  start: 1,                    // mở trang ở mood đêm (mood chính)
  duration: 1.6,              // giây chuyển ngày <-> đêm
  exposure: { day: 1.0, night: 1.23 },   // = 2^exposure trong Blender (0 / 0.3)
  // độ sáng cho vật KHÔNG bake (lá thẻ, màn hình...) để hoà với ảnh bake
  unbakedTint: { day: [1.0, 0.93, 0.82], night: [0.42, 0.40, 0.50] },
  screenGlow: { day: 0.9, night: 1.25 },
  // vật không bake lấy ánh sáng tại chỗ (probe): gain = nhân sáng, floor = sáng tối thiểu (x unbakedTint)
  probe: { gain: 1.8, floor: 0.35 },
};

// Sáng tối thiểu cho vật đã bake nhưng ra quá tối (tên mesh trong GLB -> mức sáng ngày / đêm)
// Cylinder031_3 = chùm lá treo trên kệ cạnh cửa sổ
export const LM_FLOOR = {
  Cylinder031_3: { day: 0.2, night: 0.2 },
  pinboard_board: { day: 0.22, night: 0.3 },   // thanh gỗ dưới bảng ghim (About me) bị bake cháy đen
};

// Nhân sáng riêng từng vật đã bake (<1 = tối đi). Tên mesh hoặc tên nhóm cha trong GLB.
// Base_LEAF335 = chùm lá trên nóc tủ sách (Chun: quá sáng, nổi quá)
export const LM_GAIN = {
  Base_LEAF335: 0.5,
  Cylinder031_3: 0.45,   // cây treo cạnh cửa sổ (đã toy) – dịu lại cho hợp tường
};

// Lá kiểu đồ chơi (bỏ vân ảnh chụp, tô màu phẳng) – tên mesh/nhóm -> màu. variation = độ đậm nhạt giữ lại (0 = phẳng hẳn)
// FEUILLE = lá cây đứng dưới sàn bên phải giá sách
export const TOY_COLOR = {
  variation: 0.22,
  dayGain: 0.6,              // ban ngày dịu lại (Chun: ngày hơi sáng quá)
  FEUILLE: '#5e8f3c',        // cây đứng bên phải giá sách
  Plane036: '#5e8f3c',       // cây leo trên nóc giá sách (trái)
  Cylinder031_3: '#5e8f3c',  // cây leo treo trên kệ cạnh cửa sổ (phải)
};

// Công tắc ngày/đêm trên tường: màu tấm + nút gạt (shading matcap kiểu đồ chơi), độ đậm bóng đổ lên tường
export const SWITCH_LOOK = {
  switch_plate: '#efe6d6',
  switch_rocker: '#e8b85c',
  shadow: 0.55,};

// About me (hộp name card trên bàn): 4 tờ giấy xếp chồng, bấm tờ trên cùng để rút ra xem tờ sau.
// Thay thông tin: đặt image: 'textures/content/about_1.jpg' (tỉ lệ ngang:dọc = aspect). image: null = tờ tạm có chữ.
export const ABOUT_CARDS = {
  aspect: 1.5,        // ngang / dọc của 1 tờ
  distance: 3,        // cách camera (đơn vị cảnh)
  fill: 0.55,         // tờ giấy chiếm ~55% chiều ngang khung hình
  cards: [
    { title: 'Profile', image: null, lines: ['Chun – game & film illustrator', 'Based in …', 'Tap the card to see the next one →'] },
    { title: 'Capabilities', image: null, lines: ['Splash art · Key art', 'Card illustration · Concept art', 'Visual development'] },
    { title: 'Experience', image: null, lines: ['Studio / client …', 'Project …', 'Year …'] },
    { title: 'Collaboration', image: null, lines: ['How I work with teams', 'Timeline · Revisions', 'Say hello on the computer!'] },
  ],
};

// Vật đang nhấc lên (sách...): ánh sáng đều thay cho ánh sáng bake (RGB, ngày / đêm)
export const LIFT_LIGHT = {
  day: [1.15, 1.08, 0.98],
  night: [0.95, 0.82, 0.68],
};

// Đồ bóng (màn hình, iPad, Wacom, cốc, radio, chuột, đèn): phản chiếu ảnh chụp căn phòng
export const GLOSS = {
  strength: 1.0,        // độ mạnh phản chiếu
  roughScale: 1.0,      // nhân độ nhám từ Blender (nhỏ hơn = bóng gương hơn)
  minRough: 0.08,
  maxLod: 6,            // độ nhoè tối đa của ảnh phản chiếu
  probePos: [0.6, 3.3, 0.1],   // vị trí "máy ảnh" chụp căn phòng (giữa mặt bàn)
  size: 256,
};

// Phát sáng (bloom): chỉ chỗ rất sáng (bóng đèn, màn hình, vệt nắng)
export const BLOOM = {
  day:   { strength: 0.25, radius: 0.5, threshold: 3.0 },
  night: { strength: 0.35, radius: 0.5, threshold: 5.0 },
};

// Đèn bàn bật / tắt (bấm vào đèn). Tắt = trừ ánh sáng riêng của đèn (lm_<atlas>_lamp, scripts/12_bake_lamp_off.py)
export const LAMP = {
  dayK: 0.1447,                           // đèn ban ngày yếu hơn ban đêm (110 / 760) – script 12 in ra số này
  // hiệu chỉnh: ảnh đèn bake riêng mạnh hơn phần đèn trong lightmap gốc -> chỉ trừ bớt 1 phần (nhỏ hơn = tắt đèn sáng hơn)
  calib: { day: 0.5, night: 0.55 },
  minKeep: 0.22,                          // khi tắt đèn, mọi chỗ còn ít nhất 22% ánh sáng (không đen kịt)
  duration: 0.35,                         // giây chuyển bật <-> tắt (nhanh như bấm công tắc thật)
  offBulb: 0.06,                          // bóng đèn khi tắt còn bao nhiêu độ sáng
  offUnbaked: { day: 0.95, night: 0.7 },  // vật không bake (lá thẻ...) tối đi khi tắt đèn
  offExposure: { day: 1.0, night: 1.18 }, // tắt đèn ban đêm: nâng nhẹ độ sáng chung (mắt quen tối)
};

// Vệt sáng dưới đèn bàn (nón sáng giả)
export const LAMP_CONE = {
  shadeMesh: 'Circle007',           // lưới chụp đèn: nón tự lấy tâm + hướng + độ rộng miệng từ đây
  height: 1.2,
  mouth: 0.85,                      // miệng nón = 85% miệng chụp đèn
  spread: 0.45,                     // nón loe ra bao nhiêu mỗi mét
  offset: 0.0,                      // dời đỉnh nón dọc trục (m, + = xuống)
  // dự phòng khi không tìm thấy chụp đèn:
  radiusTop: 0.12, radiusBottom: 0.75, tilt: [0.12, 0, 0],
  color: [1.0, 0.68, 0.38],         // ~2700K
  intensity: { day: 0.08, night: 0.35 },
  bulbGlow: { day: 4.0, night: 12.0 }, // độ sáng bóng đèn (để bloom tỏa)
};

// Radio: 2 núm (tách trong scripts/11_final_edits.py). tracks = [{ name: 'Tên bài', src: 'sounds/xxx.mp3' }, ...]
// Để trống = phát nhạc nền tự tạo (3 kênh) để thử. Nhạc miễn phí: Pixabay Music, Free Music Archive.
export const RADIO = {
  knobLeft: 'radio_knob_L',    // bật / tắt
  knobRight: 'radio_knob_R',   // đổi bài
  pop: 0.035,                  // núm nổi ra trước khi rê chuột (m)
  volume: 0.5,
  tracks: [],
};

// Sách vừa nhấc lên: lơ lửng + xoay nhẹ theo chuột
export const BOOK_FLOAT = {
  yaw: 0.35, pitch: 0.22,   // xoay tối đa theo chuột (rad)
  bob: 0.03, speed: 1.6,    // nhấp nhô lên xuống (m, tốc độ)
  drift: 0.04,              // tự lắc nhẹ khi đứng yên
  dim: 0.6, 
};

// Mở sách (bản thử): bấm cuốn sách đang cầm -> bìa lật mở, trang bay theo
export const BOOK_OPEN = {
  duration: 1.2,            // giây
  fill: 0.86,               // sách mở gần full màn hình (chừa chỗ cho nút CTA của chương ở dưới)
  maxScale: 6,
  flip: 0.75,               // giây lật 1 trang
  pages: 8,                 // số trang tạm khi dự án chưa có ảnh trang (PROJECTS[i].pages = ['textures/...jpg', ...])
  tilt: 0.06,               // sách đang mở nghiêng nhẹ theo chuột (rad)
  blur: 2.2,                // làm mờ nền khi cầm/mở sách (0 = không mờ)
  dim: 0.6,               // nền tối phía sau sách khi mở (0 = không tối, 1 = đen hẳn)
  pageColor: '#f6eedd',
  coverColors: ['#7a8f5c', '#b5553c', '#3f5e7a', '#d9a441'], // màu bìa tạm khi chưa có ảnh bìa (PROJECTS[i].cover)
};

// Màn hình radio (chữ 8-bit): dòng 1 = title, dòng 2 = tên bài đang phát (idle = khi tắt)
export const RADIO_SCREEN = {
  mesh: 'Circle010_7',      // ô kính oval của radio
  title: 'Chun Lampbo',
  idle: '- OFF -',
  color: '#ffb347',         // màu chữ hổ phách
  glow: 1.6,                // độ sáng màn hình
  subtitle: '2D/3D Artist', // dòng thứ 2
  inset: 1.06,              // màn hình phủ kín ô kính (lớn hơn 1 chút để không hở mép)
  radius: 0.3,              // bo góc (x chiều cao màn hình)
  lift: 0.0,
  scrollSpeed: 70,          // tốc độ chạy chữ (px/giây)
};

// Cốc cà phê: khói + bấm để húp
export const MUG = {
  root: 'MUG_root', cup: 'mug_coffee', coaster: 'mug',
  sips: 4,                     // số ngụm là hết cốc (bấm tiếp = rót cốc mới)
  innerRadius: 0.36,           // bán kính mặt cà phê (x bề rộng đế cốc)
  fullDepth: 0.05, emptyDepth: 0.33,   // mặt cà phê thấp hơn miệng cốc (m) khi đầy / gần hết
  coffeeColor: '#3b2416',
  lift: 0.35, toward: 0.25, tilt: 0.55,  // nhấc lên, kéo về phía người xem, nghiêng (rad)
  steamWidth: 0.35, steamHeight: 0.9, steamOpacity: 0.32,
};

// Wacom: giao diện Photoshop trên bảng vẽ. Mỗi tab = 1 tranh: lớp SKETCH phủ trên, tẩy để lộ FINAL.
// sketch: null = tạm tự tạo bản phác xám từ final (thay bằng file sketch thật của Chun)
export const TABLET = {
  brush: 100,                  // bán kính cọ (px trên giao diện rộng 1600)
  ratio: 12 / 9,               // khung tranh mặc định 12:9 (ảnh khác tỉ lệ sẽ được cắt cho tràn khung)
  // ảnh từ refs/wacom (scripts/16_content_images.ps1): tên = tên tab, "<tên> final" = tranh lộ ra bên dưới
  arts: [
    { name: 'The Shorekeeper', sketch: 'textures/content/wacom/the_shorekeeper_sketch.jpg', final: 'textures/content/wacom/the_shorekeeper_final.jpg' },
    { name: 'Tachi Kahlii', sketch: 'textures/content/wacom/tachi_kahlii_sketch.jpg', final: 'textures/content/wacom/tachi_kahlii_final.jpg' },
    { name: 'Trial of 7', sketch: 'textures/content/wacom/trial_of_7_sketch.jpg', final: 'textures/content/wacom/trial_of_7_final.jpg' },
    { name: 'Wisp', sketch: 'textures/content/wacom/wisp_sketch.jpg', final: 'textures/content/wacom/wisp_final.jpg' },
  ],
};

// iPad: trình phát video "Lighthouse Broadcasts" (Notion) – KHÔNG hiện tên video.
// Thêm clip: chép file .mp4 (H.264, ~720p, ngắn) vào web/textures/content/ipad/video/ rồi ghi đường dẫn vào videos,
// vd videos: ['textures/content/ipad/video/01_lighthouse.mp4', 'textures/content/ipad/video/02_process.mp4']
// videos để trống = iPad chiếu tranh (images) như cũ, nút trái / phải để chuyển.
export const IPAD = {
  videos: ['textures/content/ipad/video/01_lighthouse.mp4'], // bản thử – scripts/20_ipad_intro_clip.ps1
  images: [
    'textures/content/ipad/aov06_preview_copy.jpg',
    'textures/content/ipad/aov07_khaliixtachi_2.jpg',
    'textures/content/ipad/aov07_khaliixtachi_3.jpg',
    'textures/content/ipad/board_and_conquest_copy_3.jpg',
    'textures/content/ipad/dragon4.jpg',
    'textures/content/ipad/sketch_hayate_copy_2.jpg',
    'textures/content/ipad/sketch_hayate_copydas.jpg',
  ],
};

// Hiệu ứng ống kính: mặc định LOW (nút FX đổi on / low / off)
export const FX_DEFAULT = 'low';   // 'on' | 'low' | 'off'
export const DUST = false;         // hạt bụi trong nắng

// Hiệu ứng ống kính (Chun thích look analog rõ)
export const LENS = {
  on:  { caCenter: 0.0002, caEdge: 0.0095, grain: 0.07, vignette: 0.22, edgeBlur: 1.0 },
  low: { caCenter: 0, caEdge: 0, grain: 0.04, vignette: 0.18, edgeBlur: 0 },   // mặc định: bỏ quang sai màu + mờ viền, giữ hạt film + vignette
};

// Tên object trong Blender -> vai trò tương tác (scripts/05_model_cleanup.py đặt tên)
export const OBJECTS = {
  books: ['book_01', 'book_02', 'book_03', 'book_04'],
  monitor: 'monitor_screen',
  monitorRoot: 'MONITOR_root',
  tablet: 'tablet_active_area',
  tabletRoot: 'TABLET_root',
  ipad: 'ipad_screen',
  ipadRoot: 'ipad',          // iPad cạnh màn hình = phát video quá trình
  cardBox: 'FOLDER_root',    // hộp cạnh màn hình = card box (About me, 4 thẻ)
  notebook: 'NOTEBOOK_root',
  lamp: ['lamp', 'lamp_bulb', 'LAMP_root'],
  lampBulb: 'lamp_bulb',
  pinboard: ['PINBOARD_c1', 'PINBOARD_c2', 'PINBOARD_c3', 'PINBOARD_c4'],
  pinboardBoard: 'pinboard_board',
  drawers: ['desk_drawer_1', 'desk_drawer_2', 'desk_drawer_3'],
  cabinetDoor: 'desk_drawer_side',
  switch: ['SWITCH_root', 'switch_plate', 'switch_rocker'],
  switchRocker: 'switch_rocker',
  mouse: ['MOUSE_root', 'mouse_top', 'mouse_base', 'mouse_wheel'],   // bấm chuột = đổi cửa sổ trên màn hình
  backdrop: 'window_backdrop',
  glass: 'window_glass',
  rain: 'window_rain_streaks',
};

// 4 cuốn sách = 4 chương (Notion Book 01–04). Chữ + tranh sửa ở js/content.js -> BOOKS
export { BOOKS as PROJECTS } from './content.js';

// ===== Màn hình desktop trên Dell (theo bản Design "Chun Studio – Desktop & Notebook") =====
// Ảnh tạm: thay 'textures/content/...' bằng file thật. Link mạng xã hội để '' = chưa có (không bấm được).
const PH = 'textures/content/tablet_art.png'; // ảnh tạm
export const DESKTOP = {
  // màn hình khi nhìn từ xa = ảnh chụp chính giao diện desktop (tự cập nhật). Độ nét ảnh chụp (1 = 1920×1080)
  screenScale: 0.6,
  wallpaper: PH,
  clock: { day: '5:40 PM', night: '11:40 PM' },
  email: '', // ví dụ 'hello@chun.studio' – để trống = hiện "[your@email.com]"
  // Ô "để lại email" (Let's work together): dán link form của dịch vụ gửi mail vào đây.
  // Gợi ý: Formspree (formspree.io – có trả lời tự động bản trả phí) hoặc Web3Forms (miễn phí).
  // Để trống = giả lập gửi (hiện "Sent" nhưng chưa gửi thật).
  contactEndpoint: '',
  services: ['Splash art', 'Key art', 'Card illustration', 'Concept art', 'Visual development'],
  social: [
    { name: 'ArtStation', color: '#13aff0', shade: '#0b84b8', mark: 'A', url: '' },
    { name: 'Instagram', color: 'linear-gradient(45deg,#f58529,#dd2a7b,#8134af)', shade: '#6a2a8f', mark: 'IG', url: '' },
    { name: 'Behance', color: '#1769ff', shade: '#0f4bbd', mark: 'Bē', url: '' },
    { name: 'LinkedIn', color: '#0a66c2', shade: '#074a8d', mark: 'in', url: '' },
    { name: 'X', color: '#111111', shade: '#000000', mark: 'X', url: '' },
  ],
  // Selected Works: thư mục tự sinh từ "category" của từng tranh; màu thư mục ở đây
  categories: [
    { name: 'Game Art', color: '#e8b85c', shade: '#b98a33' },
    { name: 'Splash Art', color: '#d99a9a', shade: '#ad6d6d' },
    { name: 'Key Art', color: '#9db69a', shade: '#6f8c6c' },
    { name: 'Card Illustration', color: '#b9a3d0', shade: '#8e77a8' },
    { name: 'Concept Art', color: '#7fa3c9', shade: '#5a7ea3' },
  ],
  artworks: [
    { title: 'Artwork title', category: 'Game Art', image: PH, caption: '' },
    { title: 'Artwork title', category: 'Game Art', image: PH, caption: '' },
    { title: 'Artwork title', category: 'Splash Art', image: PH, caption: '' },
    { title: 'Artwork title', category: 'Key Art', image: PH, caption: '' },
    { title: 'Artwork title', category: 'Key Art', image: PH, caption: '' },
    { title: 'Artwork title', category: 'Card Illustration', image: PH, caption: '' },
    { title: 'Artwork title', category: 'Concept Art', image: PH, caption: '' },
  ],
  // Quá trình (Photoshop: các lớp từ trên xuống; Blender: các bước). "filter" chỉ để giả lập khi chưa có ảnh thật.
  process: [
    {
      title: 'Project One',
      ps: [
        { name: 'Final paint', image: PH },
        { name: 'Lighting pass', image: PH, filter: 'saturate(.55) brightness(.9)' },
        { name: 'Color flats', image: PH, filter: 'saturate(.4) contrast(.7) blur(1px)' },
        { name: 'Sketch', image: PH, filter: 'grayscale(1) contrast(1.8) brightness(1.25)' },
      ],
      bl: [
        { name: 'Blockout', image: PH, filter: 'grayscale(1) contrast(.6) brightness(1.2) blur(3px)' },
        { name: 'Lighting', image: PH, filter: 'grayscale(.3) brightness(.85)' },
        { name: 'Render', image: PH },
      ],
    },
    { title: 'Project Two', ps: [{ name: 'Final paint', image: PH }, { name: 'Sketch', image: PH, filter: 'grayscale(1) contrast(1.8)' }], bl: [{ name: 'Render', image: PH }] },
  ],
};

// Notebook: milestone (essential = phần chính; hidden = hiện "???" khi chưa tìm thấy)
export const MILESTONES = [
  { id: 'works', label: 'View a selected work', essential: true, go: 'works' },
  { id: 'process', label: 'Explore a process example', essential: true, go: 'ps' },
  { id: 'about', label: 'Meet the artist', essential: true, go: '3d:about' },
  { id: 'contact', label: 'Say hello', essential: true, go: 'chrome' },
  { id: 'pinboard', label: 'Read the pinboard notes', go: '3d:pinboard' },
  { id: 'book', label: 'Open a project book', go: '3d:books' },
  { id: 'secret', label: 'A studio secret', hidden: true },
];
// Notebook: trang Contents
export const NOTEBOOK_CONTENTS = [
  { label: 'Selected Works', go: 'works' },
  { label: 'Process', note: 'Photoshop · Blender', go: 'ps' },
  { label: 'Project books', note: 'bookshelf', go: '3d:books' },
  { label: 'About me', note: 'card box', go: '3d:about' },
  { label: 'About', note: 'pinboard', go: '3d:pinboard' },
  { label: 'Gallery', note: 'iPad', go: '3d:ipad' },
  { label: 'Say hello', go: 'chrome' },
];
// Dòng gợi ý lần đầu vào trang (tự tắt sau vài giây hoặc khi bấm). '' = không hiện
export const INTRO_HINT = ''; // (đã thay bằng bảng chào WELCOME bên dưới)

// Bảng chào khi mới vào trang (2 bước) và bảng chúc mừng khi đã mở đủ 4 ứng dụng trên máy tính
export const WELCOME = {
  show: true,
  title: 'Welcome to my studio!',
  tips: [
    'Hover around the room – anything that lights up can be clicked. Click and drag to look around.',
    'Lost? The Notebook button down here takes you anywhere.',
  ],
  ok: 'OK, got it',
  after: "That's all you need to know. Have fun – and don't forget to check out my computer!",
  go: "Let's go",
};
export const CONGRATS = {
  title: 'You did it!',
  text: "You've opened everything on my computer – thanks for taking the time to look around. Now have fun hanging around the studio… maybe try the Wacom tablet?",
  tryIt: 'Try the Wacom',
  later: 'Keep exploring',
};

// Card box: rê chuột -> tập giấy bên trong hộp nhô lên
// Không khí: tia nắng qua cửa (ban ngày), quầng sáng cửa sổ, bụi lơ lửng (sáng lên trong nắng / nón đèn)
export const ATMOS = {
  sunDir: [-0.755, -0.464, 0.464],   // hướng nắng = LIGHT_sun_patch trong Blender
  beamLength: 5.5,
  beamIntensity: 0.07,               // độ sáng tia nắng
  beamColor: [1.0, 0.72, 0.42],
  windowGlow: 0.22,                  // quầng sáng quanh ô cửa ban ngày
  windowGlowSpread: 1.0,             // = đúng ô cửa (không phủ lên tường)
  windowGlowColor: [1.0, 0.78, 0.5],
  dust: {
    count: 900,
    box: { min: [-6.5, 0.6, -1.2], max: [8.5, 7.2, 4.5] },
    size: 12,                        // cỡ hạt
    air: 0.09,                       // bụi trong không khí thường
    airNight: 0.6,                   // ban đêm còn bao nhiêu
    lampReach: 1.6,                  // bụi sáng trong nón đèn tới bao xa
    lampDay: 0.3,                    // ban ngày bụi quanh đèn mờ hơn
  },
};

// Mưa ngoài cửa sổ (chỉ mood đêm)
export const RAIN = {
  intensity: 1.0,           // độ rõ tổng (1 = kính phủ hẳn, 0 = không thấy)
  amount: 1.0,              // số lượng giọt (0.5 = thưa, 1.5 = dày)
  dropSize: 0.55,           // cỡ giọt (1 = to như bản đầu, 0.5 = nhỏ một nửa)
  fog: 2.6,                 // độ nhòe của kính đọng hơi nước (0 = trong, 5 = rất nhòe)
  refract: 0.09,            // độ bẻ cong ảnh trong giọt (lớn = lộn ngược mạnh hơn)
  fogTint: [0.75, 0.82, 1.0], // màu hơi nước (hơi xanh lạnh)
  glassShift: -0.37,        // lùi kính ra sau khung cửa sổ (m)
};

// Hiệu ứng rê chuột vui nhộn (tên vật trong GLB). rise: nhô lên; tilt: nghiêng; sway: đung đưa
export const HOVER_FX = {
  book_01: { type: 'rise', lift: 0.07, angle: 0.05 },
  book_02: { type: 'rise', lift: 0.07, angle: 0.05 },
  book_03: { type: 'rise', lift: 0.07, angle: 0.05 },
  book_04: { type: 'rise', lift: 0.07, angle: 0.05 },
  TABLET_root: { type: 'tilt', angle: 0.09, lift: 0.05 },
  NOTEBOOK_root: { type: 'tilt', angle: 0.1, lift: 0.05 },
  Basil_A002: { type: 'sway', angle: 0.035, speed: 1.6 },   // đung đưa nhẹ liên tục (gió nhẹ)
  Basil_B002: { type: 'sway', angle: 0.035, speed: 1.9 },
};

// Hộp hồ sơ (About me): vài tờ giấy trong khe giữa, nhô lên khi rê chuột
export const CARD_PEEK = {
  inner: 'folder_main',                      // khe chứa giấy
  colors: ['#f4ead5', '#fff8ea'],            // màu từng tờ (2 tờ, nằm gọn trong khe)
  width: 0.600,                              // rộng (x chiều dài khe)
  shift: -0.025,                              // dời ngang trong khe (m) để không lòi ra mép phải
  aspect: 2.1,                               // ngang / dọc (= tờ About me)
  gap: 0.014,                                // khoảng cách giữa các tờ
  slot: 0.55,                                // vị trí trong khe (0 = sát tấm sau, 1 = giữa thân hộp)
  rise: 0.14,                                // nhô lên bao nhiêu (m)
  stagger: 0.06,                             // tờ sau bật lên ngay sau tờ trước (giây)
};
export const NOTEBOOK_NOTES = ['Coffee #3 today. The duck disapproves.', 'Lighting first, details later.'];

// Menu trên cùng -> hành động
// Menu: Selected Works · About · Contact (Notion Global: luôn có đường tới Selected Works + Contact)
export const NAV = {
  home: { action: 'home' },
  service: { action: 'about' },                        // card box (hộp thẻ cạnh màn hình) – không còn trên menu
  portfolio: { action: 'monitor', window: 'works' },   // máy tính = nơi xem tác phẩm chính (spec)
  about: { action: 'pinboard' },                       // bảng ghim = About (5 tờ ghi chú, Notion "Pinboard — About")
  contact: { action: 'monitor', window: 'chrome' },
  notebook: { action: 'notebook' },                    // nút Notebook cố định (góc dưới trái)
};

// Con mèo (js/cat.js, models/cat.glb = LazyCat từ refs/fbx_Cat – scripts/21_cat_lazy.py; bản tạm cũ: 19_cat_placeholder.py)
// Vị trí = toạ độ thế giới (đơn vị cảnh ~ 30 cm). yaw: hướng mặt mèo (0 = sang phải, 3.14 = sang trái)
export const CAT = {
  model: 'models/cat.glb',
  scale: 0.17,                                  // mèo dài ~5.7 (scripts/21_cat_lazy.py) -> ~1.0 (mèo con mũm mĩm ≈ 30 cm) – vừa lòng ngăn kéo
  drawer: 'desk_drawer_1',                       // ngăn kéo TRÊN CÙNG: mèo ngủ trong đó lúc đầu
  inDrawer: { pos: [1.36, 1.8, 0.18], yaw: -1.57 }, // đáy ngăn ~1.75; mặt hướng ra ngoài (về phía người xem). yaw: 0 = mặt nhìn +X (sang phải), -1.57 = nhìn ra trước
  chair: { pos: [0.1, 1.46, 1.15], yaw: -2.0 },  // trên mặt ghế, ra trước mép bàn (z 0.87) -> đứng 2 chân không bị mặt bàn cắt; mặt chéo 3/4 về người xem (đầu lọt khe giữa lưng ghế và tay vịn)
  bowl: null,                                    // (bỏ bát ăn – mini game cho ăn từ khay đồ, js/puzzle.js) cũ: [1.55, 0, 2.0]
  treatTime: 1.1,                                // ăn 1 miếng từ khay bao lâu (giây)
  partyTime: 7,                                  // ăn mừng bao lâu (giây) – tạm, chờ hoạt ảnh meme
  eatGap: 0.5,                                   // mèo đứng cách bát bao xa khi ăn
  eatTime: 4,                                    // ăn bao lâu (giây)
  sleepAfter: 25,                                // nằm trên ghế bao lâu không ai chơi thì ngủ (giây)
  jumpArc: 0.45,                                 // độ cao cú nhảy
  jumpSpeed: 0.9,                                // tốc độ clip Jump (nhỏ = chậm)
  stretchSpeed: 0.85,                            // tốc độ vươn vai
  shadowSize: 1.0,
  // màu theo tên vật liệu (x ánh sáng phòng). LazyCat chưa có texture gốc (cat1_v3.png) -> tô màu phẳng
  colors: { Fur: [0.09, 0.085, 0.09], Eye: [0.85, 0.7, 0.25], Grey: [0.035, 0.032, 0.036], White: [0.6, 0.58, 0.55], Pink: [0.7, 0.38, 0.42] },
  // mắt (vẽ bằng shader – js/cat.js eyeMaterial): material = tên vật liệu khối mắt trong cat.glb
  eye: { material: 'Eye', iris: [0.62, 0.36, 0.02], rim: [0.2, 0.1, 0.01], pupil: [0.25, 0.37], out: 0.25, up: 0.0, shine: 1.0 },
  flatShading: false,                            // tô góc cạnh (mèo low-poly cũ = true; LazyCat mịn = false)
  jumpTime: 0.55,                                // thời gian bay khi nhảy (mèo không có clip Jump)
  petClips: ['HeadBump', 'Groom', 'Reach'],      // bấm mèo: chọn ngẫu nhiên 1 động tác có trong cat.glb (HeadBump = dụi đầu, Chun làm sau). Bỏ Swat (vả = giận)
  // clip 'Jump' (khi Chun làm trong cat_anim.blend): khung cất cánh / chạm đất (24 fps) để khớp đường bay
  jumpClip: { takeoff: 12, land: 24, speed: 1 },
  // lớp "sống động" cộng sau animation (js/cat.js updateLife)
  life: {
    lookMax: 55, lookHold: 1.6, lookSpeed: 4,   // nhìn theo chuột: góc tối đa (độ), nhìn thêm bao lâu sau khi chuột dừng, độ nhanh quay đầu
    blink: 0.2, slowBlink: 0.9, blinkGap: [2.5, 6], // chớp mắt (giây): thường / chậm ("thương"), khoảng cách giữa 2 lần
    earTwitch: 0.45,                            // giật tai (radian)
    tailFlick: 0.06, tailLash: 0.35,            // vẫy chóp đuôi thường / quất khi khó chịu
    turnSpeed: 3.2,                             // xoay người (radian / giây)
    aimTime: 0.35, crouchTime: 0.55, crouch: 0.16, wiggle: 0.07, // trước khi nhảy: nhìn chỗ đáp, khom, độ khom, lắc mông
  },
  bowlColor: [0.78, 0.36, 0.3],
  foodColor: [0.58, 0.38, 0.22],
};

// Mini game "Bí ẩn con mèo" (js/puzzle.js) – NHÁNH THỬ NGHIỆM. Toạ độ = thế giới (đơn vị cảnh ~ 30 cm)
export const PUZZLE = {
  feedOrder: [['yellow', 2], ['red', 1], ['green', 3]],   // số lần cho ăn mỗi món, theo thứ tự (tờ giấy trong Notebook tự lấy số + màu từ đây)
  // 3 hộp thức ăn trong cabinet (hộc trái, đáy ở y 0.51)
  food: { pos: [-1.67, 0.51, 0.3], gap: 0.3, scale: 0.22 },
  // tranh sketch trên bảng ghim (ảnh của Chun: <CLOUD>/refs/pin -> web/textures/content/pin): thay hẳn nhóm giấy trên-phải.
  // Bấm đúng thứ tự: mèo -> mèo -> hộc. Vùng bấm tính theo px trên background (x0, y0, x1, y1 – y tính từ trên xuống)
  sketch: {
    replace: 'PINBOARD_c2',
    background: 'textures/content/pin/background.png', bgSize: [890, 609],
    steps: [1, 2, 3, 4].map((i) => `textures/content/pin/sketch_${i}.png`),
    at: [22, 232],                    // góc trên-trái của nét sketch trên background (px)
    catArea: [200, 405, 410, 580],    // con mèo (bước 1, 2)
    drawerArea: [170, 495, 405, 609], // cái hộc có mèo nằm trong (bước 3)
  },
  // góc nhìn khi zoom (né cái ghế che tầm nhìn): pos = máy quay, target = điểm nhìn
  views: {
    cabinet: { pos: [-1.95, 1.7, 2.7], target: [-1.67, 0.8, 0.2] },      // mở hộc trái -> nhìn vào trong thấy 3 hộp thức ăn
    drawerOffset: [0.33, 1.55, 2.45],                                     // mở hộc phải: máy quay = tâm ngăn kéo + độ lệch này
    chair: { pos: [0.3, 4.5, 5.3], target: [0.05, 1.75, 1.2] },         // bấm ghế / mèo nhảy ra nằm trên ghế (gần chính diện – tay vịn không che)
  },
  // âm thanh (tên trong sounds/sounds.json; chưa có file thì im lặng)
  sounds: { locked: 'pin_tap', unlock: 'cabinet_open', pickup: 'pin_tap', sketchCat: 'sketch_cat', sketchDrawer: 'sketch_drawer' },  // sketch_*: tiếng TẠM
};
