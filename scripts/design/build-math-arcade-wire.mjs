/**
 * 수학 오락실 Wire — 게임 다섯 안 (2026-12-11)
 * 한 원천에서 둘을 만든다: ① 저장소 시안 HTML ② 캔버스 아트보드(.dc.html) + canvas.json
 *   node scripts/design/build-math-arcade-wire.mjs [--canvas=<폴더>] [--font=<캔버스에 올린 글꼴 주소>]
 *        [--merge=<살아 있는 캔버스의 canvas.json>]
 * 화면은 폰(390 × 844) 16장과 PC(1280 × 800) 16장이다. 한 판 끝의 내용은 둘이 같은 조각을 쓴다.
 * ① 은 docs/design/mockups/math-arcade-wire-20261211.html 에 쓴다. 캡처와 넘침 검사는
 *    capture-math-arcade-wire.mjs.
 * ② 는 <폴더>/project 에 쓴다(기본 .qa-artifacts/math-arcade-wire/canvas — 저장소에 안 든다).
 *    --font 가 없으면 아트보드는 구글 Noto Sans KR 로 선다. 캔버스에는 앱 글꼴
 *    (public/fonts/PretendardVariable.woff2)을 올리고 받은 주소를 넘긴다.
 *    --merge 를 주면 그 색인에 이미 있는 아트보드 · 쪽지의 자리는 그대로 두고 없는 것만 더한다
 *    (캔버스에서 손으로 옮긴 자리를 덮지 않으려고 — 올리기 직전에 다시 읽은 것을 넘긴다).
 * 화면 조각은 전부 인라인 스타일이다(캔버스의 속성 패널이 인라인 스타일을 고친다).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, "../..");
const arg = (name) =>
  process.argv.find((a) => a.startsWith(`${name}=`))?.slice(name.length + 1);
const DOC_OUT = join(
  REPO,
  "docs/design/mockups/math-arcade-wire-20261211.html",
);
const CANVAS_OUT = resolve(
  arg("--canvas") ?? join(REPO, ".qa-artifacts/math-arcade-wire/canvas"),
  "project",
);
const FONT_URL = arg("--font") ?? "";
const MERGE = arg("--merge") ?? "";

/* ── 학생 앱의 실제 토큰: src/app/globals.css :root --learn-* ───────────── */
const T = {
  ink: "#172b4d",
  muted: "#596c86",
  accent: "#3b82f6",
  accentDeep: "#2563eb",
  soft: "#eff6ff",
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
  okEdge: "#20845f",
  okBg: "#e7f7ee",
  okInk: "#166346",
  noEdge: "#d26163",
  noBg: "#fff0ef",
  noInk: "#a94247",
};
const FONT =
  "Pretendard, 'Noto Sans KR', -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', system-ui, sans-serif";
const MATH = "'Times New Roman', Times, serif";

/* ── 조각 도구 ──────────────────────────────────────────────────────────── */
const st = (o) =>
  Object.entries(o)
    .filter(([, v]) => v !== undefined && v !== null && v !== false)
    .map(([k, v]) => `${k}: ${v}`)
    .join("; ");
const el = (tag, style, kids = "", attrs = {}) => {
  const a = Object.entries(attrs)
    .map(([k, v]) => ` ${k}="${String(v).replace(/"/g, "&quot;")}"`)
    .join("");
  const s = style && Object.keys(style).length ? ` style="${st(style)}"` : "";
  return `<${tag}${a}${s}>${Array.isArray(kids) ? kids.join("") : kids}</${tag}>`;
};
const icon = (paths, size = 20) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex: none; display: block">${paths}</svg>`;
const I = {
  back: `<path d="M19 12H5"></path><path d="m11 6-6 6 6 6"></path>`,
  next: `<path d="M5 12h14"></path><path d="m13 6 6 6-6 6"></path>`,
  check: `<path d="m5 12.5 4.5 4.5L19 7.5"></path>`,
  compass: `<circle cx="12" cy="12" r="9"></circle><path d="m15.5 8.5-2 5-5 2 2-5z"></path>`,
  book: `<path d="M12 7v13"></path><path d="M3 5.5c3-1 6-.5 9 1.5 3-2 6-2.5 9-1.5V19c-3-1-6-.5-9 1.5-3-2-6-2.5-9-1.5z"></path>`,
  shift: `<path d="M12 4 4 12h4v7h8v-7h4z"></path>`,
  erase: `<path d="M9 6h11v12H9l-6-6z"></path><path d="m12.5 9.5 5 5"></path><path d="m17.5 9.5-5 5"></path>`,
};
/** 수식 한 토막 — 화면에서는 KaTeX 가 그린다. 시안은 세리프로 흉내만 낸다 */
const m = (text, size) =>
  el(
    "span",
    {
      "font-family": MATH,
      "font-size": size ?? "1.1em",
      "white-space": "nowrap",
    },
    text.replace(/x/g, `<i>x</i>`),
  );
const ex = (text = "예시") =>
  el(
    "span",
    {
      display: "inline-block",
      padding: "1px 7px",
      "border-radius": "5px",
      background: T.warnBg,
      color: T.warn,
      "font-size": "10.5px",
      "font-weight": "700",
      "white-space": "nowrap",
    },
    text,
  );

/* ── 학생 화면의 틀 ─────────────────────────────────────────────────────── */
const root = (kids, bg = T.bg) =>
  el(
    "div",
    {
      width: "390px",
      height: "844px",
      "box-sizing": "border-box",
      display: "flex",
      "flex-direction": "column",
      position: "relative",
      overflow: "hidden",
      background: bg,
      color: T.ink,
      "font-family": FONT,
      "font-size": "13px",
      "line-height": "1.5",
      "word-break": "keep-all",
    },
    kids,
  );
/** LearnTopBar — learn.module.css 의 모바일 값 */
const topBar = (who = "김하늘 · 초5 A반") =>
  el(
    "div",
    {
      flex: "none",
      display: "flex",
      "justify-content": "space-between",
      "align-items": "center",
      gap: "8px",
      "min-height": "68px",
      "box-sizing": "border-box",
      padding: "10px 16px",
      background: "#fff",
      "border-bottom": `1px solid ${T.track}`,
    },
    [
      el(
        "b",
        {
          "font-size": "17px",
          "font-weight": "800",
          "letter-spacing": "-0.4px",
        },
        "오늘 수학",
      ),
      el(
        "div",
        {
          display: "flex",
          "align-items": "center",
          gap: "8px",
          "font-size": "12px",
          color: T.muted,
        },
        [
          el("span", {}, who),
          el(
            "button",
            {
              "min-height": "44px",
              "min-width": "88px",
              padding: "10px 14px",
              border: `1px solid ${T.track}`,
              "border-radius": "12px",
              background: T.soft,
              color: T.ink,
              "font-family": "inherit",
              "font-size": "13px",
              "font-weight": "700",
            },
            "로그아웃",
            { type: "button" },
          ),
        ],
      ),
    ],
  );
const content = (kids, { nav = true, pad = "16px 12px" } = {}) =>
  el(
    "div",
    {
      flex: "1",
      "min-height": "0",
      "box-sizing": "border-box",
      padding: pad,
      "padding-bottom": nav ? "96px" : undefined,
      overflow: "hidden",
      position: "relative",
    },
    kids,
    { "data-ct": nav ? "nav" : "free" },
  );
/** StudentMobileNav — 탐험 · 도감 */
const bottomNav = () => {
  const tab = (label, paths, on) =>
    el(
      "a",
      {
        display: "grid",
        "justify-items": "center",
        "align-content": "center",
        gap: "2px",
        "min-height": "54px",
        "border-radius": "10px",
        color: on ? T.accent : T.muted,
        background: on ? T.soft : "transparent",
        "font-size": "11px",
        "font-weight": "700",
        "text-decoration": "none",
      },
      [icon(paths, 23), el("span", {}, label)],
      { href: "#" },
    );
  return el(
    "div",
    {
      position: "absolute",
      left: "0",
      right: "0",
      bottom: "0",
      display: "grid",
      "grid-template-columns": "repeat(2, minmax(0, 1fr))",
      padding: "7px 8px",
      "border-top": `1px solid ${T.track}`,
      background: "#fff",
      "box-shadow": "0 -8px 28px rgb(20 36 61 / 7%)",
    },
    [tab("탐험", I.compass, true), tab("도감", I.book, false)],
    { "data-nav": "1" },
  );
};
const subHeader = (back, crumb) =>
  el(
    "div",
    {
      display: "flex",
      "align-items": "center",
      "justify-content": "space-between",
      gap: "12px",
      "margin-bottom": "8px",
    },
    [
      el(
        "button",
        {
          display: "inline-flex",
          "align-items": "center",
          gap: "8px",
          "min-height": "44px",
          padding: "0 14px",
          border: `1px solid ${T.control}`,
          "border-radius": "10px",
          background: "#fff",
          color: T.ink,
          "font-family": "inherit",
          "font-size": "14px",
          "font-weight": "700",
          "white-space": "nowrap",
        },
        [icon(I.back, 18), el("span", {}, back)],
        { type: "button" },
      ),
      el(
        "span",
        { color: T.muted, "font-size": "12px", "text-align": "right" },
        crumb,
      ),
    ],
  );
const pill = (text) =>
  el(
    "span",
    {
      display: "inline-block",
      padding: "2px 9px",
      "border-radius": "999px",
      background: T.doneBg,
      color: T.done,
      "font-size": "12px",
      "font-weight": "800",
      "white-space": "nowrap",
    },
    text,
  );
const hud = (name, pillText, right) =>
  el(
    "div",
    {
      display: "flex",
      "align-items": "center",
      "justify-content": "space-between",
      gap: "10px",
      "min-height": "24px",
      "margin-bottom": "6px",
    },
    [
      el(
        "div",
        {
          display: "flex",
          "align-items": "center",
          gap: "8px",
          "min-width": "0",
        },
        [
          el(
            "span",
            {
              color: T.muted,
              "font-size": "13px",
              "font-weight": "600",
              "white-space": "nowrap",
            },
            name,
          ),
          pillText ? pill(pillText) : "",
        ],
      ),
      el(
        "span",
        { color: T.muted, "font-size": "13px", "white-space": "nowrap" },
        right,
      ),
    ],
  );
const strong = (text) => el("b", { color: T.accent }, text);
const progress = (pct, mb = 14) =>
  el(
    "div",
    {
      position: "relative",
      height: "5px",
      "border-radius": "10px",
      background: T.track,
      "margin-bottom": `${mb}px`,
    },
    el("div", {
      position: "absolute",
      left: "0",
      top: "0",
      bottom: "0",
      width: `${pct}%`,
      "border-radius": "10px",
      background: T.accent,
    }),
  );
/** 문제 카드 — 위 옅은 띠 · 아래 두꺼운 테두리(지금 한 걸음 문제 화면의 모양) */
const card = (kids, pad = "16px 18px 18px") =>
  el(
    "div",
    {
      background: "#fff",
      border: `1px solid ${T.control}`,
      "border-bottom": `5px solid ${T.control}`,
      "border-radius": "14px",
      overflow: "hidden",
    },
    [
      el("div", { height: "14px", background: T.soft }),
      el("div", { padding: pad }, kids),
    ],
  );
const chip = (text) =>
  el(
    "span",
    {
      padding: "5px 10px",
      "border-radius": "6px",
      background: T.soft,
      color: T.accent,
      "font-size": "12px",
      "font-weight": "700",
      "white-space": "nowrap",
    },
    text,
  );
const chipRow = (chipText, unit, extra = "") =>
  el(
    "div",
    {
      display: "flex",
      "align-items": "center",
      "flex-wrap": "wrap",
      gap: "8px",
      "margin-bottom": "12px",
    },
    [chip(chipText), el("span", { "font-size": "15px" }, unit), extra],
  );
const hintRow = (left, leftColor = T.accent, right = "아직 모르겠어요") =>
  el(
    "div",
    {
      display: "flex",
      "align-items": "center",
      "justify-content": "space-between",
      gap: "10px",
      "margin-bottom": "6px",
    },
    [
      el(
        "span",
        {
          color: leftColor,
          "font-size": "12px",
          "font-weight": "700",
          "min-height": right ? undefined : "30px",
          display: right ? undefined : "flex",
          "align-items": "center",
        },
        left,
      ),
      right === ""
        ? ""
        : el(
            "button",
            {
              "min-height": "44px",
              padding: "0 2px",
              border: "0",
              background: "transparent",
              color: T.ink,
              "font-family": "inherit",
              "font-size": "12px",
              "font-weight": "700",
              "white-space": "nowrap",
            },
            right,
            { type: "button" },
          ),
    ],
  );
const CHOICE = {
  base: { border: `2px solid ${T.track}`, background: "#fff", color: T.ink },
  ok: { border: `2px solid ${T.okEdge}`, background: T.okBg, color: T.okInk },
  no: { border: `2px solid ${T.noEdge}`, background: T.noBg, color: T.noInk },
};
/** 보기 번호 — elementary-practice.module.css .choiceNumber
 *  key: PC 폭의 모양(자판 키 — 지금 화면을 1280 폭으로 띄워 잰 값) */
const numChip = (n, state, key) =>
  el(
    "span",
    {
      display: "grid",
      "place-items": "center",
      flex: "0 0 24px",
      width: "24px",
      height: "24px",
      "border-radius": key ? "5px" : "50%",
      background: key || state !== "base" ? "#fff" : T.neutral,
      color:
        state === "base"
          ? key
            ? "#35547b"
            : T.muted
          : state === "ok"
            ? T.okInk
            : T.noInk,
      "font-size": "12px",
      "box-shadow": key
        ? "inset 0 0 0 1px #c6d4ec, 0 2px 0 0 #c6d4ec"
        : undefined,
    },
    String(n),
  );
/** 보기 위의 꼬리표 — «내 답» · «정답» */
const tagChip = (tag, state) =>
  el(
    "span",
    {
      position: "absolute",
      top: "-10px",
      right: "8px",
      padding: "0 8px",
      "border-radius": "999px",
      background: state === "ok" ? T.okInk : T.noInk,
      color: "#fff",
      "font-size": "11px",
      "font-weight": "800",
      "line-height": "19px",
    },
    tag,
  );
/** 번호 고르기 단추 — elementary-practice.module.css .answerChoice */
const choice = (n, label, state = "base", tag = "", minH = 72, key = false) =>
  el(
    "button",
    {
      display: "flex",
      "align-items": "center",
      "justify-content": "center",
      gap: "8px",
      position: "relative",
      "min-width": "0",
      "min-height": `${minH}px`,
      padding: "10px",
      "border-radius": "10px",
      "font-family": "inherit",
      "font-size": "18px",
      "font-weight": "700",
      ...CHOICE[state],
    },
    [
      numChip(n, state, key),
      el("span", { "min-width": "0" }, label),
      tag ? tagChip(tag, state) : "",
    ],
    { type: "button" },
  );
const choices = (kids, cols = 2) =>
  el(
    "div",
    {
      display: "grid",
      "grid-template-columns":
        typeof cols === "number" ? `repeat(${cols}, minmax(0, 1fr))` : cols,
      gap: "10px",
    },
    kids,
  );
