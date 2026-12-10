/**
 * 수학 오락실 Hi-fi — 조각 도구와 «옷과 상관없이 같은» 학생 화면의 틀.
 * 값의 출처: src/app/globals.css :root --learn-* · learn.module.css · elementary-practice.module.css
 * (Wire 를 그릴 때 지금 화면을 390 · 1280 폭으로 띄워 잰 값 — build-math-arcade-wire.mjs 와 같다).
 * 화면 조각은 전부 인라인 스타일이다(캔버스의 속성 패널이 인라인 스타일을 고친다). 다만 바탕 규칙 셋
 * (상자 크기 border-box · 제목과 문단의 여백 0 · 단추가 글꼴과 색을 물려받음)은 싣는 쪽이 깔아 준다 —
 * 시안 문서의 <style> 과 캔버스 아트보드의 머리(build-math-arcade-hifi.mjs 의 PAGE_BASICS)가 같아야 한다.
 */

/* ── 학생 앱의 실제 토큰 ────────────────────────────────────────────────── */
export const T = {
  ink: "#172b4d",
  muted: "#596c86",
  accent: "#3b82f6",
  accentDeep: "#2563eb",
  soft: "#eff6ff",
  softHover: "#dbeafe",
  line: "#bfdbfe",
  wash: "#f5f9ff",
  neutral: "#edf0f6",
  track: "#dde3ec",
  control: "#b8c4d6",
  done: "#1d7550",
  doneBg: "#e9f5ee",
  warn: "#8a5a06",
  warnBg: "#fff4df",
  shell: "#f7f5f0",
  bg: "#f4f6fa",
  nav: "#14243d",
  onNavMuted: "#bdcbe3",
  okEdge: "#20845f",
  okBg: "#e7f7ee",
  okInk: "#166346",
  noEdge: "#d26163",
  noBg: "#fff0ef",
  noInk: "#a94247",
  title: "#203653",
  keyInk: "#35547b",
  keyEdge: "#c6d4ec",
};
export const FONT =
  "Pretendard, 'Noto Sans KR', -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', system-ui, sans-serif";
export const MATH = "'Times New Roman', Times, serif";

