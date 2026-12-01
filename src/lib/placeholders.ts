/**
 * Ilustrasi bawaan (SVG) — dipakai bila file `public/images/art/*.jpg` belum ada.
 * Semuanya bisa diganti dari Admin → Gambar.
 */
export type SceneKey =
  | "hero" | "bride" | "groom" | "meet" | "trip" | "proposal" | "picnic" | "bicycle" | "rings" | "closing";

const T = "#b5533c";
const S = "#7d8471";
const N = "#2c3e63";
const SKIN = "#f0cdb4";
const HAIR = "#2a211c";
const INK = "#1e1b18";
const CREAM = "#fffdf8";
const GOLD = "#d6b66a";

const heart = (x: number, y: number, k: number, fill = T) =>
  `<path transform="translate(${x} ${y}) scale(${k})" d="M0 22c-30-18-42-36-30-50 10-11 24-6 30 6 6-12 20-17 30-6 12 14 0 32-30 50z" fill="${fill}"/>`;
const spark = (x: number, y: number, r: number, fill = GOLD) =>
  `<path d="M${x} ${y - r}C${x + 1} ${y - 2} ${x + 2} ${y - 1} ${x + r} ${y}C${x + 2} ${y + 1} ${x + 1} ${y + 2} ${x} ${y + r}C${x - 1} ${y + 2} ${x - 2} ${y + 1} ${x - r} ${y}C${x - 2} ${y - 1} ${x - 1} ${y - 2} ${x} ${y - r}Z" fill="${fill}"/>`;
const face = (x: number, y: number, r: number) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${SKIN}"/><path d="M${x - r * 0.4} ${y + r * 0.05}q${r * 0.2} ${r * 0.18} ${r * 0.4} 0M${x + r * 0.05} ${y + r * 0.05}q${r * 0.2} ${r * 0.18} ${r * 0.4} 0" stroke="${INK}" stroke-width="${Math.max(2, r * 0.07)}" fill="none" stroke-linecap="round"/><path d="M${x - r * 0.28} ${y + r * 0.45}q${r * 0.28} ${r * 0.22} ${r * 0.56} 0" stroke="${T}" stroke-width="${Math.max(2, r * 0.09)}" fill="none" stroke-linecap="round"/>`;
const ground = (y: number, w = 150) => `<ellipse cx="200" cy="${y}" rx="${w}" ry="14" fill="${INK}" opacity=".08"/>`;