const primary = (label, withArrow = false) =>
  el(
    "button",
    {
      display: "flex",
      "align-items": "center",
      "justify-content": "center",
      gap: "10px",
      width: "100%",
      "min-height": "56px",
      padding: "12px 18px",
      border: "0",
      "border-radius": "10px",
      background: T.accent,
      color: "#fff",
      "font-family": "inherit",
      "font-size": "15px",
      "font-weight": "700",
    },
    [el("span", {}, label), withArrow ? icon(I.next, 18) : ""],
    { type: "button" },
  );
const secondary = (label) =>
  el(
    "button",
    {
      display: "flex",
      "align-items": "center",
      "justify-content": "center",
      width: "100%",
      "min-height": "56px",
      padding: "12px 18px",
      border: "0",
      "border-radius": "10px",
      background: T.soft,
      color: T.accentDeep,
      "font-family": "inherit",
      "font-size": "15px",
      "font-weight": "700",
    },
    label,
    { type: "button" },
  );
const twoButtons = (a, b) =>
  el(
    "div",
    {
      display: "grid",
      "grid-template-columns": "repeat(2, minmax(0, 1fr))",
      gap: "10px",
    },
    [primary(a), secondary(b)],
  );
/** 틀린 직후의 까닭 칸 */
const whyBox = (label, body, mt = 12) =>
  el(
    "div",
    {
      "margin-top": `${mt}px`,
      padding: "12px 14px",
      "border-radius": "10px",
      background: T.wash,
      border: `1px solid ${T.line}`,
    },
    [
      el(
        "div",
        {
          color: T.muted,
          "font-size": "12px",
          "font-weight": "700",
          "margin-bottom": "3px",
        },
        label,
      ),
      el("div", { "font-size": "15px", "line-height": "1.55" }, body),
    ],
  );
const statChip = (html) =>
  el(
    "span",
    {
      padding: "4px 9px",
      "border-radius": "6px",
      background: T.neutral,
      "font-size": "12px",
      "font-weight": "700",
      "white-space": "nowrap",
    },
    html,
  );
/** 한 판 끝의 기록 카드 */
const scoreCard = (eyebrow, big, unit, chips, side = "") =>
  el(
    "div",
    {
      background: "#fff",
      border: `1px solid ${T.track}`,
      "border-radius": "14px",
      padding: "16px 18px",
      "margin-bottom": "12px",
    },
    [
      el(
        "div",
        { color: T.muted, "font-size": "12px", "font-weight": "700" },
        eyebrow,
      ),
      el(
        "div",
        {
          display: "flex",
          "align-items": "center",
          "justify-content": "space-between",
          gap: "12px",
        },
        [
          el(
            "div",
            {
              display: "flex",
              "align-items": "baseline",
              gap: "8px",
              "margin-top": "2px",
            },
            [
              el(
                "b",
                {
                  "font-size": "40px",
                  "line-height": "1.15",
                  "letter-spacing": "-1px",
                  "font-variant-numeric": "tabular-nums",
                },
                big,
              ),
              el(
                "span",
                { color: T.muted, "font-size": "13px", "font-weight": "600" },
                unit,
              ),
            ],
          ),
          side,
        ],
      ),
      el(
        "div",
        {
          display: "flex",
          "flex-wrap": "wrap",
          gap: "6px",
          "margin-top": "10px",
        },
        chips.map(statChip),
      ),
    ],
  );
/** 한 판 끝의 «틀린 것만» 목록 */
const reviewList = (title, items) =>
  el(
    "div",
    {
      background: "#fff",
      border: `1px solid ${T.track}`,
      "border-radius": "14px",
      padding: "14px 18px 4px",
      "margin-bottom": "12px",
    },
    [
      el(
        "div",
        { "font-size": "14px", "font-weight": "800", "margin-bottom": "2px" },
        title,
      ),
      ...items.map((item, i) =>
        el(
          "div",
          {
            padding: "11px 0 12px",
            "border-top": i === 0 ? "0" : `1px solid ${T.track}`,
          },
          item,
        ),
      ),
    ],
  );
const said = (mine, right) =>
  el(
    "div",
    { "font-size": "12.5px", "font-weight": "700", margin: "4px 0 3px" },
    [
      el("span", { color: T.noInk }, `내 답 ${mine}`),
      right
        ? el("span", { color: T.muted }, " → ") +
          el("span", { color: T.okInk }, `정답 ${right}`)
        : "",
    ],
  );
const note = (text) =>
  el("p", { margin: "10px 2px 0", color: T.muted, "font-size": "12px" }, text);

/** 한 판 끝을 담는 폰의 틀 */
const PHONE_END = { scoreCard, reviewList, twoButtons, note };

/* ══ 맨 앞 · 오락실 목록 ════════════════════════════════════════════════ */
const lobbyRow = (letter, title, what, best) =>
  el(
    "div",
    {
      display: "flex",
      "align-items": "center",
      gap: "12px",
      padding: "10px 12px",
      background: "#fff",
      border: `1px solid ${T.track}`,
      "border-radius": "14px",
    },
    [
      el(
        "div",
        {
          flex: "none",
          display: "grid",
          "place-items": "center",
          width: "56px",
          height: "56px",
          "border-radius": "10px",
          border: `1px dashed ${T.control}`,
          background: T.wash,
          color: T.muted,
          "font-size": "10.5px",
          "line-height": "1.3",
          "text-align": "center",
        },
        `그림 자리<br>${letter}`,
      ),
      el("div", { flex: "1", "min-width": "0" }, [
        el("div", { "font-size": "15px", "font-weight": "700" }, title),
        el("div", { color: T.muted, "font-size": "12px" }, what),
        el("div", { color: T.muted, "font-size": "12px" }, best),
      ]),
      el(
        "button",
        {
          flex: "none",
          "min-height": "44px",
          "min-width": "64px",
          padding: "0 14px",
          border: "0",
          "border-radius": "10px",
          background: T.soft,
          color: T.accentDeep,
          "font-family": "inherit",
          "font-size": "14px",
          "font-weight": "700",
        },
        "시작",
        { type: "button" },
      ),
    ],
  );
const lobby = () =>
  root(
    [
      topBar(),
      content([
        subHeader("학습 홈", "초5 · 1학기 · 약수와 배수"),
        el(
          "div",
          {
            color: T.accent,
            "font-size": "12px",
            "font-weight": "700",
            "margin-top": "4px",
          },
          "배운 개념으로 한 판",
        ),
        el(
          "h1",
          {
            margin: "0",
            "font-size": "24px",
            "line-height": "1.3",
            "letter-spacing": "-0.5px",
          },
          "오락실",
        ),
        el(
          "p",
          { margin: "2px 0 10px", color: T.muted, "font-size": "13px" },
          "한 판은 3분 안팎이에요. 틀린 것은 끝나고 까닭과 함께 다시 봐요.",
        ),
        el(
          "div",
          {
            display: "flex",
            "align-items": "center",
            gap: "8px",
            padding: "9px 12px",
            "margin-bottom": "10px",
            "border-radius": "10px",
            background: T.doneBg,
            color: T.done,
            "font-size": "13px",
            "font-weight": "700",
          },
          [
            icon(I.check, 18),
            el("span", {}, "오늘 학습 10 / 10 문제 · 오락실이 열렸어요"),
          ],
        ),
        el("div", { display: "grid", gap: "8px" }, [
          lobbyRow("A", "참·거짓 가리기", "개념 문장 10개", "내 최고 9 / 10"),
          lobbyRow("B", "초성 빈칸", "개념 낱말 10개", "내 최고 8 / 10"),
          lobbyRow("C", "복습판 뒤집기", "오늘 복습 12칸", "어제 11칸"),
          lobbyRow("D", "연산 산성비", "계산 60초", "내 최고 21방울"),
          lobbyRow("E", "다음 줄 고르기", "풀이 3문제", "내 최고 9 / 9줄"),
        ]),
      ]),
      bottomNav(),
    ],
    T.shell,
  );

/* ══ A · 참·거짓 가리기 ═════════════════════════════════════════════════ */
const timeBand = (pct) =>
  el(
    "div",
    {
      display: "flex",
      "align-items": "center",
      gap: "8px",
      "margin-bottom": "12px",
    },
    [
      el(
        "span",
        {
          color: T.muted,
          "font-size": "12px",
          "font-weight": "700",
          "white-space": "nowrap",
        },
        "연속 시간",
      ),
      el(
        "div",
        {
          flex: "1",
          height: "8px",
          "border-radius": "4px",
          background: T.track,
          overflow: "hidden",
        },
        el("div", {
          width: `${pct}%`,
          height: "100%",
          background: T.done,
          "border-radius": "4px",
        }),
      ),
      el(
        "span",
        { color: T.muted, "font-size": "11.5px", "white-space": "nowrap" },
        "줄어도 문제는 남아요",
      ),
    ],
  );
const statement = (text, minH = 112, size = "22px") =>
  el(
    "p",
    {
      margin: "0 0 14px",
      "min-height": `${minH}px`,
      "font-size": size,
      "font-weight": "700",
      "line-height": "1.45",
      "letter-spacing": "-0.5px",
    },
    text,
  );
const ox = (mark, word) =>
  el("span", { display: "inline-flex", "align-items": "center", gap: "8px" }, [
    el("span", { "font-size": "26px", "line-height": "1" }, mark),
    el("span", {}, word),
  ]);
const A1 = () =>
  root([
    topBar(),
    content([
      subHeader("그만하기", "초5 · 약수와 배수"),
      hud("참·거짓 가리기", "3문제 연속 정답", `${strong("4")} / 10 문장`),
      progress(30, 10),
      timeBand(62),
      card([
        chipRow("개념", "공배수와 최소공배수"),
        statement("4와 6의 공배수는 12 하나뿐이다."),
        hintRow("답을 누르면 바로 확인해요"),
        choices([
          choice(1, ox("○", "맞다"), "base", "", 88),
          choice(2, ox("×", "틀리다"), "base", "", 88),
        ]),
      ]),
    ]),
    bottomNav(),
  ]);
const A2 = () =>
  root([
    topBar(),
    content([
      subHeader("그만하기", "초5 · 약수와 배수"),
      hud("참·거짓 가리기", "", `${strong("4")} / 10 문장`),
      progress(30, 14),
      card([
        chipRow("개념", "공배수와 최소공배수"),
        statement("4와 6의 공배수는 12 하나뿐이다.", 70),
        choices([
          choice(1, ox("○", "맞다"), "no", "내 답", 88),
          choice(2, ox("×", "틀리다"), "ok", "정답", 88),
        ]),
        whyBox("까닭", "12의 배수인 24, 36 등도 공배수이다."),
        el("div", { "margin-top": "12px" }, primary("다음 문장", true)),
      ]),
    ]),
    bottomNav(),
  ]);
/** A안 한 판 끝 — 기록 · 틀린 것 목록 · 단추 · 덧말. k 는 담는 틀(폰 PHONE_END · PC PC_END) */
const A_END = (k) => [
  k.scoreCard("참·거짓 가리기 · 한 판 끝", "8 / 10", "문장", [
    "최고 연속 5문제",
    "2분 08초",
    `내 최고 9 / 10 ${ex()}`,
  ]),
  k.reviewList("틀린 2문장 — 까닭과 함께", [
    [
      el(
        "div",
        { "font-size": "14.5px", "font-weight": "700" },
        "4와 6의 공배수는 12 하나뿐이다.",
      ),
      said("맞다", "틀리다"),
      el(
        "div",
        { color: T.muted, "font-size": "13px" },
        "12의 배수인 24, 36 등도 공배수이다.",
      ),
    ],
    [
      el(
        "div",
        { "font-size": "14.5px", "font-weight": "700" },
        "12와 18의 공약수는 모두 6의 약수이다.",
      ),
      said("틀리다", "맞다"),
      el(
        "div",
        { color: T.muted, "font-size": "13px" },
        "공약수 1, 2, 3, 6은 모두 최대공약수 6을 나누어떨어지게 한다.",
      ),
    ],
  ]),
  k.twoButtons("틀린 것만 다시", "한 판 더"),
  k.note("틀린 문장은 «오늘의 기억»에서 다시 써 봐요."),
];
const A3 = () =>
  root([
    topBar(),
    content([subHeader("오락실", "초5 · 약수와 배수"), ...A_END(PHONE_END)]),
    bottomNav(),
  ]);

/* ══ B · 초성 빈칸 ══════════════════════════════════════════════════════ */
/** 빈칸의 글자 칸 — state: typed(쓴 글자) · hint(초성만) · ok(맞는 낱말) */
const cell = (ch, state) =>
  el(
    "span",
    {
      display: "inline-block",
      "box-sizing": "border-box",
      width: "1.5em",
      height: "1.55em",
      margin: "0 1.5px",
      "border-radius": "6px",
      "text-align": "center",
      "line-height": "1.45em",
      "vertical-align": "-0.32em",
      "font-weight": "700",
      ...(state === "typed"
        ? {
            border: `2px solid ${T.accent}`,
            background: T.soft,
            color: T.accentDeep,
          }
        : state === "ok"
          ? {
              border: `2px solid ${T.okEdge}`,
              background: T.okBg,
              color: T.okInk,
            }
          : {
              border: `2px dashed ${T.control}`,
              background: "#fff",
              color: T.muted,
            }),
    },
    ch,
  );
const caret = () =>
  el("span", {
    display: "inline-block",
    width: "2px",
    height: "1.2em",
    "margin-left": "1px",
    background: T.accent,
    "vertical-align": "-0.22em",
  });
const sentence = (html, minH = 0, size = "19px") =>
  el(
    "p",
    {
      margin: "0 0 12px",
      "min-height": minH ? `${minH}px` : undefined,
      "font-size": size,
      "line-height": "2",
    },
    html,
  );
const keyboard = () => {
  const key = (ch, w = 33, dark = false, small = false) =>
    el(
      "span",
      {
        display: "grid",
        "place-items": "center",
        width: `${w}px`,
        height: "42px",
        "border-radius": "5px",
        background: dark ? "#abb1ba" : "#fff",
        color: "#111",
        "font-size": small ? "13px" : "19px",
        "box-shadow": "0 1px 0 #8f9196",
      },
      ch,
    );
  const row = (kids) =>
    el(
      "div",
      { display: "flex", "justify-content": "center", gap: "6px" },
      kids,
    );
  return el(
    "div",
    {
      flex: "none",
      height: "291px",
      "box-sizing": "border-box",
      padding: "9px 3px 0",
      display: "flex",
      "flex-direction": "column",
      gap: "11px",
      position: "relative",
      background: "#d2d5db",
      "font-family": "-apple-system, 'Apple SD Gothic Neo', sans-serif",
    },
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
        {
          position: "absolute",
          left: "0",
          right: "0",
          bottom: "10px",
          "text-align": "center",
          color: "#4b5563",
          "font-size": "11px",
        },
        "기기의 자판 — 우리 화면이 아닙니다",
      ),
    ],
  );
};
/** 틀린 낱말 — 내가 쓴 답과 그 초성 */
const mineBox = (word, hint) =>
  el(
    "div",
    {
      display: "flex",
      "align-items": "center",
      gap: "10px",
      padding: "10px 12px",
      "border-radius": "10px",
      background: T.noBg,
      border: `1px solid ${T.noEdge}`,
    },
    [
      el(
        "span",
        { color: T.noInk, "font-size": "12px", "font-weight": "700" },
        "내가 쓴 답",
      ),
      el(
        "span",
        {
          color: T.noInk,
          "font-size": "17px",
          "font-weight": "700",
          "text-decoration": "line-through",
        },
        word,
      ),
      el("span", { color: T.muted, "font-size": "12px" }, hint),
    ],
  );