/* ── 조각 도구 ──────────────────────────────────────────────────────────── */
const styleText = (style) => {
  if (!style) return "";
  if (typeof style === "string")
    return style.replace(/\s+/g, " ").replace(/"/g, "'").trim();
  return Object.entries(style)
    .filter(([, v]) => v !== undefined && v !== null && v !== false)
    .map(([k, v]) => `${k}: ${v}`)
    .join("; ")
    .replace(/"/g, "'");
};
/** style 은 글(«display:flex; gap:8px») 또는 객체. kids 는 글 또는 글의 배열 */
export const el = (tag, style, kids = "", attrs = {}) => {
  const a = Object.entries(attrs)
    .map(([k, v]) => ` ${k}="${String(v).replace(/"/g, "&quot;")}"`)
    .join("");
  const s = styleText(style);
  const body = Array.isArray(kids) ? kids.flat(4).join("") : kids;
  return `<${tag}${a}${s ? ` style="${s}"` : ""}>${body}</${tag}>`;
};
export const icon = (paths, size = 20) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex: none; display: block">${paths}</svg>`;
export const I = {
  back: `<path d="M19 12H5"></path><path d="m11 6-6 6 6 6"></path>`,
  next: `<path d="M5 12h14"></path><path d="m13 6 6 6-6 6"></path>`,
  check: `<path d="m5 12.5 4.5 4.5L19 7.5"></path>`,
  compass: `<circle cx="12" cy="12" r="9"></circle><path d="m15.5 8.5-2 5-5 2 2-5z"></path>`,
  book: `<path d="M12 7v13"></path><path d="M3 5.5c3-1 6-.5 9 1.5 3-2 6-2.5 9-1.5V19c-3-1-6-.5-9 1.5-3-2-6-2.5-9-1.5z"></path>`,
  shift: `<path d="M12 4 4 12h4v7h8v-7h4z"></path>`,
  erase: `<path d="M9 6h11v12H9l-6-6z"></path><path d="m12.5 9.5 5 5"></path><path d="m17.5 9.5-5 5"></path>`,
  enter: `<path d="M19 6v6a3 3 0 0 1-3 3H6"></path><path d="m10 11-4 4 4 4"></path>`,
};
/** 수식 한 토막 — 화면에서는 KaTeX 가 그린다. 시안은 세리프로 흉내만 낸다 */
export const m = (text, size) =>
  el(
    "span",
    `font-family:${MATH}; font-size:${size ?? "1.1em"}; white-space:nowrap`,
    text.replace(/x/g, `<i>x</i>`),
  );
/** «예시» 딱지 — 지어낸 이름 · 기록 수치 옆에 */
export const ex = (text = "예시") =>
  el(
    "span",
    `display:inline-block; padding:1px 7px; border-radius:5px; background:${T.warnBg}; color:${T.warn};
     font-size:10.5px; font-weight:700; white-space:nowrap; vertical-align:middle`,
    text,
  );

/* ── 그림 — 이미 제품에 있는 것만 쓴다(public/images). 새 그림은 «그림 자리» 틀 ── */
let resolveAsset = (path) => path;
/** 그림 주소를 정하는 함수를 바꾼다 — 저장소 시안은 상대 경로, 캔버스는 올린 주소 */
export const setAssetUrl = (fn) => {
  resolveAsset = fn;
};
export const asset = (path) => resolveAsset(path);
export const pic = (path, w, h, style = "", alt = "") =>
  `<img src="${asset(path)}" width="${w}" height="${h}" alt="${alt}" style="${styleText(`display:block; flex:none; ${style}`)}">`;
/** 아직 없는 그림의 자리 — 자연스러운 그림은 SVG · CSS 로 그리지 않는다(이미지 생성으로 만든다) */
export const artSlot = (label, w, h, style = "", tone = {}) =>
  el(
    "div",
    `flex:none; display:grid; place-items:center; box-sizing:border-box; width:${w}; height:${h};
     border:1.5px dashed ${tone.edge ?? T.control}; border-radius:${tone.radius ?? "10px"};
     background:${tone.bg ?? "rgb(255 255 255 / 55%)"}; color:${tone.ink ?? T.muted};
     font-size:${tone.size ?? "10.5px"}; font-weight:600; line-height:1.35; text-align:center; ${style}`,
    label,
    { "data-art-slot": "1" },
  );

/* ── 폰 틀 (390 × 844) ──────────────────────────────────────────────────── */
export const root = (kids, bg = T.bg) =>
  el(
    "div",
    `width:390px; height:844px; box-sizing:border-box; display:flex; flex-direction:column; position:relative;
     overflow:hidden; background:${bg}; color:${T.ink}; font-family:${FONT}; font-size:13px; line-height:1.5;
     word-break:keep-all`,
    kids,
  );
/** LearnTopBar — learn.module.css */
export const topBar = (who = "김하늘 · 초5 A반") =>
  el(
    "div",
    `flex:none; display:flex; justify-content:space-between; align-items:center; gap:8px; min-height:68px;
     box-sizing:border-box; padding:10px 16px; background:#fff; border-bottom:1px solid ${T.track}`,
    [
      el(
        "b",
        "font-size:17px; font-weight:800; letter-spacing:-0.4px",
        "오늘 수학",
      ),
      el(
        "div",
        `display:flex; align-items:center; gap:8px; font-size:12px; color:${T.muted}`,
        [
          el("span", "", who),
          el(
            "button",
            `min-height:44px; min-width:88px; padding:10px 14px; border:1px solid ${T.track}; border-radius:12px;
             background:${T.soft}; color:${T.ink}; font-family:inherit; font-size:13px; font-weight:700`,
            "로그아웃",
            { type: "button" },
          ),
        ],
      ),
    ],
  );
export const content = (kids, { nav = true, pad = "16px 12px" } = {}) =>
  el(
    "div",
    `flex:1; min-height:0; box-sizing:border-box; padding:${pad}; ${nav ? "padding-bottom:96px;" : ""}
     overflow:hidden; position:relative`,
    kids,
    { "data-ct": nav ? "nav" : "free" },
  );
/** StudentMobileNav — 탐험 · 도감 */
export const bottomNav = () => {
  const tab = (label, paths, on) =>
    el(
      "a",
      `display:grid; justify-items:center; align-content:center; gap:2px; min-height:54px; border-radius:10px;
       color:${on ? T.accent : T.muted}; background:${on ? T.soft : "transparent"}; font-size:11px;
       font-weight:700; text-decoration:none`,
      [icon(paths, 23), el("span", "", label)],
      { href: "#" },
    );
  return el(
    "div",
    `position:absolute; left:0; right:0; bottom:0; display:grid; grid-template-columns:repeat(2, minmax(0, 1fr));
     padding:7px 8px; border-top:1px solid ${T.track}; background:#fff; box-shadow:0 -8px 28px rgb(20 36 61 / 7%)`,
    [tab("탐험", I.compass, true), tab("도감", I.book, false)],
    { "data-nav": "1" },
  );
};
export const subHeader = (back, crumb) =>
  el(
    "div",
    "display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:8px",
    [
      el(
        "button",
        `display:inline-flex; align-items:center; gap:8px; min-height:44px; padding:0 14px;
         border:1px solid ${T.control}; border-radius:10px; background:#fff; color:${T.ink}; font-family:inherit;
         font-size:14px; font-weight:700; white-space:nowrap`,
        [icon(I.back, 18), el("span", "", back)],
        { type: "button" },
      ),
      el("span", `color:${T.muted}; font-size:12px; text-align:right`, crumb),
    ],
  );
/** 기기의 한글 자판(B안) — 우리 화면이 아니라 옷을 입지 않는다 */
export const keyboard = () => {
  const key = (ch, w = 33, dark = false, small = false) =>
    el(
      "span",
      `display:grid; place-items:center; width:${w}px; height:42px; border-radius:5px;
       background:${dark ? "#abb1ba" : "#fff"}; color:#111; font-size:${small ? "13px" : "19px"};
       box-shadow:0 1px 0 #8f9196`,
      ch,
    );
  const row = (kids) =>
    el("div", "display:flex; justify-content:center; gap:6px", kids);
  return el(
    "div",
    `flex:none; height:291px; box-sizing:border-box; padding:9px 3px 0; display:flex; flex-direction:column;
     gap:11px; position:relative; background:#d2d5db; font-family:-apple-system, 'Apple SD Gothic Neo', sans-serif`,
    [
      row([..."ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ"].map((c) => key(c))),
      row([..."ㅁㄴㅇㄹㅎㅗㅓㅏㅣ"].map((c) => key(c))),
      row([
        key(icon(I.shift, 18), 44, true),
        ...[..."ㅋㅌㅊㅍㅠㅜㅡ"].map((c) => key(c)),
        key(icon(I.erase, 18), 44, true),
      ]),
      row([
        key("123", 44, true, true),
        key("스페이스", 190, false, true),
        key("확인", 88, true, true),
      ]),
      el(
        "div",
        "position:absolute; left:0; right:0; bottom:10px; text-align:center; color:#4b5563; font-size:11px",
        "기기의 자판 — 우리 화면이 아닙니다",
      ),
    ],
  );
};

/* ── PC 틀 (1280 × 800) — 폭은 흐르고 높이는 내용만큼 ───────────────────── */
export const PC = { w: 1280, h: 800 };
export const pcRoot = (kids, bg = T.bg) =>
  el(
    "div",
    `width:100%; min-height:${PC.h}px; box-sizing:border-box; display:flex; flex-direction:column;
     background:${bg}; color:${T.ink}; font-family:${FONT}; font-size:13px; line-height:1.5; word-break:keep-all`,
    kids,
  );
/** 탭 줄 — StudentMobileNav 의 PC 모양. 문제를 푸는 동안에는 없다 */
export const pcTabs = () => {
  const tab = (label, paths, on) =>
    el(
      "a",
      `display:inline-flex; align-items:center; gap:8px; box-sizing:border-box; min-height:48px;
       padding:10px 18px; border:1px solid ${on ? T.accent : "#dce5f1"}; border-radius:12px;
       background:${on ? T.soft : "#fff"}; color:${on ? T.accent : T.muted}; font-size:15px; font-weight:700;
       text-decoration:none`,
      [icon(paths, 22), el("span", "", label)],
      { href: "#" },
    );
  return el(
    "div",
    "flex:none; display:flex; gap:8px; padding:16px 24px 0",
    [tab("탐험", I.compass, true), tab("도감", I.book, false)],
    { "data-nav": "1" },
  );
};
export const pcContent = (kids, pad = "12px 38px 24px") =>
  el(
    "div",
    `flex:1; min-height:0; box-sizing:border-box; padding:${pad}`,
    kids,
    { "data-ct": "pc" },
  );
export const pcSubHeader = (back, crumb) =>
  el(
    "div",
    "display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:8px",
    [
      el(
        "button",
        `display:inline-flex; align-items:center; gap:8px; min-height:44px; padding:10px 14px;
         border:1px solid ${T.control}; border-radius:8px; background:#fff; color:${T.ink}; font-family:inherit;
         font-size:14px; font-weight:650; white-space:nowrap`,
        [icon(I.back, 18), el("span", "", back)],
        { type: "button" },
      ),
      el("span", `color:${T.muted}; font-size:13px`, crumb),
    ],
  );
/** 자판 키 — §8.18 번호 키캡과 같은 값. tone 으로 어두운 면 위의 키를 만든다 */
export const keycap = (label, tone = {}) =>
  el(
    "span",
    `display:inline-grid; place-items:center; box-sizing:border-box; min-width:24px; height:24px; padding:0 6px;
     border-radius:5px; background:${tone.bg ?? "#fff"}; color:${tone.ink ?? T.keyInk}; font-size:12px;
     font-weight:700; white-space:nowrap;
     box-shadow:inset 0 0 0 1px ${tone.edge ?? T.keyEdge}, 0 2px 0 0 ${tone.edge ?? T.keyEdge}`,
    label,
  );
/** ⏎ 키 — 확인 · 넘김 단추의 글자 뒤(§8.18) */
export const enterKey = () =>
  el(
    "span",
    `display:inline-grid; place-items:center; box-sizing:border-box; min-width:22px; height:18px; padding:0 3px;
     border-radius:4px; border:1px solid rgb(255 255 255 / 45%); border-bottom-width:2px; color:#e6edff`,
    icon(I.enter, 12),
  );
/** 창 폭에 따라 칸이 흐르는 격자 */
export const FLOW = (min) =>
  `repeat(auto-fit, minmax(min(100%, ${min}px), 1fr))`;