function wrap(inner: string, c1 = "#f8f3ea", c2 = "#e7d3be") {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient><pattern id="d" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="${INK}" opacity=".09"/></pattern></defs><rect width="400" height="500" fill="url(#g)"/><rect width="400" height="500" fill="url(#d)"/>${inner}</svg>`;
}

const SCENES: Record<SceneKey, () => string> = {
  hero: () =>
    wrap(
      `<circle cx="200" cy="205" r="150" fill="${S}" opacity=".16"/>${ground(452)}
      <path d="M118 215Q70 320 62 440Q108 340 140 252Z" fill="${CREAM}" opacity=".9"/>
      <path d="M150 255Q116 340 92 452H208Q184 340 150 255Z" fill="${CREAM}" stroke="${INK}" stroke-opacity=".2"/>
      ${face(150, 214, 30)}<path d="M118 216Q116 170 152 170Q186 172 182 220Q166 194 150 194Q132 194 118 216Z" fill="${HAIR}"/>
      <rect x="226" y="256" width="70" height="122" rx="16" fill="${N}"/><rect x="230" y="370" width="27" height="82" rx="6" fill="#1a2640"/><rect x="265" y="370" width="27" height="82" rx="6" fill="#1a2640"/>
      ${face(262, 212, 30)}<path d="M231 208Q232 168 262 168Q294 170 293 208Q276 188 262 190Q244 190 231 208Z" fill="${HAIR}"/>
      <path d="M262 260l-9 18 9 14 9-14z" fill="${T}"/>
      ${heart(200, 108, 0.7)}${spark(110, 120, 9)}${spark(300, 130, 11)}${spark(70, 250, 7, T)}${spark(335, 280, 8, S)}`,
    ),
  bride: () =>
    wrap(
      `<path d="M50 500Q64 358 200 338Q336 358 350 500Z" fill="${T}"/>
      <path d="M104 246Q66 380 88 490Q152 400 128 262ZM296 246Q334 380 312 490Q248 400 272 262Z" fill="${CREAM}" opacity=".94"/>
      <circle cx="200" cy="232" r="78" fill="${SKIN}"/>
      <path d="M118 244Q110 128 200 126Q290 128 282 244Q262 182 200 180Q138 182 118 244Z" fill="${HAIR}"/>
      <circle cx="200" cy="128" r="14" fill="${CREAM}"/><circle cx="176" cy="134" r="9" fill="${S}"/><circle cx="224" cy="134" r="9" fill="${S}"/>
      <path d="M170 236q9 7 18 0M212 236q9 7 18 0" stroke="${INK}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
      <path d="M184 266q16 13 32 0" stroke="${T}" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      <circle cx="158" cy="258" r="9" fill="${T}" opacity=".25"/><circle cx="242" cy="258" r="9" fill="${T}" opacity=".25"/>`,
      "#f6efe6",
      "#ead9c6",
    ),
  groom: () =>
    wrap(
      `<path d="M40 500Q58 356 200 336Q342 356 360 500Z" fill="${N}"/>
      <path d="M200 340l-46 70 46 90 46-90z" fill="${CREAM}"/><path d="M200 372l-12 20 12 18 12-18z" fill="${T}"/>
      <circle cx="200" cy="230" r="78" fill="${SKIN}"/>
      <path d="M121 236Q112 130 200 126Q290 130 279 236Q262 176 200 174Q142 176 121 236Z" fill="${HAIR}"/>
      <path d="M170 236q9 7 18 0M212 236q9 7 18 0" stroke="${INK}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
      <path d="M182 266q18 14 36 0" stroke="${T}" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      <circle cx="156" cy="256" r="9" fill="${T}" opacity=".22"/><circle cx="244" cy="256" r="9" fill="${T}" opacity=".22"/>`,
      "#eef0e8",
      "#d9dccd",
    ),
  meet: () =>
    wrap(
      `${Array.from({ length: 26 }, (_, i) => `<path d="M${20 + ((i * 53) % 360)} ${30 + ((i * 37) % 300)}l-5 18" stroke="${N}" stroke-opacity=".28" stroke-width="2.2" stroke-linecap="round"/>`).join("")}
      <path d="M52 250Q200 20 348 250Z" fill="${S}"/><path d="M52 250Q126 212 200 250Q274 212 348 250" fill="none" stroke="${CREAM}" stroke-opacity=".55" stroke-width="3"/>
      <path d="M200 70V250M200 250Q150 200 112 160M200 250Q250 200 288 160" stroke="${CREAM}" stroke-opacity=".35" stroke-width="2.5" fill="none"/>
      <path d="M200 250V394q0 24-26 24" stroke="${INK}" stroke-width="7" fill="none" stroke-linecap="round"/>
      <rect x="122" y="320" width="62" height="110" rx="26" fill="${T}"/>${face(153, 308, 22)}<path d="M131 306Q132 280 153 280Q176 282 175 306Q164 292 153 294Q142 294 131 306Z" fill="${HAIR}"/>
      <rect x="216" y="320" width="62" height="110" rx="26" fill="${N}"/>${face(247, 308, 22)}<path d="M225 304Q226 282 247 282Q270 284 269 304Q258 292 247 294Q236 294 225 304Z" fill="${HAIR}"/>
      ${ground(450, 120)}`,
      "#e9eef2",
      "#d3dde6",
    ),
  trip: () =>
    wrap(
      `<circle cx="298" cy="140" r="48" fill="${T}" opacity=".88"/>
      <path d="M0 330L108 186L190 292L262 214L400 342V500H0Z" fill="${N}" opacity=".86"/>
      <path d="M0 372Q200 296 400 380V500H0Z" fill="${S}"/>
      <path d="M168 500L204 338H226L298 500Z" fill="#3a3835"/>
      <path d="M215 352v18M221 392v26M229 446v36" stroke="${CREAM}" stroke-width="5" stroke-linecap="round"/>
      <rect x="52" y="388" width="74" height="34" rx="12" fill="${T}"/><rect x="66" y="372" width="44" height="24" rx="9" fill="${T}"/><circle cx="72" cy="424" r="10" fill="${INK}"/><circle cx="108" cy="424" r="10" fill="${INK}"/>
      ${spark(90, 90, 8, CREAM)}${spark(180, 60, 6, CREAM)}${spark(340, 40, 7, CREAM)}`,
      "#f9e9d7",
      "#f1d1b5",
    ),
  proposal: () =>
    wrap(
      `${spark(60, 70, 8, CREAM)}${spark(330, 52, 10, CREAM)}${spark(250, 110, 6, CREAM)}${spark(120, 140, 5, CREAM)}${spark(350, 170, 7, CREAM)}
      <path d="M-10 100Q100 190 200 130T410 110" stroke="#e8cf92" stroke-width="2.5" fill="none"/>
      ${[40, 100, 170, 235, 300, 360].map((x, i) => `<circle cx="${x}" cy="${[138, 160, 138, 126, 134, 116][i]}" r="8" fill="#ffd98a"/><circle cx="${x}" cy="${[138, 160, 138, 126, 134, 116][i]}" r="18" fill="#ffd98a" opacity=".2"/>`).join("")}
      <circle cx="200" cy="330" r="82" fill="none" stroke="${GOLD}" stroke-width="18"/>
      <path d="M164 258L200 206L236 258L200 276Z" fill="${CREAM}" stroke="#bcd3ea" stroke-width="3"/><path d="M164 258H236M182 232L200 276L218 232" stroke="#bcd3ea" stroke-width="2" fill="none"/>
      ${spark(266, 214, 12, CREAM)}${spark(130, 232, 7, CREAM)}`,
      "#2c3e63",
      "#1c2842",
    ),
  picnic: () =>
    wrap(
      `<defs><pattern id="chk" width="44" height="44" patternUnits="userSpaceOnUse"><rect width="44" height="44" fill="${CREAM}"/><rect width="22" height="22" fill="${T}" opacity=".85"/><rect x="22" y="22" width="22" height="22" fill="${T}" opacity=".85"/></pattern></defs>
      <circle cx="318" cy="96" r="42" fill="#f1c36b"/>
      <rect x="62" y="180" width="14" height="140" fill="#6b4a33"/><circle cx="70" cy="150" r="64" fill="${S}"/><circle cx="36" cy="190" r="40" fill="${S}" opacity=".85"/><circle cx="106" cy="186" r="42" fill="${S}" opacity=".9"/>
      <path d="M40 400L360 400L398 478H2Z" fill="url(#chk)" stroke="${INK}" stroke-opacity=".15"/>
      <rect x="140" y="346" width="96" height="62" rx="8" fill="#b98a5b"/><path d="M148 346Q188 290 228 346" fill="none" stroke="#8a6340" stroke-width="7"/>
      <circle cx="270" cy="392" r="14" fill="${T}"/><circle cx="296" cy="398" r="12" fill="#e8a23c"/><circle cx="256" cy="414" r="12" fill="${S}"/>`,
      "#f4f0dc",
      "#e8dfba",
    ),
  bicycle: () =>
    wrap(
      `${ground(446, 150)}<circle cx="118" cy="372" r="64" fill="none" stroke="${N}" stroke-width="8"/><circle cx="282" cy="372" r="64" fill="none" stroke="${N}" stroke-width="8"/>
      <path d="M118 372L180 282L250 372M180 282H238L282 372M168 266H206" stroke="${T}" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M236 282L226 252H258" stroke="${INK}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="118" cy="372" r="6" fill="${INK}"/><circle cx="282" cy="372" r="6" fill="${INK}"/>
      <path d="M262 252Q290 120 250 96M262 252Q330 150 322 108M262 252Q216 170 170 140" stroke="${INK}" stroke-opacity=".5" stroke-width="2" fill="none"/>
      <ellipse cx="250" cy="82" rx="30" ry="36" fill="${T}"/><ellipse cx="322" cy="94" rx="28" ry="34" fill="${S}"/><ellipse cx="166" cy="122" rx="28" ry="34" fill="#e8a23c"/>`,
      "#f6efe0",
      "#ead9b8",
    ),
  rings: () =>
    wrap(
      `<circle cx="200" cy="260" r="170" fill="${T}" opacity=".1"/>
      <circle cx="160" cy="290" r="76" fill="none" stroke="${GOLD}" stroke-width="16"/><circle cx="242" cy="290" r="76" fill="none" stroke="#e8cf92" stroke-width="16"/>
      <path d="M126 232L160 186L194 232L160 250Z" fill="${CREAM}" stroke="#bcd3ea" stroke-width="3"/>
      ${spark(274, 190, 14, GOLD)}${spark(90, 180, 9, T)}${spark(320, 360, 9, S)}${heart(200, 424, 0.5)}`,
      "#f8f1e7",
      "#eadbc8",
    ),
  closing: () =>
    wrap(
      `<circle cx="200" cy="150" r="86" fill="#f1c36b" opacity=".75"/>
      <path d="M0 360Q120 310 220 350T400 330V500H0Z" fill="${S}" opacity=".85"/><path d="M0 420Q150 380 260 420T400 410V500H0Z" fill="#6c7461"/>
      <path d="M150 500Q190 420 238 372" stroke="${CREAM}" stroke-opacity=".6" stroke-width="22" fill="none" stroke-linecap="round"/>
      <path d="M154 250Q124 330 108 428H206Q186 330 154 250Z" fill="${CREAM}"/>${face(154, 214, 28)}<path d="M124 216Q122 176 156 174Q186 176 182 222Q168 196 154 196Q138 196 124 216Z" fill="${HAIR}"/>
      <rect x="230" y="254" width="62" height="112" rx="16" fill="${N}"/><rect x="233" y="360" width="24" height="68" rx="6" fill="#1a2640"/><rect x="266" y="360" width="24" height="68" rx="6" fill="#1a2640"/>${face(262, 214, 28)}<path d="M233 210Q234 174 262 172Q292 174 291 210Q276 192 262 194Q246 194 233 210Z" fill="${HAIR}"/>
      <path d="M190 300Q212 312 232 296" stroke="${SKIN}" stroke-width="10" fill="none" stroke-linecap="round"/>
      ${heart(110, 150, 0.45)}${heart(300, 110, 0.55)}${spark(60, 90, 8, CREAM)}${spark(350, 200, 9, CREAM)}`,
      "#fbeedd",
      "#f2d6b8",
    ),
};

const cache = new Map<SceneKey, string>();

export function placeholderArt(key: SceneKey): string {
  const hit = cache.get(key);
  if (hit) return hit;
  const uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(SCENES[key]())}`;
  cache.set(key, uri);
  return uri;
}