const B1 = () =>
  root([
    topBar(),
    content(
      [
        subHeader("그만하기", "초5 · 약수와 배수"),
        hud("초성 빈칸", "3문제 연속 정답", `${strong("4")} / 10 낱말`),
        progress(30, 10),
        timeBand(48),
        card(
          [
            chipRow("개념", "약수와 배수"),
            sentence(
              `약수와 배수를 말할 때는 0을 빼고 ${el(
                "span",
                { "white-space": "nowrap" },
                [
                  cell("자", "typed"),
                  cell("연", "typed"),
                  caret(),
                  cell("ㅅ", "hint"),
                ],
              )}끼리만 생각한다.`,
            ),
            hintRow("초성에 맞는 낱말을 써요"),
          ],
          "14px 18px 8px",
        ),
      ],
      { nav: false, pad: "12px 12px 0" },
    ),
    keyboard(),
  ]);
const B2 = () =>
  root([
    topBar(),
    content([
      subHeader("그만하기", "초5 · 약수와 배수"),
      hud("초성 빈칸", "", `${strong("5")} / 10 낱말`),
      progress(40, 14),
      card([
        chipRow("개념", "공배수와 최소공배수의 관계"),
        sentence(
          `최소공배수의 ${el("span", { "white-space": "nowrap" }, [cell("배", "ok"), cell("수", "ok")])}를 차례로 적으면 원래 수들의 공배수가 모두 나온다.`,
        ),
        mineBox("분수", "초성 ㅂㅅ"),
        whyBox("맞는 낱말", "배수 — 위 문장을 한 번 읽고 넘어가요."),
        el("div", { "margin-top": "12px" }, primary("다음 낱말", true)),
      ]),
    ]),
    bottomNav(),
  ]);
/** B안 한 판 끝 — 기록 · 틀린 것 목록 · 단추 · 덧말. k 는 담는 틀(폰 PHONE_END · PC PC_END) */
const B_END = (k) => [
  k.scoreCard("초성 빈칸 · 한 판 끝", "8 / 10", "낱말", [
    "최고 연속 4문제",
    "3분 12초",
    `내 최고 8 / 10 ${ex()}`,
  ]),
  k.reviewList("틀린 2낱말 — 문장과 함께", [
    [
      el("div", { "font-size": "14.5px", "line-height": "1.6" }, [
        "최소공배수의 ",
        el("b", { color: T.okInk }, "배수"),
        "를 차례로 적으면 원래 수들의 공배수가 모두 나온다.",
      ]),
      said("분수", ""),
    ],
    [
      el("div", { "font-size": "14.5px", "line-height": "1.6" }, [
        "물건을 쪼개지 않고 남김없이 똑같이 나눌 수 있는 사람 수는 전체 개수의 ",
        el("b", { color: T.okInk }, "약수"),
        "이다.",
      ]),
      said("모르겠어요", ""),
    ],
  ]),
  k.twoButtons("틀린 것만 다시", "한 판 더"),
  k.note("틀린 낱말은 «오늘의 기억»에서 다시 써 봐요."),
];
const B3 = () =>
  root([
    topBar(),
    content([subHeader("오락실", "초5 · 약수와 배수"), ...B_END(PHONE_END)]),
    bottomNav(),
  ]);

/* ══ C · 복습판 뒤집기 ══════════════════════════════════════════════════ */
const TILES = [
  ["약수", "line"],
  ["배수", "line"],
  ["약수와 배수의 개수", "line"],
  ["약수와 배수의 관계", "done"],
  ["곱으로 짝지은 약수", "again"],
  ["같은 두 약수의 곱", "todo"],
  ["공약수", "todo"],
  ["최대공약수", "done"],
  ["공약수와 최대공약수의 관계", "todo"],
  ["공배수", "todo"],
  ["최소공배수", "todo"],
  ["공배수와 최소공배수의 관계", "todo"],
];
const TILE = {
  line: {
    background: T.accentDeep,
    border: `2px solid ${T.accentDeep}`,
    color: "#fff",
  },
  done: { background: T.soft, border: `2px solid ${T.line}`, color: T.ink },
  again: { background: T.warnBg, border: "2px solid #e3c178", color: T.warn },
  todo: { background: "#fff", border: `2px solid ${T.track}`, color: T.ink },
};
const tile = (n, term, state, { h = 92, size = "13px", open = false } = {}) =>
  el(
    "button",
    {
      display: "flex",
      "flex-direction": "column",
      "justify-content": "space-between",
      "align-items": "stretch",
      "box-sizing": "border-box",
      "min-width": "0",
      height: `${h}px`,
      padding: "8px 9px",
      "border-radius": "10px",
      "font-family": "inherit",
      "text-align": "left",
      ...TILE[state],
      ...(open
        ? {
            border: `2px solid ${T.accent}`,
            "box-shadow": "0 0 0 4px rgb(59 130 246 / 22%)",
          }
        : {}),
    },
    [
      el(
        "span",
        {
          display: "flex",
          "align-items": "center",
          "justify-content": "space-between",
          height: "18px",
        },
        [
          el("span", { "font-size": "11px", "font-weight": "800" }, String(n)),
          state === "line" || state === "done"
            ? icon(I.check, 16)
            : state === "again"
              ? el(
                  "span",
                  { "font-size": "11px", "font-weight": "800" },
                  "다시",
                )
              : open
                ? el(
                    "span",
                    {
                      color: T.accentDeep,
                      "font-size": "11px",
                      "font-weight": "800",
                    },
                    "열림",
                  )
                : "",
        ],
      ),
      el(
        "span",
        { "font-size": size, "font-weight": "700", "line-height": "1.35" },
        term,
      ),
    ],
    { type: "button" },
  );
/** 판을 작게 — 한 줄(strip) 또는 3열(board) */
const mini = (
  states,
  { cols = 12, w = 24, h = 16, gap = 5, current = -1 } = {},
) =>
  el(
    "div",
    {
      display: "grid",
      "grid-template-columns": `repeat(${cols}, ${w}px)`,
      gap: `${gap}px`,
    },
    states.map((s, i) =>
      el("span", {
        "box-sizing": "border-box",
        height: `${h}px`,
        "border-radius": "4px",
        background: TILE[s].background,
        border:
          i === current
            ? `2px solid ${T.ink}`
            : TILE[s].border.replace("2px", "1.5px"),
      }),
    ),
  );
/** 진행 띠 위의 눈금 — 어제 같은 때의 나 */
const ghostProgress = () =>
  el("div", { position: "relative", "margin-bottom": "24px" }, [
    progress(41.7, 0),
    el("div", {
      position: "absolute",
      left: "50%",
      top: "-4px",
      width: "2px",
      height: "13px",
      background: T.ink,
    }),
    el(
      "div",
      {
        position: "absolute",
        left: "50%",
        top: "10px",
        transform: "translateX(-50%)",
        color: T.muted,
        "font-size": "11px",
        "font-weight": "700",
        "white-space": "nowrap",
      },
      `어제의 나 6칸 ${ex()}`,
    ),
  ]);
const C1 = () =>
  root([
    topBar(),
    content([
      subHeader("그만하기", "초5 · 약수와 배수"),
      hud("복습판 뒤집기", "", `${strong("5")} / 12칸`),
      ghostProgress(),
      el(
        "div",
        {
          display: "grid",
          "grid-template-columns": "repeat(3, minmax(0, 1fr))",
          gap: "8px",
        },
        TILES.map(([term, state], i) => tile(i + 1, term, state)),
      ),
      note("칸을 누르면 문제가 열려요. 한 줄을 다 뒤집으면 줄 완성이에요."),
    ]),
    bottomNav(),
  ]);
const C2 = () =>
  root([
    topBar(),
    content([
      subHeader("판으로", "6번 칸 · 같은 두 약수의 곱"),
      hud("복습판 뒤집기", "", `${strong("5")} / 12칸`),
      el(
        "div",
        { "margin-bottom": "14px" },
        mini(
          TILES.map(([, s]) => s),
          { current: 5, w: 25, gap: 6 },
        ),
      ),
      card([
        chipRow("개념", "같은 두 약수의 곱", ex("예시 문항")),
        el(
          "p",
          {
            margin: "0 0 14px",
            "min-height": "96px",
            "font-size": "19px",
            "line-height": "1.7",
          },
          "36의 약수는 모두 몇 개입니까?",
        ),
        hintRow("한 번 더 골라 보세요", T.warn),
        choices([
          choice(1, "8"),
          choice(2, "9"),
          choice(3, "10", "no", "내 답"),
          choice(4, "12"),
        ]),
      ]),
      note("또 틀리면 풀이를 보고, 이 칸은 «다시»로 남아요."),
    ]),
    bottomNav(),
  ]);
/** C안 한 판 끝 — 기록 · 틀린 것 목록 · 단추 · 덧말. k 는 담는 틀(폰 PHONE_END · PC PC_END) */
const C_END = (k) => [
  k.scoreCard(
    "복습판 뒤집기 · 한 판 끝",
    "12 / 12",
    "칸",
    ["한 번에 10칸", "줄 완성 4줄", `어제의 나 11칸 ${ex()}`],
    mini(
      TILES.map((_, i) => (i === 4 || i === 5 ? "again" : "line")),
      { cols: 3, w: 30, h: 20, gap: 4 },
    ),
  ),
  k.reviewList("다시 본 2칸 — 풀이와 함께", [
    [
      el(
        "div",
        { "font-size": "14.5px", "font-weight": "700" },
        "5번 칸 · 곱으로 짝지은 약수",
      ),
      el(
        "div",
        { color: T.muted, "font-size": "13px", "margin-top": "3px" },
        "자연수를 두 자연수의 곱으로 나타내면 곱하는 두 수는 모두 그 자연수의 약수이다.",
      ),
    ],
    [
      el(
        "div",
        { "font-size": "14.5px", "font-weight": "700" },
        "6번 칸 · 같은 두 약수의 곱",
      ),
      said("10", "9"),
      el(
        "div",
        { color: T.muted, "font-size": "13px" },
        "약수를 곱으로 짝지을 때 같은 수끼리 만나면 그 약수는 한 번만 센다.",
      ),
    ],
  ]),
  k.twoButtons("다시 본 칸만 한 번 더", "오락실로"),
  k.note("오늘 복습 12문항을 이 판으로 마쳤어요."),
];
const C3 = () =>
  root([
    topBar(),
    content([subHeader("오락실", "초5 · 약수와 배수"), ...C_END(PHONE_END)]),
    bottomNav(),
  ]);

/* ══ D · 연산 산성비 ════════════════════════════════════════════════════ */
const DROP = {
  base: {
    border: `2px solid ${T.control}`,
    background: "#fff",
    color: T.ink,
    "font-size": "15px",
  },
  target: {
    border: `2px solid ${T.accent}`,
    background: T.soft,
    color: T.ink,
    "font-size": "17px",
    "box-shadow": "0 0 0 5px rgb(59 130 246 / 16%)",
  },
  wrong: {
    border: `2px solid ${T.noEdge}`,
    background: T.noBg,
    color: T.noInk,
    "font-size": "17px",
  },
};
/** left: 수면 px, 글이면 그대로(PC 는 % — 폭이 흐른다) · up: 글자를 키우는 px(PC) */
const drop = (text, left, top, state = "base", up = 0) =>
  el(
    "div",
    {
      position: "absolute",
      left: typeof left === "number" ? `${left}px` : left,
      top: `${top}px`,
      padding: up ? "9px 18px" : "7px 14px",
      "border-radius": "999px",
      "font-weight": "700",
      "white-space": "nowrap",
      ...DROP[state],
      ...(up
        ? { "font-size": `${parseInt(DROP[state]["font-size"], 10) + up}px` }
        : {}),
    },
    text,
  );
const sky = (drops, water, height = 372, unit = 15) =>
  el(
    "div",
    {
      position: "relative",
      height: `${height}px`,
      "margin-bottom": "10px",
      border: `1px solid ${T.line}`,
      "border-radius": "14px",
      background: T.wash,
      overflow: "hidden",
    },
    [
      el(
        "div",
        { position: "absolute", right: "10px", top: "8px" },
        ex("예시 식"),
      ),
      ...drops,
      el(
        "div",
        {
          position: "absolute",
          left: "0",
          right: "0",
          bottom: "0",
          height: `${water * unit + 8}px`,
          "box-sizing": "border-box",
          padding: "3px 10px 0",
          background: "#cfe2ff",
          "border-top": `2px solid ${T.accent}`,
          color: T.ink,
          "font-size": "11px",
          "font-weight": "700",
          "text-align": "right",
        },
        `물 높이 ${water} / 5`,
      ),
    ],
  );
const missRow = (n) =>
  el(
    "div",
    {
      display: "flex",
      "align-items": "center",
      gap: "8px",
      "margin-bottom": "8px",
    },
    [
      el(
        "span",
        { color: T.muted, "font-size": "12px", "font-weight": "700" },
        "놓친 방울",
      ),
      el(
        "div",
        { display: "flex", gap: "5px" },
        [0, 1, 2, 3, 4].map((i) =>
          el("span", {
            width: "22px",
            height: "8px",
            "border-radius": "4px",
            background: i < n ? T.noEdge : T.track,
          }),
        ),
      ),
      el("span", { color: T.muted, "font-size": "12px" }, `${n} / 5`),
    ],
  );
const D1 = () =>
  root([
    topBar(),
    content(
      [
        subHeader("그만하기", "초5 · 약수와 배수"),
        hud("연산 산성비", "5문제 연속 정답", `남은 시간 ${strong("0:42")}`),
        missRow(2),
        sky(
          [
            drop("9 × 6", 34, 38),
            drop("56 ÷ 7", 228, 92),
            drop("12와 18의 최대공약수", 22, 164),
            drop("4와 6의 최소공배수", 150, 262, "target"),
          ],
          2,
        ),
        hintRow("가장 아래 방울의 답을 골라요", T.accent, ""),
        choices([
          choice(1, "10", "base", "", 64),
          choice(2, "12", "base", "", 64),
          choice(3, "18", "base", "", 64),
          choice(4, "24", "base", "", 64),
        ]),
      ],
      { nav: false },
    ),
  ]);
const D2 = () =>
  root([
    topBar(),
    content(
      [
        subHeader("그만하기", "초5 · 약수와 배수"),
        hud("연산 산성비", "", `남은 시간 ${strong("0:41")}`),
        missRow(3),
        sky(
          [
            drop("9 × 6", 34, 52),
            drop("56 ÷ 7", 228, 108),
            drop("12와 18의 최대공약수", 22, 182),
            drop("4와 6의 최소공배수 = 12", 122, 280, "wrong"),
          ],
          3,
        ),
        hintRow("틀린 방울은 답을 보이고 물에 떨어져요", T.noInk, ""),
        choices([
          choice(1, "10", "base", "", 64),
          choice(2, "12", "ok", "정답", 64),
          choice(3, "18", "base", "", 64),
          choice(4, "24", "no", "내 답", 64),
        ]),
      ],
      { nav: false },
    ),
  ]);
const calcRow = (expr, mine) =>
  el(
    "div",
    {
      display: "flex",
      "align-items": "center",
      "justify-content": "space-between",
      gap: "10px",
    },
    [
      el("span", { "font-size": "15px", "font-weight": "700" }, expr),
      el(
        "span",
        {
          color: T.noInk,
          "font-size": "12.5px",
          "font-weight": "700",
          "white-space": "nowrap",
        },
        mine,
      ),
    ],
  );
/** D안 한 판 끝 — 기록 · 틀린 것 목록 · 단추 · 덧말. k 는 담는 틀(폰 PHONE_END · PC PC_END) */
const D_END = (k) => [
  k.scoreCard("연산 산성비 · 60초 끝", "23", "방울", [
    "최고 연속 9문제",
    "틀림 3 · 놓침 1",
    `내 최고 21방울 ${ex()}`,
  ]),
  k.reviewList("틀리거나 놓친 식 4개 — 답과 함께", [
    calcRow("4와 6의 최소공배수 = 12", "내 답 24"),
    calcRow("56 ÷ 7 = 8", "내 답 7"),
    calcRow("9 × 6 = 54", "내 답 56"),
    calcRow("12와 18의 최대공약수 = 6", "놓침"),
  ]),
  k.twoButtons("틀린 식만 다시", "한 판 더"),
  k.note("연산은 까닭 대신 답만 다시 봐요."),
];
const D3 = () =>
  root([
    topBar(),
    content([subHeader("오락실", "초5 · 약수와 배수"), ...D_END(PHONE_END)]),
    bottomNav(),
  ]);

/* ══ E · 다음 줄 고르기 ═════════════════════════════════════════════════ */
const lineRow = (n, body, state, minH = 42) =>
  el(
    "div",
    {
      display: "flex",
      "align-items": "center",
      gap: "10px",
      "box-sizing": "border-box",
      "min-height": `${minH}px`,
      padding: "6px 10px",
      "border-radius": "10px",
      ...(state === "done"
        ? { background: T.soft, border: `1px solid ${T.line}` }
        : state === "now"
          ? { background: "#fff", border: `2px dashed ${T.accent}` }
          : { background: "#fff", border: `1px dashed ${T.track}` }),
    },
    [
      el(
        "span",
        {
          display: "grid",
          "place-items": "center",
          flex: "0 0 22px",
          width: "22px",
          height: "22px",
          "border-radius": "50%",
          background: state === "done" ? T.accentDeep : T.neutral,
          color: state === "done" ? "#fff" : T.muted,
          "font-size": "12px",
          "font-weight": "700",
        },
        String(n),
      ),
      body,
    ],
  );
const solving = (now, { eq = "19px", minH = 42, gap = 6 } = {}) =>
  el("div", { display: "grid", gap: `${gap}px`, "margin-bottom": "10px" }, [
    lineRow(
      1,
      el(
        "span",
        {
          display: "flex",
          "align-items": "center",
          "justify-content": "space-between",
          flex: "1",
          gap: "8px",
        },
        [
          m("2x + 14 = 12", eq),
          el(
            "span",
            { color: T.muted, "font-size": "11.5px", "font-weight": "700" },
            "분배법칙",
          ),
        ],
      ),
      "done",
      minH,
    ),
    lineRow(
      2,
      el(
        "span",
        { color: T.accentDeep, "font-size": "14px", "font-weight": "700" },
        now,
      ),
      "now",
      minH,
    ),
    lineRow(
      3,
      el("span", { color: T.muted, "font-size": "13px" }, "아직"),
      "todo",
      minH,
    ),
  ]);
const equationHead = (size = "25px") =>
  el(
    "div",
    {
      display: "flex",
      "align-items": "baseline",
      gap: "10px",
      "margin-bottom": "10px",
    },
    [
      el(
        "span",
        { color: T.muted, "font-size": "12px", "font-weight": "700" },
        "방정식",
      ),
      m("2(x + 7) = 12", size),
    ],
  );
const E1 = () =>
  root([
    topBar("김하늘 · 중1 A반"),
    content([
      subHeader("그만하기", "중1 · 일차방정식"),
      hud("다음 줄 고르기", "4줄 연속 정답", `${strong("2")} / 3 문제`),
      progress(45, 14),
      card([
        chipRow("풀이 순서", "일차방정식"),
        equationHead(),
        solving("다음 줄은?"),
        hintRow("다음 줄을 골라요"),
        choices([
          choice(1, m("2x = −2"), "base", "", 64),
          choice(2, m("2x = 26"), "base", "", 64),
          choice(3, m("2x = −4"), "base", "", 64),
          choice(4, m("2x = −3"), "base", "", 64),
        ]),
      ]),
    ]),
    bottomNav(),
  ]);
const E2 = () =>
  root([
    topBar("김하늘 · 중1 A반"),
    content([
      subHeader("그만하기", "중1 · 일차방정식"),
      hud("다음 줄 고르기", "", `${strong("2")} / 3 문제`),
      progress(45, 14),
      card(
        [
          chipRow("풀이 순서", "일차방정식"),
          equationHead(),
          solving("다음 줄은?"),
          hintRow("한 번 더 골라 보세요", T.warn),
          choices([
            choice(1, m("2x = −2"), "base", "", 60),
            choice(2, m("2x = 26"), "no", "내 답", 60),
            choice(3, m("2x = −4"), "base", "", 60),
            choice(4, m("2x = −3"), "base", "", 60),
          ]),
          whyBox(
            "이항할 때 부호",
            "왼쪽의 14를 없애려면 오른쪽에서도 똑같이 빼야 해요.",
            10,
          ),
        ],
        "14px 18px 14px",
      ),
    ]),
    bottomNav(),
  ]);
/** E안 한 판 끝 — 기록 · 틀린 것 목록 · 단추 · 덧말. k 는 담는 틀(폰 PHONE_END · PC PC_END) */
const E_END = (k) => [
  k.scoreCard("다음 줄 고르기 · 한 판 끝", "8 / 9", "줄을 한 번에", [
    "끝까지 한 번에 2문제",
    "3분 05초",
    `내 최고 9 / 9줄 ${ex()}`,
  ]),
  k.reviewList("틀린 1줄 — 까닭과 함께", [
    [
      el("div", { display: "flex", "align-items": "baseline", gap: "8px" }, [
        el(
          "span",
          { color: T.muted, "font-size": "12px", "font-weight": "700" },
          "2번 문제",
        ),
        m("2(x + 7) = 12", "18px"),
      ]),
      el("div", { display: "grid", gap: "4px", margin: "8px 0" }, [
        el("div", { "font-size": "13px" }, [
          el("span", { color: T.muted }, "앞 줄 "),
          m("2x + 14 = 12", "17px"),
        ]),
        el(
          "div",
          { color: T.noInk, "font-size": "13px", "font-weight": "700" },
          ["내 답 ", m("2x = 26", "17px")],
        ),
        el(
          "div",
          { color: T.okInk, "font-size": "13px", "font-weight": "700" },
          ["정답 ", m("2x = −2", "17px")],
        ),
      ]),
      el(
        "div",
        { color: T.muted, "font-size": "13px" },
        "이항할 때 부호 — 왼쪽의 14를 없애려면 오른쪽에서도 똑같이 빼야 해요.",
      ),
    ],
  ]),
  k.twoButtons("틀린 문제만 다시", "한 판 더"),
];
const E3 = () =>
  root([
    topBar("김하늘 · 중1 A반"),
    content([subHeader("오락실", "중1 · 일차방정식"), ...E_END(PHONE_END)]),
    bottomNav(),
  ]);

/* ══ PC 폭 (1280 × 800) ═════════════════════════════════════════════════
 * 지금 학생 화면을 1280 폭으로 띄워 잰 값이다(2026-12-11 — 탐험 홈 · «한 걸음» 문제 화면 ·
 * 단계별 풀이). 폰과 다른 것:
 *  · 문제를 푸는 동안에는 위 탭 줄(탐험 · 도감)이 숨는다(StudentAppShell 의 규칙)
 *  · 문제 카드 한 장이 폭을 다 쓴다(좌우 38px 안쪽) · 보기 번호는 자판 키 모양
 *  · 넘어가는 것은 엔터(D-145)
 * 폭은 흐른다(캔버스의 PC 아트보드는 채워 보기를 한다). 시안 HTML 은 1280 × 800 틀에 넣는다.
 */
const PC = { w: 1280, h: 800 };
const pcRoot = (kids, bg = T.bg) =>
  el(
    "div",
    {
      width: "100%",
      "min-height": `${PC.h}px`,
      "box-sizing": "border-box",
      display: "flex",
      "flex-direction": "column",
      background: bg,
      color: T.ink,
      "font-family": FONT,
      "font-size": "13px",
      "line-height": "1.5",
      "word-break": "keep-all",
    },
    kids,
  );
/** 탭 줄 — StudentMobileNav 의 PC 모양. 문제를 푸는 동안에는 없다 */
const pcTabs = () => {
  const tab = (label, paths, on) =>
    el(
      "a",
      {
        display: "inline-flex",
        "align-items": "center",
        gap: "8px",
        "box-sizing": "border-box",
        "min-height": "48px",
        padding: "10px 18px",
        border: `1px solid ${on ? T.accent : "#dce5f1"}`,
        "border-radius": "12px",
        background: on ? T.soft : "#fff",
        color: on ? T.accent : T.muted,
        "font-size": "15px",
        "font-weight": "700",
        "text-decoration": "none",
      },
      [icon(paths, 22), el("span", {}, label)],
      { href: "#" },
    );
  return el(
    "div",
    { flex: "none", display: "flex", gap: "8px", padding: "16px 24px 0" },
    [tab("탐험", I.compass, true), tab("도감", I.book, false)],
    { "data-nav": "1" },
  );
};
const pcContent = (kids, pad = "12px 38px 24px") =>
  el(
    "div",
    { flex: "1", "min-height": "0", "box-sizing": "border-box", padding: pad },
    kids,
    { "data-ct": "pc" },
  );
const pcSubHeader = (back, crumb) =>
  el(
    "div",
    {
      display: "flex",
      "align-items": "center",
      "justify-content": "space-between",
      gap: "12px",
      "margin-bottom": "8px",
    },
    [
      el(
        "button",
        {
          display: "inline-flex",
          "align-items": "center",
          gap: "8px",
          "min-height": "44px",
          padding: "10px 14px",
          border: `1px solid ${T.control}`,
          "border-radius": "8px",
          background: "#fff",
          color: T.ink,
          "font-family": "inherit",
          "font-size": "14px",
          "font-weight": "650",
          "white-space": "nowrap",
        },
        [icon(I.back, 18), el("span", {}, back)],
        { type: "button" },
      ),
      el("span", { color: T.muted, "font-size": "13px" }, crumb),
    ],
  );
/** 문제 카드 — PC 는 안쪽 여백이 넓다 */
const pcCard = (kids, pad = "28px 32px") =>
  el(
    "div",
    {
      "box-sizing": "border-box",
      background: "#fff",
      border: `1px solid ${T.control}`,
      "border-bottom": `5px solid ${T.control}`,
      "border-radius": "14px",
      overflow: "hidden",
    },
    [
      el("div", { height: "16px", background: T.soft }),
      el("div", { padding: pad }, kids),
    ],
  );
const pcTitle = (text, mb = 18) =>
  el(
    "h2",
    {
      margin: `0 0 ${mb}px`,
      color: "#203653",
      "font-size": "28px",
      "font-weight": "400",
      "line-height": "40.6px",
      "letter-spacing": "-0.98px",
    },
    text,
  );
/** 카드 머리 — 갈래 칩 한 줄, 그 아래 큰 제목(지금 PC 문제 화면의 차례) */
const pcHead = (chipText, title, extra = "") => [
  el(
    "div",
    {
      display: "flex",
      "align-items": "center",
      gap: "8px",
      "margin-bottom": "12px",
    },
    [chip(chipText), ...[].concat(extra)],
  ),
  pcTitle(title),
];
/** 자판 키 — 글 속에서 «이 키를 눌러요»를 보일 때 */
const keycap = (label) =>
  el(
    "span",
    {
      display: "inline-grid",
      "place-items": "center",
      "box-sizing": "border-box",
      "min-width": "24px",
      height: "24px",
      padding: "0 6px",
      "border-radius": "5px",
      background: "#fff",
      color: "#35547b",
      "font-size": "12px",
      "font-weight": "700",
      "white-space": "nowrap",
      "box-shadow": "inset 0 0 0 1px #c6d4ec, 0 2px 0 0 #c6d4ec",
    },
    label,
  );
const pcNote = (kids) =>
  el(
    "p",
    {
      display: "flex",
      "align-items": "center",
      "justify-content": "center",
      gap: "5px",
      margin: "12px 0 0",
      color: T.muted,
      "font-size": "12px",
    },
    kids,
  );
const pcChoice = (n, label, state = "base", tag = "", minH = 72) =>
  choice(n, label, state, tag, minH, true);
/** 세로로 쌓는 보기 — 단계별 풀이의 PC 화면처럼 번호가 왼쪽에 선다 */
const stackChoice = (n, label, state = "base", tag = "") =>
  el(
    "button",
    {
      display: "flex",
      "align-items": "center",
      gap: "12px",
      position: "relative",
      width: "100%",
      "box-sizing": "border-box",
      "min-height": "60px",
      padding: "10px 16px",
      "border-radius": "10px",
      "font-family": "inherit",
      "font-size": "18px",
      "font-weight": "700",
      "text-align": "left",
      ...CHOICE[state],
    },
    [
      numChip(n, state, true),
      el("span", { "min-width": "0" }, label),
      tag ? tagChip(tag, state) : "",
    ],
    { type: "button" },
  );
/** 넘어가는 단추 — 오른쪽 아래, 엔터와 같은 일 */
const pcAction = (label, hint, arrow = true) =>
  el(
    "div",
    {
      display: "flex",
      "flex-wrap": "wrap",
      "align-items": "center",
      "justify-content": "flex-end",
      gap: "14px",
      "margin-top": "16px",
    },
    [
      el(
        "span",
        {
          display: "inline-flex",
          "align-items": "center",
          gap: "6px",
          color: T.muted,
          "font-size": "12px",
          "font-weight": "700",
        },
        [keycap("엔터"), el("span", {}, hint)],
      ),
      el(
        "button",
        {
          display: "inline-flex",
          "align-items": "center",
          "justify-content": "center",
          gap: "10px",
          "min-width": "220px",
          "min-height": "52px",
          padding: "12px 22px",
          border: "0",
          "border-radius": "10px",
          background: T.accent,
          color: "#fff",
          "font-family": "inherit",
          "font-size": "15px",
          "font-weight": "700",
        },
        [el("span", {}, label), arrow ? icon(I.next, 18) : ""],
        { type: "button" },
      ),
    ],
  );
/** 넓으면 나란히, 좁으면 쌓이는 칸 나눔 */
const FLOW = (min) => `repeat(auto-fit, minmax(min(100%, ${min}px), 1fr))`;
const pcSplit = (left, right, gap = 24) =>
  el(
    "div",
    {
      display: "grid",
      "grid-template-columns": FLOW(480),
      gap: `${gap}px`,
      "align-items": "start",
    },
    [
      el("div", { "min-width": "0" }, left),
      el("div", { "min-width": "0" }, right),
    ],
  );
/** 문제를 푸는 화면 — 위 띠 · 돌아가기 · 내용(탭 줄 없음) */
const pcPlay = (back, crumb, kids, who) =>
  pcRoot([topBar(who), pcContent([pcSubHeader(back, crumb), ...kids])]);
/** 한 판 끝을 담는 PC 의 틀 — 조각을 그리지 않고 내용만 모은다 */
const PC_END = {
  scoreCard: (title, big, unit, chips, side = "") => ({
    title,
    big,
    unit,
    chips,
    side,
  }),
  reviewList: (listTitle, items) => ({ listTitle, items }),
  twoButtons: (a, b) => ({ buttons: [a, b] }),
  note: (text) => ({ note: text }),
};
const pcButton = (label, main) =>
  el(
    "button",
    {
      display: "inline-flex",
      "align-items": "center",
      "justify-content": "center",
      "min-width": "200px",
      "min-height": "52px",
      padding: "12px 22px",
      border: "0",
      "border-radius": "10px",
      background: main ? T.accent : T.soft,
      color: main ? "#fff" : T.accentDeep,
      "font-family": "inherit",
      "font-size": "15px",
      "font-weight": "700",
    },
    label,
    { type: "button" },
  );
/** 한 판 끝 — 지금 PC 요약 화면(elementary-practice.module.css .complete · .results)의 모양:
 *  큰 흰 카드 한 장에 큰 제목 · 큰 숫자, 그 아래 «틀린 것» 을 두 칸으로 */
const pcComplete = (parts) => {
  const e = Object.assign({ note: "" }, ...parts);
  return el(
    "div",
    {
      "box-sizing": "border-box",
      padding: "40px 48px",
      "border-radius": "14px",
      background: "#fff",
      border: `1px solid ${T.track}`,
    },
    [
      el(
        "h2",
        {
          margin: "0 0 14px",
          "font-size": "34px",
          "line-height": "1.45",
          "letter-spacing": "-0.04em",
        },
        e.title,
      ),
      el(
        "div",
        {
          display: "flex",
          "align-items": "center",
          "flex-wrap": "wrap",
          gap: "12px 28px",
          "margin-bottom": "30px",
        },
        [
          el(
            "div",
            { display: "flex", "align-items": "baseline", gap: "8px" },
            [
              el(
                "strong",
                {
                  "font-size": "36px",
                  "font-weight": "700",
                  "line-height": "1.2",
                  "font-variant-numeric": "tabular-nums",
                },
                e.big,
              ),
              el("small", { color: T.muted, "font-size": "20px" }, e.unit),
            ],
          ),
          el(
            "div",
            { display: "flex", "flex-wrap": "wrap", gap: "8px" },
            e.chips.map(statChip),
          ),
          e.side ? el("div", { "margin-left": "auto" }, e.side) : "",
        ],
      ),
      el(
        "div",
        { "font-size": "15px", "font-weight": "800", "margin-bottom": "10px" },
        e.listTitle,
      ),
      el(
        "div",
        {
          display: "grid",
          "grid-template-columns":
            "repeat(auto-fill, minmax(min(100%, 420px), 1fr))",
          gap: "12px",
        },
        e.items.map((item) =>
          el(
            "div",
            {
              padding: "14px 16px",
              "border-radius": "10px",
              background: T.wash,
              border: `1px solid ${T.line}`,
            },
            item,
          ),
        ),
      ),
      el(
        "div",
        {
          display: "flex",
          "flex-wrap": "wrap",
          "align-items": "center",
          gap: "12px",
          "margin-top": "28px",
        },
        [
          pcButton(e.buttons[0], true),
          pcButton(e.buttons[1], false),
          e.note
            ? el(
                "span",
                { color: T.muted, "font-size": "12px", "margin-left": "8px" },
                e.note,
              )
            : "",
        ],
      ),
    ],
  );
};
const pcEnd = (crumb, parts, who) =>
  pcPlay(
    "오락실",
    crumb,
    [el("div", { height: "8px" }), pcComplete(parts)],
    who,
  );

/* ── PC · 오락실 목록 ───────────────────────────────────────────────────── */
/** 게임 카드 — 탐험 홈 카드의 PC 값(둥근 20 · 옅은 그림자 · 48px 단추) */
const pcGameCard = (letter, title, what, best) =>
  el(
    "div",
    {
      display: "flex",
      "flex-direction": "column",
      "box-sizing": "border-box",
      "min-width": "0",
      padding: "20px",
      background: "#fff",
      border: "1px solid #dee4ea",
      "border-radius": "20px",
      "box-shadow": "0 6px 24px rgb(32 54 83 / 5%)",
    },
    [
      el(
        "div",
        {
          display: "grid",
          "place-items": "center",
          height: "128px",
          "margin-bottom": "14px",
          "border-radius": "12px",
          border: `1px dashed ${T.control}`,
          background: T.wash,
          color: T.muted,
          "font-size": "12px",
        },
        `그림 자리 ${letter}`,
      ),
      el("div", { "font-size": "17px", "font-weight": "700" }, title),
      el("div", { color: T.muted, "font-size": "13px" }, what),
      el(
        "div",
        { color: T.muted, "font-size": "13px", "margin-bottom": "14px" },
        best,
      ),
      el(
        "button",
        {
          display: "flex",
          "align-items": "center",
          "justify-content": "center",
          gap: "8px",
          width: "100%",
          "min-height": "48px",
          border: "0",
          "border-radius": "13px",
          background: "#edf2ff",
          color: "#345ebd",
          "font-family": "inherit",
          "font-size": "14px",
          "font-weight": "750",
        },
        [el("span", {}, "시작"), icon(I.next, 16)],
        { type: "button" },
      ),
    ],
  );
const PcLobby = () =>
  pcRoot(
    [
      topBar(),
      pcTabs(),
      pcContent(
        [
          pcSubHeader("학습 홈", "초5 · 1학기 · 약수와 배수"),
          el(
            "div",
            {
              color: T.accent,
              "font-size": "13px",
              "font-weight": "700",
              "margin-top": "8px",
            },
            "배운 개념으로 한 판",
          ),
          el(
            "h1",
            {
              margin: "0 0 6px",
              "font-size": "38px",
              "font-weight": "750",
              "line-height": "1.2",
              "letter-spacing": "-1.52px",
            },
            "오락실",
          ),
          el(
            "p",
            { margin: "0 0 14px", color: T.muted, "font-size": "15px" },
            "한 판은 3분 안팎이에요. 틀린 것은 끝나고 까닭과 함께 다시 봐요.",
          ),
          el(
            "div",
            {
              display: "inline-flex",
              "align-items": "center",
              gap: "8px",
              padding: "9px 14px",
              "border-radius": "10px",
              background: T.doneBg,
              color: T.done,
              "font-size": "13px",
              "font-weight": "700",
            },
            [
              icon(I.check, 18),
              el("span", {}, "오늘 학습 10 / 10 문제 · 오락실이 열렸어요"),
            ],
          ),
          el(
            "div",
            {
              display: "grid",
              "grid-template-columns": "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "16px",
              "margin-top": "16px",
            },
            [
              pcGameCard(
                "A",
                "참·거짓 가리기",
                "개념 문장 10개",
                "내 최고 9 / 10",
              ),
              pcGameCard("B", "초성 빈칸", "개념 낱말 10개", "내 최고 8 / 10"),
              pcGameCard("C", "복습판 뒤집기", "오늘 복습 12칸", "어제 11칸"),
              pcGameCard("D", "연산 산성비", "계산 60초", "내 최고 21방울"),
              pcGameCard(
                "E",
                "다음 줄 고르기",
                "풀이 3문제",
                "내 최고 9 / 9줄",
              ),
            ],
          ),
        ],
        "24px 24px 48px",
      ),
    ],
    T.shell,
  );

/* ── PC · A 참·거짓 가리기 ──────────────────────────────────────────────── */
const PcA1 = () =>
  pcPlay("그만하기", "초5 · 약수와 배수", [
    hud("참·거짓 가리기", "3문제 연속 정답", `${strong("4")} / 10 문장`),
    progress(30, 10),
    timeBand(62),
    pcCard([
      ...pcHead("개념", "공배수와 최소공배수"),
      statement("4와 6의 공배수는 12 하나뿐이다.", 76, "26px"),
      hintRow("답을 누르면 바로 확인해요"),
      choices([
        pcChoice(1, ox("○", "맞다"), "base", "", 88),
        pcChoice(2, ox("×", "틀리다"), "base", "", 88),
      ]),
    ]),
    pcNote(["키보드", keycap("1"), keycap("2"), "로도 골라요."]),
  ]);
const PcA2 = () =>
  pcPlay("그만하기", "초5 · 약수와 배수", [
    hud("참·거짓 가리기", "", `${strong("4")} / 10 문장`),
    progress(30, 16),
    pcCard([
      ...pcHead("개념", "공배수와 최소공배수"),
      statement("4와 6의 공배수는 12 하나뿐이다.", 54, "26px"),
      choices([
        pcChoice(1, ox("○", "맞다"), "no", "내 답", 88),
        pcChoice(2, ox("×", "틀리다"), "ok", "정답", 88),
      ]),
      whyBox("까닭", "12의 배수인 24, 36 등도 공배수이다.", 14),
      pcAction("다음 문장", "로도 넘어가요"),
    ]),
  ]);
const PcA3 = () => pcEnd("초5 · 약수와 배수", A_END(PC_END));

/* ── PC · B 초성 빈칸 ───────────────────────────────────────────────────── */
const PcB1 = () =>
  pcPlay("그만하기", "초5 · 약수와 배수", [
    hud("초성 빈칸", "3문제 연속 정답", `${strong("4")} / 10 낱말`),
    progress(30, 10),
    timeBand(48),
    pcCard([
      ...pcHead("개념", "약수와 배수"),
      sentence(
        `약수와 배수를 말할 때는 0을 빼고 ${el(
          "span",
          { "white-space": "nowrap" },
          [
            cell("자", "typed"),
            cell("연", "typed"),
            caret(),
            cell("ㅅ", "hint"),
          ],
        )}끼리만 생각한다.`,
        76,
        "24px",
      ),
      hintRow("초성에 맞는 낱말을 써요"),
      pcAction("확인", "로도 확인해요", false),
    ]),
    pcNote("키보드로 바로 써요. 화면 자판은 없어요."),
  ]);
const PcB2 = () =>
  pcPlay("그만하기", "초5 · 약수와 배수", [
    hud("초성 빈칸", "", `${strong("5")} / 10 낱말`),
    progress(40, 16),
    pcCard([
      ...pcHead("개념", "공배수와 최소공배수의 관계"),
      sentence(
        `최소공배수의 ${el("span", { "white-space": "nowrap" }, [cell("배", "ok"), cell("수", "ok")])}를 차례로 적으면 원래 수들의 공배수가 모두 나온다.`,
        60,
        "24px",
      ),
      el(
        "div",
        {
          display: "grid",
          "grid-template-columns": FLOW(360),
          gap: "12px",
        },
        [
          mineBox("분수", "초성 ㅂㅅ"),
          whyBox("맞는 낱말", "배수 — 위 문장을 한 번 읽고 넘어가요.", 0),
        ],
      ),
      pcAction("다음 낱말", "로도 넘어가요"),
    ]),
  ]);
const PcB3 = () => pcEnd("초5 · 약수와 배수", B_END(PC_END));

/* ── PC · C 복습판 뒤집기 — 판과 문제를 나란히 ──────────────────────────── */
const legend = () => {
  const sw = (state, label) =>
    el(
      "span",
      { display: "inline-flex", "align-items": "center", gap: "6px" },
      [
        el("span", {
          "box-sizing": "border-box",
          width: "18px",
          height: "13px",
          "border-radius": "3px",
          background: TILE[state].background,
          border: TILE[state].border.replace("2px", "1.5px"),
        }),
        el("span", {}, label),
      ],
    );
  return el(
    "div",
    {
      display: "flex",
      "flex-wrap": "wrap",
      gap: "6px 16px",
      "margin-top": "12px",
      color: T.muted,
      "font-size": "12px",
      "font-weight": "700",
    },
    [
      sw("line", "완성한 줄"),
      sw("done", "뒤집은 칸"),
      sw("again", "다시 볼 칸"),
      sw("todo", "아직"),
    ],
  );
};
const pcBoardPlay = (wrong) =>
  pcPlay("그만하기", "초5 · 약수와 배수", [
    hud("복습판 뒤집기", "", `${strong("5")} / 12칸`),
    ghostProgress(),
    pcSplit(
      [
        el(
          "div",
          {
            display: "grid",
            "grid-template-columns": "repeat(3, minmax(0, 1fr))",
            gap: "10px",
          },
          TILES.map(([term, state], i) =>
            tile(i + 1, term, state, { h: 104, size: "15px", open: i === 5 }),
          ),
        ),
        legend(),
        note(
          "칸을 누르면 오른쪽에 문제가 열려요. 한 줄을 다 뒤집으면 줄 완성이에요.",
        ),
      ],
      [
        pcCard([
          ...pcHead("개념", "같은 두 약수의 곱", [
            el(
              "span",
              { color: T.muted, "font-size": "13px", "font-weight": "700" },
              "6번 칸",
            ),
            ex("예시 문항"),
          ]),
          el(
            "p",
            {
              margin: "0 0 14px",
              "min-height": "84px",
              "font-size": "20px",
              "line-height": "1.7",
            },
            "36의 약수는 모두 몇 개입니까?",
          ),
          wrong
            ? hintRow("한 번 더 골라 보세요", T.warn)
            : hintRow("답을 누르면 바로 확인해요"),
          choices([
            pcChoice(1, "8"),
            pcChoice(2, "9"),
            wrong ? pcChoice(3, "10", "no", "내 답") : pcChoice(3, "10"),
            pcChoice(4, "12"),
          ]),
        ]),
        wrong
          ? note("또 틀리면 풀이를 보고, 이 칸은 «다시»로 남아요.")
          : pcNote(["키보드", keycap("1"), "~", keycap("4"), "로도 골라요."]),
      ],
    ),
  ]);
const PcC1 = () => pcBoardPlay(false);
const PcC2 = () => pcBoardPlay(true);
const PcC3 = () => pcEnd("초5 · 약수와 배수", C_END(PC_END));

/* ── PC · D 연산 산성비 — 하늘이 폭을 다 쓰고 보기 넷이 한 줄 ───────────── */
const PcD1 = () =>
  pcPlay("그만하기", "초5 · 약수와 배수", [
    hud("연산 산성비", "5문제 연속 정답", `남은 시간 ${strong("0:42")}`),
    missRow(2),
    sky(
      [
        drop("9 × 6", "8%", 40, "base", 2),
        drop("56 ÷ 7", "71%", 96, "base", 2),
        drop("12와 18의 최대공약수", "27%", 170, "base", 2),
        drop("4와 6의 최소공배수", "52%", 270, "target", 2),
      ],
      2,
      400,
      16,
    ),
    hintRow("가장 아래 방울의 답을 골라요", T.accent, ""),
    choices(
      [
        pcChoice(1, "10", "base", "", 64),
        pcChoice(2, "12", "base", "", 64),
        pcChoice(3, "18", "base", "", 64),
        pcChoice(4, "24", "base", "", 64),
      ],
      "repeat(auto-fit, minmax(160px, 1fr))",
    ),
    pcNote(["키보드", keycap("1"), "~", keycap("4"), "로 골라요."]),
  ]);
const PcD2 = () =>
  pcPlay("그만하기", "초5 · 약수와 배수", [
    hud("연산 산성비", "", `남은 시간 ${strong("0:41")}`),
    missRow(3),
    sky(
      [
        drop("9 × 6", "8%", 56, "base", 2),
        drop("56 ÷ 7", "71%", 112, "base", 2),
        drop("12와 18의 최대공약수", "27%", 186, "base", 2),
        drop("4와 6의 최소공배수 = 12", "50%", 298, "wrong", 2),
      ],
      3,
      400,
      16,
    ),
    hintRow("틀린 방울은 답을 보이고 물에 떨어져요", T.noInk, ""),
    choices(
      [
        pcChoice(1, "10", "base", "", 64),
        pcChoice(2, "12", "ok", "정답", 64),
        pcChoice(3, "18", "base", "", 64),
        pcChoice(4, "24", "no", "내 답", 64),
      ],
      "repeat(auto-fit, minmax(160px, 1fr))",
    ),
    pcNote("놀이는 멈추지 않아요. 다음 방울이 바로 과녁이 돼요."),
  ]);
const PcD3 = () => pcEnd("초5 · 약수와 배수", D_END(PC_END));

/* ── PC · E 다음 줄 고르기 — 풀이 판(왼쪽)과 물음(오른쪽) ───────────────── */
const pcSolvePane = () =>
  pcCard([
    el(
      "div",
      {
        display: "flex",
        "align-items": "center",
        gap: "8px",
        "margin-bottom": "16px",
      },
      [chip("풀이 순서"), el("span", { "font-size": "15px" }, "일차방정식")],
    ),
    equationHead("34px"),
    solving("다음 줄은?", { eq: "24px", minH: 56, gap: 8 }),
  ]);
const pcAskPane = (wrong) =>
  pcCard([
    pcTitle("다음 줄은?", 6),
    wrong
      ? hintRow("한 번 더 골라 보세요", T.warn)
      : hintRow("다음 줄을 골라요"),
    el("div", { display: "grid", gap: "10px" }, [
      stackChoice(1, m("2x = −2")),
      wrong
        ? stackChoice(2, m("2x = 26"), "no", "내 답")
        : stackChoice(2, m("2x = 26")),
      stackChoice(3, m("2x = −4")),
      stackChoice(4, m("2x = −3")),
    ]),
    wrong
      ? whyBox(
          "이항할 때 부호",
          "왼쪽의 14를 없애려면 오른쪽에서도 똑같이 빼야 해요.",
          12,
        )
      : "",
  ]);
const pcSolvePlay = (wrong) =>
  pcPlay(
    "그만하기",
    "중1 · 일차방정식",
    [
      hud(
        "다음 줄 고르기",
        wrong ? "" : "4줄 연속 정답",
        `${strong("2")} / 3 문제`,
      ),
      progress(45, 16),
      el(
        "div",
        {
          display: "grid",
          "grid-template-columns": FLOW(480),
          gap: "20px",
          "align-items": "stretch",
        },
        [pcSolvePane(), pcAskPane(wrong)],
      ),
      wrong
        ? ""
        : pcNote(["키보드", keycap("1"), "~", keycap("4"), "로도 골라요."]),
    ],
    "김하늘 · 중1 A반",
  );
const PcE1 = () => pcSolvePlay(false);
const PcE2 = () => pcSolvePlay(true);
const PcE3 = () => pcEnd("중1 · 일차방정식", E_END(PC_END), "김하늘 · 중1 A반");

/* ── 화면 목록 ──────────────────────────────────────────────────────────── */
const GAMES = [
  {
    key: "A",
    name: "참·거짓 가리기",
    from: "맞춤법 퀴즈",
    why: "개념 문장이 맞는지 1 · 2번으로 가립니다. 한 판 10문장. <b>재료가 가장 많고(○× 6,957문장 — 전부 까닭 한 줄이 붙어 있다) 새로 만들 것이 가장 적습니다.</b> 찍어도 절반은 맞으므로 «맞혔다»를 장기 복습의 성공으로 세지 않습니다.",
    sticky:
      "A · 참·거짓 가리기\n\n한컴타자 «맞춤법 퀴즈»에서 왔습니다. 개념 문장이 맞는지 1 · 2번으로 가립니다. 한 판 10문장.\n\n재료가 가장 많고(○× 6,957문장, 전부 까닭 한 줄) 새로 만들 것이 가장 적습니다. 찍어도 절반은 맞습니다.",
    shots: [
      {
        id: "a-1-play",
        file: "A1",
        title: "놀이 중",
        html: A1,
        ann: [
          "지금 문제 화면에 <b>«연속 시간» 띠 한 줄</b>만 더했습니다.",
          "띠가 다 줄어도 문제는 남습니다. 제때 맞히면 연속 정답이 늘어납니다(확정 규칙 ②ㄴ 그대로).",
          "PC 는 숫자 키 1 · 2.",
        ],
      },
      {
        id: "a-2-wrong",
        file: "A2",
        title: "틀린 순간",
        html: A2,
        ann: [
          "틀리면 바로 <b>까닭 한 줄</b>(은행에 적힌 까닭 그대로). 넘어가는 것은 학생이 누릅니다.",
          "연속 정답은 0 이 됩니다.",
        ],
      },
      {
        id: "a-3-end",
        file: "A3",
        title: "한 판 끝",
        html: A3,
        ann: [
          "틀린 것만 까닭과 함께 다시 봅니다.",
          "«오늘의 기억에서 다시 써 봐요»는 제안입니다 — 넘기는 자리는 구현 전에 정합니다.",
        ],
      },
    ],
  },
  {
    key: "B",
    name: "초성 빈칸",
    from: "초성 퀴즈",
    why: "개념 문장의 빈칸을 초성만 보고 한글로 씁니다. 한 판 10낱말. <b>개념을 직접 꺼내 쓰는 효과가 다섯 가운데 가장 큽니다</b>(빈칸 핵심어 12,420개 중 한글 낱말 8,448개). 한글 타자가 필요하고, 채점 규칙(띄어쓰기 · 같은 뜻의 다른 낱말)을 정해야 합니다.",
    sticky:
      "B · 초성 빈칸\n\n«초성 퀴즈»에서 왔습니다. 개념 문장의 빈칸을 초성만 보고 한글로 씁니다. 한 판 10낱말.\n\n개념을 직접 꺼내 쓰는 효과가 가장 큽니다(한글 낱말 8,448개). 타자와 채점 규칙이 필요합니다.",
    shots: [
      {
        id: "b-1-play",
        file: "B1",
        title: "놀이 중",
        html: B1,
        ann: [
          "빈칸 자리에 <b>초성을 그대로 보이고</b> 그 칸에 씁니다.",
          "자판은 기기의 것입니다. 놀이 중에는 아래 메뉴가 자판에 가립니다.",
          "수식 · 긴 구절이 답인 빈칸은 내지 않습니다(한글 낱말만).",
        ],
      },
      {
        id: "b-2-wrong",
        file: "B2",
        title: "틀린 순간",
        html: B2,
        ann: [
          "초성이 같은 다른 낱말(분수)을 썼을 때입니다. 맞는 낱말을 문장째 보이고 넘어갑니다.",
          "«아직 모르겠어요»도 이 화면으로 옵니다.",
        ],
      },
      {
        id: "b-3-end",
        file: "B3",
        title: "한 판 끝",
        html: B3,
        ann: ["틀린 낱말을 문장째 다시 봅니다."],
      },
    ],
  },
  {
    key: "C",
    name: "복습판 뒤집기",
    from: "판뒤집기",
    why: "오늘 복습 12문항이 판의 칸이 되고, 맞히면 칸이 뒤집힙니다. 상대는 다른 학생이 아니라 어제의 나. <b>다섯 가운데 이것만 «복습 그 자체»를 게임으로 바꿉니다</b> — 나머지 넷은 복습 옆에 따로 서는 게임입니다. 문항 차례를 학생이 고르게 되므로 일정 계산과 합의가 먼저입니다.",
    sticky:
      "C · 복습판 뒤집기\n\n«판뒤집기»에서 왔습니다. 오늘 복습 12문항이 판의 칸이 되고, 맞히면 칸이 뒤집힙니다. 상대는 어제의 나.\n\n이것만 복습 그 자체가 게임이 됩니다. 문항 차례를 학생이 고르게 되어 일정 계산과 합의가 먼저입니다.",
    shots: [
      {
        id: "c-1-play",
        file: "C1",
        title: "놀이 중 · 판",
        html: C1,
        ann: [
          "오늘 복습 문항이 칸입니다. 칸에는 <b>개념 이름만</b> 보입니다.",
          "진한 줄은 다 뒤집어 완성한 줄, 주황 칸은 틀려서 «다시»로 남은 칸.",
          "진행 띠의 눈금은 어제 같은 때의 나입니다. 다른 학생과 겨루지 않습니다.",
        ],
      },
      {
        id: "c-2-wrong",
        file: "C2",
        title: "칸을 연 문제 · 틀린 순간",
        html: C2,
        ann: [
          "칸을 열면 <b>지금 문제 화면 그대로</b>입니다. 첫 답이 틀리면 «한 번 더 → 풀이»(지금 복습의 규칙).",
          "이 문항은 그림용으로 지은 예시입니다.",
        ],
      },
      {
        id: "c-3-end",
        file: "C3",
        title: "한 판 끝",
        html: C3,
        ann: [
          "이 판의 답은 <b>오늘 복습 기록으로 한 번만 저장</b>된다는 것이 이 안의 전제입니다 — 복습 자체에 판을 입힐 때.",
          "따로 도는 연습판으로 두면 다른 안처럼 기록을 바꾸지 않습니다(여쭐 것 6).",
        ],
      },
    ],
  },
  {
    key: "D",
    name: "연산 산성비",
    from: "추억의 산성비",
    why: "떨어지는 식의 답을 1~4번으로 고릅니다. 60초. <b>가장 게임답지만 개념이 아니라 계산 속도</b>이고, 떨어지는 움직임과 방울에 실을 «짧은 식» 생성기를 새로 만들어야 합니다(지금 있는 빠른 문항 19모양은 중1 일차방정식의 4지선다입니다).",
    sticky:
      "D · 연산 산성비\n\n«산성비»에서 왔습니다. 떨어지는 식의 답을 1~4번으로 고릅니다. 60초.\n\n가장 게임답습니다. 개념이 아니라 계산 속도이고, 움직임과 짧은 식 생성기를 새로 만들어야 합니다.",
    shots: [
      {
        id: "d-1-play",
        file: "D1",
        title: "놀이 중",
        html: D1,
        ann: [
          "<b>맨 아래 방울이 과녁</b>입니다. 답은 1~4번(숫자 직접 입력 없음 — 여쭐 것 5).",
          "방울이 물에 닿으면 물이 한 칸 오릅니다. 다섯 칸이면 끝.",
          "놀이 중에는 아래 메뉴를 숨겼습니다(이 안만).",
        ],
      },
      {
        id: "d-2-wrong",
        file: "D2",
        title: "틀린 순간",
        html: D2,
        ann: [
          "틀리면 그 방울이 답을 보이며 떨어지고 물이 한 칸 오릅니다. <b>놀이는 멈추지 않습니다.</b>",
          "연속 정답은 0 이 됩니다.",
        ],
      },
      {
        id: "d-3-end",
        file: "D3",
        title: "한 판 끝",
        html: D3,
        ann: ["연산은 까닭 대신 답만 다시 봅니다."],
      },
    ],
  },
  {
    key: "E",
    name: "다음 줄 고르기",
    from: "타자 실험실(순서 맞추기)",
    why: "풀이의 다음 줄을 1~4번으로 고릅니다. 한 판 3문제. <b>원장님이 보신 «번호로 풀이 고르기»(단계별 풀이 엔진)를 그대로 씁니다</b> — 풀이 줄 · 오답 보기 · 까닭을 엔진이 계산으로 만듭니다. 지금 엔진은 일차방정식뿐이라 다른 단원은 풀이 줄 자료가 새로 필요합니다.",
    sticky:
      "E · 다음 줄 고르기\n\n«타자 실험실»(순서 맞추기)에서 왔습니다. 풀이의 다음 줄을 1~4번으로 고릅니다. 한 판 3문제.\n\n단계별 풀이 엔진을 그대로 씁니다. 지금은 일차방정식뿐입니다.",
    shots: [
      {
        id: "e-1-play",
        file: "E1",
        title: "놀이 중",
        html: E1,
        ann: [
          "<b>단계별 풀이 엔진이 만든 실제 문항</b>입니다(풀이 줄 · 오답 보기 · 까닭 모두).",
          "맞힌 줄은 위에 쌓입니다.",
        ],
      },
      {
        id: "e-2-wrong",
        file: "E2",
        title: "틀린 순간",
        html: E2,
        ann: [
          "틀린 보기마다 엔진이 가진 <b>까닭 한 줄</b>이 바로 나옵니다. 그 줄을 한 번 더 고릅니다.",
        ],
      },
      {
        id: "e-3-end",
        file: "E3",
        title: "한 판 끝",
        html: E3,
        ann: ["틀린 줄을 앞 줄 · 내 답 · 정답 · 까닭으로 다시 봅니다."],
      },
    ],
  },
];
const LOBBY = {
  id: "lobby",
  file: "Main",
  title: "오락실 · 들어가는 곳",
  html: lobby,
  ann: [
    "<b>고르신 게임만</b> 이 목록에 섭니다(다섯을 다 넣자는 그림이 아닙니다).",
    "초록 줄은 «오늘 학습을 마친 뒤 열림»으로 그린 것입니다 — 여쭐 것 2.",
    "그림 칸은 빈 틀입니다. 게임 그림은 Hi-fi 에서 Codex 로 만듭니다.",
  ],
};

/** PC 화면 — 같은 안, 같은 세 장면 */
const PC_LOBBY = {
  id: "pc-lobby",
  file: "PcLobby",
  title: "오락실 · 들어가는 곳",
  html: PcLobby,
  bg: T.shell,
  ann: [
    "위 띠와 탭 줄(탐험 · 도감)은 지금 PC 화면 그대로입니다. «오락실»을 이 탭 줄에 둘지, 탐험 홈의 카드로 둘지는 여쭐 것 3.",
    "게임 카드는 한 줄에 섭니다 — 고르신 게임 수만큼.",
    "그림 칸은 빈 틀입니다(Hi-fi 에서 Codex).",
  ],
};
const PC_GAMES = {
  A: {
    sticky:
      "A · 참·거짓 가리기 (PC)\n\n지금 PC 문제 화면의 틀 그대로입니다. 카드 한 장이 폭을 다 쓰고, 숫자 키 1 · 2 로 고르고, 엔터로 넘어갑니다.",
    shots: [
      {
        id: "pc-a-1-play",
        file: "PcA1",
        title: "놀이 중",
        html: PcA1,
        ann: [
          "<b>지금 PC 문제 화면의 틀 그대로</b>입니다 — 문제를 푸는 동안 탭 줄이 숨고, 카드 한 장이 폭을 다 쓰며, 보기 번호는 자판 키 모양입니다.",
          "더한 것은 폰과 같이 «연속 시간» 띠 한 줄뿐입니다. 숫자 키 1 · 2 로 고릅니다.",
        ],
      },
      {
        id: "pc-a-2-wrong",
        file: "PcA2",
        title: "틀린 순간",
        html: PcA2,
        ann: [
          "까닭 한 줄 아래, 넘어가는 단추는 오른쪽 아래에 둡니다. <b>엔터로도 넘어갑니다</b>(D-145).",
        ],
      },
      {
        id: "pc-a-3-end",
        file: "PcA3",
        title: "한 판 끝",
        html: PcA3,
        ann: [
          "<b>지금 PC 요약 화면의 틀</b>(큰 흰 카드 · 큰 제목 · 큰 숫자)에 담았습니다. «틀린 것»은 두 칸으로 섭니다. 내용은 폰과 같습니다.",
        ],
      },
    ],
  },
  B: {
    sticky:
      "B · 초성 빈칸 (PC)\n\n키보드로 바로 씁니다. 화면 자판이 없어 문장이 크게 섭니다. 엔터로 확인합니다.",
    shots: [
      {
        id: "pc-b-1-play",
        file: "PcB1",
        title: "놀이 중",
        html: PcB1,
        ann: [
          "<b>키보드로 바로 씁니다</b> — 화면 자판이 없어 문장이 크게 섭니다. 엔터로 확인합니다.",
          "채점 규칙(띄어쓰기 · 같은 뜻의 다른 낱말)은 폰과 같이 구현 전에 정합니다.",
        ],
      },
      {
        id: "pc-b-2-wrong",
        file: "PcB2",
        title: "틀린 순간",
        html: PcB2,
        ann: ["내가 쓴 답과 맞는 낱말을 나란히 보입니다."],
      },
      {
        id: "pc-b-3-end",
        file: "PcB3",
        title: "한 판 끝",
        html: PcB3,
        ann: ["내용은 폰과 같습니다."],
      },
    ],
  },
  C: {
    sticky:
      "C · 복습판 뒤집기 (PC)\n\n판과 문제를 나란히 둡니다. 칸을 누르면 오른쪽에 문제가 열리고, 판으로 돌아가는 걸음이 없습니다. 판은 폰과 같은 3칸 × 4줄입니다.",
    shots: [
      {
        id: "pc-c-1-play",
        file: "PcC1",
        title: "놀이 중 · 판과 문제",
        html: PcC1,
        ann: [
          "PC 는 <b>판과 문제를 나란히</b> 둡니다. 칸을 누르면 오른쪽에 문제가 열리고, 판으로 돌아가는 걸음이 없습니다.",
          "판은 폰과 같은 3칸 × 4줄입니다 — «줄 완성»의 뜻이 기기마다 달라지지 않게.",
          "이 문항은 그림용으로 지은 예시입니다.",
        ],
      },
      {
        id: "pc-c-2-wrong",
        file: "PcC2",
        title: "틀린 순간",
        html: PcC2,
        ann: [
          "틀린 순간에도 판이 보입니다. 첫 답이 틀리면 «한 번 더 → 풀이»(지금 복습의 규칙).",
        ],
      },
      {
        id: "pc-c-3-end",
        file: "PcC3",
        title: "한 판 끝",
        html: PcC3,
        ann: [
          "내용은 폰과 같습니다. 이 판의 답을 복습 기록으로 저장할지는 여쭐 것 6.",
        ],
      },
    ],
  },
  D: {
    sticky:
      "D · 연산 산성비 (PC)\n\n하늘이 폭을 다 쓰고 보기 넷이 한 줄로 섭니다(숫자 키 1~4). PC 는 답을 직접 치는 쪽도 자연스럽습니다 — 여쭐 것 5.",
    shots: [
      {
        id: "pc-d-1-play",
        file: "PcD1",
        title: "놀이 중",
        html: PcD1,
        ann: [
          "하늘이 폭을 다 쓰고 <b>보기 넷이 한 줄</b>로 섭니다(숫자 키 1~4 와 같은 차례).",
          "PC 는 키보드가 있어 <b>답을 직접 치는 쪽</b>도 자연스럽습니다 — 그때는 보기 줄 자리에 답 칸 하나가 섭니다(여쭐 것 5).",
        ],
      },
      {
        id: "pc-d-2-wrong",
        file: "PcD2",
        title: "틀린 순간",
        html: PcD2,
        ann: [
          "틀린 방울이 답을 보이며 떨어지고 물이 한 칸 오릅니다. 놀이는 멈추지 않습니다.",
        ],
      },
      {
        id: "pc-d-3-end",
        file: "PcD3",
        title: "한 판 끝",
        html: PcD3,
        ann: ["내용은 폰과 같습니다."],
      },
    ],
  },
  E: {
    sticky:
      "E · 다음 줄 고르기 (PC)\n\n단계별 풀이의 PC 화면처럼 풀이 판(왼쪽)과 물음(오른쪽)으로 나눕니다. Hi-fi 에서는 그 화면의 칠판 모양을 따릅니다.",
    shots: [
      {
        id: "pc-e-1-play",
        file: "PcE1",
        title: "놀이 중",
        html: PcE1,
        ann: [
          "지금 단계별 풀이의 PC 화면처럼 <b>풀이 판(왼쪽)과 물음(오른쪽)</b>으로 나눕니다. 보기는 세로로 쌓입니다.",
          "Hi-fi 에서는 그 화면의 칠판 · 화이트보드 모양을 따릅니다.",
        ],
      },
      {
        id: "pc-e-2-wrong",
        file: "PcE2",
        title: "틀린 순간",
        html: PcE2,
        ann: [
          "틀린 보기 아래에 엔진이 가진 까닭 한 줄. 풀이 판은 그대로 보입니다.",
        ],
      },
      {
        id: "pc-e-3-end",
        file: "PcE3",
        title: "한 판 끝",
        html: PcE3,
        ann: ["내용은 폰과 같습니다."],
      },
    ],
  },
};

/* ══ ① 저장소 시안 HTML ═════════════════════════════════════════════════ */
const figure = (shot, label) => `
<figure class="shot" id="${shot.id}">
  <figcaption><span>${label}</span></figcaption>
  <div class="phone">${shot.html()}</div>
  <ul class="ann">${shot.ann.map((a) => `<li>${a}</li>`).join("")}</ul>
</figure>`;

const pcFigure = (shot, label) => `
<figure class="shot pc" id="${shot.id}">
  <figcaption><span>${label}</span></figcaption>
  <div class="pcframe">${shot.html()}</div>
  <ul class="ann">${shot.ann.map((a) => `<li>${a}</li>`).join("")}</ul>
</figure>`;

const doc = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>수학 오락실 Wire — 게임 다섯 안 (2026-12-11)</title>
<style>
@font-face{font-family:Pretendard;src:url('../../../public/fonts/PretendardVariable.woff2') format('woff2');font-weight:100 900;font-display:swap}
:root{--ink:${T.ink};--muted:${T.muted};--accent:${T.accent};--track:${T.track};--warn:${T.warn};--warn-bg:${T.warnBg}}
*{box-sizing:border-box}
body{margin:0;background:#e3e7ee;color:var(--ink);font-family:${FONT};font-size:14px;line-height:1.6;word-break:keep-all}
h1,h2,h3,p,ol,ul{margin:0}
button{font:inherit;color:inherit}
button:not(:disabled){cursor:pointer}
.doc{padding:30px 40px 6px}
.doc h1{font-size:24px;line-height:1.35}
.doc .sub{color:var(--muted);margin-top:4px;max-width:1180px}
.exmark{display:inline-block;padding:1px 8px;border-radius:6px;background:var(--warn-bg);color:var(--warn);font-size:12px;font-weight:700;vertical-align:2px}
.block{background:#fff;border:1px solid var(--track);border-radius:14px;margin:18px 40px;padding:24px 28px;width:1320px}
.block h2{font-size:19px;margin-bottom:10px}
.block h3{font-size:15px;margin:18px 0 6px}
.block p,.block li{font-size:14px}
.block ul,.block ol{padding-left:20px}
.block li{margin:3px 0}
.block .muted{color:var(--muted)}
.tbl{border-collapse:collapse;width:100%;font-size:13.5px}
.tbl th,.tbl td{border-bottom:1px solid var(--track);padding:7px 9px;text-align:left;vertical-align:top}
.tbl thead th{color:var(--muted);font-weight:700;background:#fafbfd}
.vtag{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:8px;background:var(--accent);color:#fff;font-weight:800;font-size:14px;margin-right:8px;vertical-align:-1px}
.ask li{margin:6px 0}
.variant{background:#fff;border:1px solid var(--track);border-radius:14px;margin:26px 40px;padding:24px 28px;width:1320px}
.variant > header h2{font-size:20px}
.variant > header h2 small{font-weight:400;color:var(--muted);font-size:14px;margin-left:8px}
.variant > header .why{color:var(--muted);margin-top:6px;max-width:1180px}
.variant > header .why b{color:var(--ink)}
.row{display:flex;gap:30px;align-items:flex-start;margin-top:22px}
figure.shot{margin:0;width:max-content}
figure.shot figcaption{font-size:13.5px;font-weight:700;margin-bottom:8px}
.ann{width:390px;margin:10px 0 0;padding-left:18px;color:var(--muted);font-size:12.5px;line-height:1.55}
.ann li{margin:2px 0}
.ann b{color:var(--ink)}
.phone{box-sizing:content-box;width:390px;height:844px;border:1px solid #aab4c3;border-radius:24px;overflow:hidden;box-shadow:0 3px 14px rgba(20,36,61,.14)}
.pcframe{box-sizing:content-box;width:${PC.w}px;height:${PC.h}px;border:1px solid #aab4c3;border-radius:12px;overflow:hidden;box-shadow:0 3px 14px rgba(20,36,61,.14)}
.variant.pcv{width:max-content}
.pcv figure.shot{margin-top:22px}
.pcv .ann{width:${PC.w}px;columns:2;column-gap:36px}
.pcv .ann li{break-inside:avoid}
.block h2 small{font-weight:400;color:var(--muted);font-size:14px;margin-left:8px}
.side{display:flex;gap:30px;align-items:flex-start}
.side .txt{max-width:820px}
</style>
</head>
<body>
<div class="doc">
  <h1>수학 오락실 Wire — 게임 다섯 안 <span class="exmark">이름 · 기록 수치는 예시</span></h1>
  <p class="sub">한컴타자 오락실의 게임을 수학 SRS 에 옮기면 어떤 화면이 되는지 다섯 안으로 그렸습니다(D-07 Wire). 폰 390 × 844 · PC 1280 × 800. 안마다 ① 놀이 중 ② 틀린 순간 ③ 한 판 끝. 2026-12-11.</p>
</div>

<section class="block" id="notes">
  <h2>먼저 읽을 것</h2>
  <h3>틀과 색</h3>
  <ul>
    <li>지금 학생 화면의 부품 그대로입니다 — 위 띠, «학습 홈» 자리, 진행 띠, 문제 카드, 번호 고르기 단추(1~4), 아래 메뉴. 색은 <code>globals.css</code> 의 <code>--learn-*</code> 값입니다.</li>
    <li>문장은 개념 백지 은행(초5 1-2 약수와 배수)의 실제 문장이고, E안의 문항은 단계별 풀이 엔진이 만든 실제 문항입니다. C안 둘째 화면의 문항과 D안의 식, 학생 이름 · 기록 수치는 그림용 예시입니다.</li>
    <li>게임 그림(오락실 목록의 그림 칸 · 산성비의 하늘과 방울 · 판의 칸 그림)은 그리지 않았습니다. 빈 틀과 단순한 칸으로만 두었고, Hi-fi 에서 Codex 로 만듭니다.</li>
  </ul>
  <h3>다섯 안에 똑같이 둔 규칙(제안)</h3>
  <ol>
    <li><b>입력은 번호 고르기(1~4)</b>가 기본입니다. B안만 한글 낱말을 칩니다(«오늘의 기억»의 빈칸 쓰기와 같은 입력).</li>
    <li><b>시간이 지나도 문제는 사라지지 않습니다.</b> 확정된 연속 정답 규칙 그대로입니다 — 제때 맞히면 +1 · 늦게 맞히면 그대로 · 틀리면 0. 시간 제한이 있는 것은 연산인 D안뿐입니다.</li>
    <li><b>틀린 순간에는 까닭 한 줄만</b>(은행 · 엔진에 이미 적혀 있는 줄), 판이 끝나면 틀린 것만 모아 다시 봅니다. 처음 배우는 설명과 까닭을 글로 쓰는 일은 게임에 넣지 않습니다.</li>
    <li><b>게임 결과는 장기 복습 일정을 바꾸지 않습니다</b>(C안은 예외 — 복습 그 자체). 틀린 것만 «다시 볼 것»으로 넘깁니다.</li>
    <li>기록은 내 기록만 보입니다.</li>
  </ol>
</section>

<section class="block" id="lobby-block">
  <h2>맨 앞 · 오락실 목록</h2>
  <div class="side">
    ${figure(LOBBY, "오락실 · 들어가는 곳")}
    <div class="txt">
      <p>탐험 홈의 카드 한 장에서 들어오는 화면입니다. 고르신 게임이 이 목록에 섭니다.</p>
      <h3>그림 자리 목록 (Hi-fi 에서 Codex 로)</h3>
      <ul>
        <li>오락실 목록의 게임 그림 — 고르신 게임 수만큼</li>
        <li>D안: 하늘 바탕 · 방울 · 물</li>
        <li>C안: 칸의 앞면 · 뒷면</li>
        <li>한 판 끝의 기록 그림(새 최고 기록일 때)</li>
      </ul>
    </div>
  </div>
</section>

${GAMES.map(
  (g) => `
<section class="variant" id="variant-${g.key.toLowerCase()}">
  <header>
    <h2><span class="vtag">${g.key}</span>${g.name}<small>한컴타자 «${g.from}»에서</small></h2>
    <p class="why">${g.why}</p>
  </header>
  <div class="row">${g.shots.map((s, i) => figure(s, `${g.key}-${i + 1} · ${s.title}`)).join("")}</div>
</section>`,
).join("")}

<section class="block" id="pc-notes">
  <h2>PC 화면<small>1280 × 800</small></h2>
  <p>같은 다섯 안을 PC 폭으로 그렸습니다. 틀은 지금 학생 PC 화면(탐험 홈 · 문제 화면 · 단계별 풀이)을 1280 폭으로 띄워 잰 값입니다.</p>
  <h3>폰과 달라지는 것</h3>
  <ul>
    <li><b>틀</b> — 문제를 푸는 동안에는 위 탭 줄(탐험 · 도감)이 숨고, 문제 카드 한 장이 폭을 다 씁니다. 보기 번호는 자판 키 모양입니다(지금 PC 화면 그대로).</li>
    <li><b>키보드</b> — 숫자 키 1~4 로 고르고 엔터로 넘어갑니다(D-145). B안은 키보드로 바로 써서 화면 자판이 없습니다.</li>
    <li><b>나란히 두기</b> — C안은 판과 문제를, E안은 풀이 판과 물음을 한 화면에 나란히 둡니다. 한 판 끝은 지금 PC 요약 화면처럼 큰 카드 한 장에 담고 «틀린 것»을 두 칸으로 둡니다.</li>
    <li>D안은 하늘이 폭을 다 쓰고 보기 넷이 한 줄로 섭니다.</li>
  </ul>
  <p class="muted" style="margin-top:8px">문장 · 문항 · 예시 표시는 폰 화면과 같습니다.</p>
</section>

<section class="variant pcv" id="pc-lobby-block">
  <header><h2>PC · 오락실 목록</h2></header>
  ${pcFigure(PC_LOBBY, "PC · 오락실 · 들어가는 곳")}
</section>

${GAMES.map(
  (g) => `
<section class="variant pcv" id="pc-variant-${g.key.toLowerCase()}">
  <header>
    <h2><span class="vtag">${g.key}</span>${g.name}<small>PC 화면</small></h2>
  </header>
  ${PC_GAMES[g.key].shots.map((s, i) => pcFigure(s, `PC · ${g.key}-${i + 1} · ${s.title}`)).join("")}
</section>`,
).join("")}

<section class="block" id="compare">
  <h2>안끼리 다른 것</h2>
  <table class="tbl">
    <thead><tr><th>안</th><th>묻는 것</th><th>재료 (2026-12-11 센 값)</th><th>입력</th><th>한 판</th><th>장기 복습 일정</th><th>새로 만들 것</th></tr></thead>
    <tbody>
      <tr><td><b>A 참·거짓 가리기</b></td><td>개념 문장이 맞는가</td><td>○× 6,957문장 — 전부 까닭 한 줄</td><td>번호 1 · 2</td><td>10문장</td><td>안 바꿈(찍어도 절반)</td><td>화면뿐 — 재료 그대로</td></tr>
      <tr><td><b>B 초성 빈칸</b></td><td>핵심 낱말을 꺼내 쓰기</td><td>빈칸 핵심어 12,420 중 한글 낱말 8,448</td><td>한글 타자</td><td>10낱말</td><td>안 바꿈(초성이 힌트)</td><td>초성 뽑기 · 채점 규칙</td></tr>
      <tr><td><b>C 복습판 뒤집기</b></td><td>오늘 복습 문항 전부</td><td>오늘 복습에 나올 문항 그대로</td><td>번호 1~4</td><td>12칸</td><td>복습 그 자체 — 한 번만 저장</td><td>판 화면 · 차례를 학생이 고르는 것의 합의</td></tr>
      <tr><td><b>D 연산 산성비</b></td><td>짧은 계산의 속도</td><td>짧은 식은 새로 — 지금 빠른 문항 19모양은 중1 일차방정식</td><td>번호 1~4</td><td>60초</td><td>안 바꿈</td><td>떨어지는 움직임 · 짧은 식 생성기</td></tr>
      <tr><td><b>E 다음 줄 고르기</b></td><td>풀이의 다음 줄</td><td>단계별 풀이 엔진 — 지금은 일차방정식</td><td>번호 1~4</td><td>3문제</td><td>안 바꿈</td><td>화면뿐(엔진 있음) · 다른 단원은 풀이 줄 자료</td></tr>
    </tbody>
  </table>
  <h3>추천</h3>
  <p><b>A 를 첫 게임으로, E 를 둘째로.</b> A 는 재료가 가장 많고 만들 것이 가장 적으며, E 는 이미 있는 엔진을 그대로 씁니다. B 는 효과는 가장 크지만 채점 규칙을 먼저 정해야 합니다. C 는 «복습을 게임처럼»에 가장 가깝지만 복습의 차례와 기록을 건드리므로 따로 결정할 일입니다. D 는 만들 것이 가장 많고 개념이 아닌 연산입니다.</p>
  <h3>여쭐 것</h3>
  <ol class="ask">
    <li><b>어느 게임을 Hi-fi 로 가져갈까요.</b> 여럿을 고르셔도 됩니다. <span class="muted">2026-12-11 원장님: 다섯 다 괜찮아 보인다 — 모두 가져갈지, 먼저 만들 것만 고를지.</span></li>
    <li><b>오락실이 열리는 때</b> — 늘 열어 둘지 · 오늘 학습을 마친 뒤에만 열지(그림은 뒤쪽).</li>
    <li><b>들어가는 자리</b> — 탐험 홈의 카드 한 장(그림) · 메뉴에 «오락실» 탭(폰은 아래 메뉴, PC 는 위 탭 줄).</li>
    <li><b>기록</b> — 내 기록만(그림) · 반 순위도.</li>
    <li><b>D안의 입력</b> — 번호 고르기(그림) · 숫자판으로 직접 치기. 직접 치는 쪽이 원래 산성비에 가깝지만 «폰은 4지선다 · 번호 키»(D-141 · D-145)와 단계별 풀이의 «숫자 입력칸은 쓰지 않는다»와 부딪힙니다. PC 는 키보드가 있어 직접 치는 쪽이 자연스럽습니다 — 기기마다 달리 둘 수도 있습니다.</li>
    <li><b>C안의 자리</b> — 복습 자체에 판을 입힐지 · 복습과 따로 도는 연습판으로 둘지.</li>
  </ol>
</section>
</body>
</html>
`;
mkdirSync(dirname(DOC_OUT), { recursive: true });
writeFileSync(DOC_OUT, doc);

/* ══ ② 캔버스 아트보드 ══════════════════════════════════════════════════ */
const artboard = (title, body, w = 390, h = 844, bg = "") => `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
${FONT_URL ? "" : `<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600;700;800&display=swap" rel="stylesheet">\n`}<style>
${FONT_URL ? `@font-face{font-family:Pretendard;src:url('${FONT_URL}') format('woff2');font-weight:100 900;font-display:swap}\n` : ""}body{margin:0${bg ? `;background:${bg}` : ""}}
button{cursor:pointer}
</style>
</helmet>
${body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${w},"height":${h}}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`;
mkdirSync(CANVAS_OUT, { recursive: true });
const COL = { lobby: 0, A: 630, B: 1100, C: 1570, D: 2040, E: 2510 };
const ROW = [0, 964, 1928];
const boards = {};
const order = [];
const put = (file, title, x, y, html) => {
  const path = `${file}.dc.html`;
  writeFileSync(join(CANVAS_OUT, path), artboard(title, html));
  boards[path] = { x, y, w: 390, h: 844, title };
  order.push(path);
};
/** PC 아트보드 — 둘째 쪽. 폭 1280 으로 서고, 열어 보면 창을 채운다 */
const PCX = [0, 1400, 2800];
const PCY = { lobby: 0, A: 1100, B: 2100, C: 3100, D: 4100, E: 5100 };
const putPc = (shot, title, x, y) => {
  const path = `${shot.file}.dc.html`;
  writeFileSync(
    join(CANVAS_OUT, path),
    artboard(title, shot.html(), PC.w, PC.h, shot.bg ?? T.bg),
  );
  boards[path] = { x, y, w: PC.w, h: PC.h, title, expand: "fill", page: "pc" };
  order.push(path);
};
put(LOBBY.file, "오락실 · 들어가는 곳", COL.lobby, ROW[0], LOBBY.html());
for (const g of GAMES)
  g.shots.forEach((s, i) =>
    put(
      s.file,
      `${g.key} · ${g.name} — ${s.title}`,
      COL[g.key],
      ROW[i],
      s.html(),
    ),
  );

putPc(PC_LOBBY, "PC · 오락실 · 들어가는 곳", PCX[0], PCY.lobby);
for (const g of GAMES)
  PC_GAMES[g.key].shots.forEach((s, i) =>
    putPc(s, `PC · ${g.key} · ${g.name} — ${s.title}`, PCX[i], PCY[g.key]),
  );

const notes = {
  title: {
    x: 0,
    y: -900,
    kind: "title1",
    maxW: 2900,
    text: "수학 오락실 Wire — 게임 다섯 안 (2026-12-11)",
  },
  lobby: {
    x: COL.lobby,
    y: -560,
    w: 390,
    fill: "gray",
    text: "오락실 · 들어가는 곳\n\n고르신 게임만 이 목록에 섭니다. 탐험 홈의 카드 한 장에서 들어옵니다.\n\n언제 열지와 순위를 둘지는 아래 «여쭐 것»에 있습니다.",
  },
  common: {
    x: COL.lobby,
    y: ROW[1],
    w: 390,
    fill: "orange",
    text: "다섯 안에 똑같이 둔 규칙(제안)\n\n· 입력은 번호 고르기(1~4). B안만 한글을 칩니다.\n· 시간이 지나도 문제는 남습니다. 연속 정답만 안 늘어납니다. 시간 제한은 D안뿐.\n· 틀린 순간에는 까닭 한 줄만, 판이 끝나면 틀린 것만 모아 다시 봅니다.\n· 게임 결과는 장기 복습 일정을 바꾸지 않습니다. C안만 복습 그 자체입니다.\n\n문장은 개념 백지 은행(초5 약수와 배수), E안 문항은 단계별 풀이 엔진의 실제 것입니다. 이름 · 기록 수치 · C안 둘째 화면의 문항 · D안의 식은 예시입니다. 게임 그림은 빈 틀로 두었습니다(Hi-fi 에서 Codex).",
  },
  ask: {
    x: COL.lobby,
    y: ROW[2],
    w: 390,
    fill: "blue",
    text: "여쭐 것\n\n1. 어느 게임을 Hi-fi 로 가져갈까요(여럿 가능).\n2. 오락실은 늘 열어 둘까요, 오늘 학습을 마친 뒤에만 열까요.\n3. 들어가는 자리 — 탐험 홈의 카드 / 아래 메뉴의 탭.\n4. 기록 — 내 기록만 / 반 순위도.\n5. D안 입력 — 번호 고르기 / 숫자판으로 직접.\n6. C안 — 복습 자체에 입힐지 / 따로 도는 연습판으로 둘지.\n\n추천: A 를 첫 게임으로, E 를 둘째로.",
  },
  row1: { x: 2980, y: ROW[0], w: 250, fill: "blue", text: "첫 줄\n놀이 중" },
  row2: {
    x: 2980,
    y: ROW[1],
    w: 250,
    fill: "blue",
    text: "둘째 줄\n틀린 순간",
  },
  row3: {
    x: 2980,
    y: ROW[2],
    w: 250,
    fill: "blue",
    text: "셋째 줄\n한 판 끝 — 틀린 것만 까닭과 함께",
  },
};
for (const g of GAMES)
  notes[`g${g.key}`] = {
    x: COL[g.key],
    y: -560,
    w: 390,
    fill: "gray",
    text: g.sticky,
  };
/* 폰 쪽에서 PC 쪽을 가리키는 쪽지, 그리고 PC 쪽의 쪽지들 */
notes.toPc = {
  x: 2980,
  y: -560,
  w: 250,
  fill: "orange",
  text: "PC 화면\n\n같은 다섯 안의 PC 화면(1280 × 800)은 «PC 1280» 쪽에 있습니다.",
};
Object.assign(notes, {
  pcTitle: {
    page: "pc",
    x: 0,
    y: -300,
    kind: "title1",
    maxW: 2900,
    text: "수학 오락실 Wire — PC 화면 1280 × 800 (2026-12-11)",
  },
  pcLobby: {
    page: "pc",
    x: 1400,
    y: 0,
    w: 390,
    fill: "gray",
    text: "오락실 · 들어가는 곳 (PC)\n\n위 띠와 탭 줄(탐험 · 도감)은 지금 PC 화면 그대로입니다. 게임 카드는 한 줄에 섭니다 — 고르신 게임 수만큼.",
  },
  pcCommon: {
    page: "pc",
    x: 1960,
    y: 0,
    w: 390,
    fill: "orange",
    text: "PC 에서 달라지는 것\n\n· 문제를 푸는 동안 탭 줄이 숨고, 카드 한 장이 폭을 다 씁니다(지금 PC 화면에서 잰 값).\n· 숫자 키 1~4 로 고르고 엔터로 넘어갑니다. B안은 키보드로 바로 씁니다.\n· C안은 판과 문제를, E안은 풀이 판과 물음을 나란히 둡니다.\n· 한 판 끝은 지금 PC 요약 화면처럼 큰 카드 한 장에 담고, 틀린 것을 두 칸으로 둡니다.\n\n문장 · 문항 · 예시 표시는 폰 화면과 같습니다.",
  },
  pcAsk: {
    page: "pc",
    x: 2520,
    y: 0,
    w: 390,
    fill: "blue",
    text: "여쭐 것\n\n1. 다섯 안을 모두 Hi-fi 로 가져갈까요, 먼저 만들 것만 고를까요.\n2. 오락실은 늘 열어 둘까요, 오늘 학습을 마친 뒤에만 열까요.\n3. 들어가는 자리 — 탐험 홈의 카드 / «오락실» 탭(PC 는 위 탭 줄, 폰은 아래 메뉴).\n4. 기록 — 내 기록만 / 반 순위도.\n5. D안 입력 — 번호 고르기 / 직접 치기(PC 는 키보드, 폰은 숫자판).\n6. C안 — 복습 자체에 입힐지 / 따로 도는 연습판으로 둘지.",
  },
});
for (const g of GAMES)
  notes[`pcg${g.key}`] = {
    page: "pc",
    x: -620,
    y: PCY[g.key],
    w: 390,
    fill: "gray",
    text: PC_GAMES[g.key].sticky,
  };

let index = {
  v: 3,
  createdOnFiles: { v: 1, at: "2026-12-10T19:28:00Z" },
  title: "수학 오락실 Wire — 게임 다섯 안",
  launch: { view: "canvas" },
  pages: [
    { id: "phone", name: "폰 390" },
    { id: "pc", name: "PC 1280" },
  ],
  boards,
  order,
  notes,
  designSystems: [],
};
if (MERGE) {
  // 살아 있는 색인이 이긴다 — 이미 있는 것의 자리 · 글은 그대로, 없는 것만 더한다
  const live = JSON.parse(readFileSync(MERGE, "utf8"));
  index = {
    ...index,
    ...live,
    pages: live.pages?.length ? live.pages : index.pages,
    boards: { ...boards, ...live.boards },
    notes: { ...notes, ...live.notes },
    order: [...live.order, ...order.filter((f) => !live.order.includes(f))],
  };
}
writeFileSync(join(CANVAS_OUT, "canvas.json"), JSON.stringify(index, null, 1));
console.log(`시안 HTML: ${DOC_OUT}`);
console.log(
  `캔버스: ${CANVAS_OUT} — 아트보드 ${order.length}장 · 글꼴 ${FONT_URL || "Noto Sans KR(구글)"}${MERGE ? " · 살아 있는 색인에 더함" : ""}`,
);
