/**
 * 수학 오락실 Wire — 게임 다섯 안 (2026-12-11)
 * 한 원천에서 둘을 만든다: ① 저장소 시안 HTML ② 캔버스 아트보드(.dc.html) + canvas.json
 *   node scripts/design/build-math-arcade-wire.mjs [--canvas=<폴더>] [--font=<캔버스에 올린 글꼴 주소>]
 * ① 은 docs/design/mockups/math-arcade-wire-20261211.html 에 쓴다. 캡처와 넘침 검사는
 *    capture-math-arcade-wire.mjs.
 * ② 는 <폴더>/project 에 쓴다(기본 .qa-artifacts/math-arcade-wire/canvas — 저장소에 안 든다).
 *    --font 가 없으면 아트보드는 구글 Noto Sans KR 로 선다. 캔버스에는 앱 글꼴
 *    (public/fonts/PretendardVariable.woff2)을 올리고 받은 주소를 넘긴다.
 * 화면 조각은 전부 인라인 스타일이다(캔버스의 속성 패널이 인라인 스타일을 고친다).
 */
import { mkdirSync, writeFileSync } from "node:fs";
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
/** 번호 고르기 단추 — elementary-practice.module.css .answerChoice · .choiceNumber */
const choice = (n, label, state = "base", tag = "", minH = 72) =>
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
      el(
        "span",
        {
          display: "grid",
          "place-items": "center",
          flex: "0 0 24px",
          width: "24px",
          height: "24px",
          "border-radius": "50%",
          background: state === "base" ? T.neutral : "#fff",
          color:
            state === "base" ? T.muted : state === "ok" ? T.okInk : T.noInk,
          "font-size": "12px",
        },
        String(n),
      ),
      el("span", { "min-width": "0" }, label),
      tag
        ? el(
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
          )
        : "",
    ],
    { type: "button" },
  );
const choices = (kids) =>
  el(
    "div",
    {
      display: "grid",
      "grid-template-columns": "repeat(2, minmax(0, 1fr))",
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
const statement = (text, minH = 112) =>
  el(
    "p",
    {
      margin: "0 0 14px",
      "min-height": `${minH}px`,
      "font-size": "22px",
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
const A3 = () =>
  root([
    topBar(),
    content([
      subHeader("오락실", "초5 · 약수와 배수"),
      scoreCard("참·거짓 가리기 · 한 판 끝", "8 / 10", "문장", [
        "최고 연속 5문제",
        "2분 08초",
        `내 최고 9 / 10 ${ex()}`,
      ]),
      reviewList("틀린 2문장 — 까닭과 함께", [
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
      twoButtons("틀린 것만 다시", "한 판 더"),
      note("틀린 문장은 «오늘의 기억»에서 다시 써 봐요."),
    ]),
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
const sentence = (html, minH = 0) =>
  el(
    "p",
    {
      margin: "0 0 12px",
      "min-height": minH ? `${minH}px` : undefined,
      "font-size": "19px",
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
              "분수",
            ),
            el("span", { color: T.muted, "font-size": "12px" }, "초성 ㅂㅅ"),
          ],
        ),
        whyBox("맞는 낱말", "배수 — 위 문장을 한 번 읽고 넘어가요."),
        el("div", { "margin-top": "12px" }, primary("다음 낱말", true)),
      ]),
    ]),
    bottomNav(),
  ]);
const B3 = () =>
  root([
    topBar(),
    content([
      subHeader("오락실", "초5 · 약수와 배수"),
      scoreCard("초성 빈칸 · 한 판 끝", "8 / 10", "낱말", [
        "최고 연속 4문제",
        "3분 12초",
        `내 최고 8 / 10 ${ex()}`,
      ]),
      reviewList("틀린 2낱말 — 문장과 함께", [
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
      twoButtons("틀린 것만 다시", "한 판 더"),
      note("틀린 낱말은 «오늘의 기억»에서 다시 써 봐요."),
    ]),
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
const tile = (n, term, state) =>
  el(
    "button",
    {
      display: "flex",
      "flex-direction": "column",
      "justify-content": "space-between",
      "align-items": "stretch",
      "box-sizing": "border-box",
      "min-width": "0",
      height: "92px",
      padding: "8px 9px",
      "border-radius": "10px",
      "font-family": "inherit",
      "text-align": "left",
      ...TILE[state],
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
              : "",
        ],
      ),
      el(
        "span",
        { "font-size": "13px", "font-weight": "700", "line-height": "1.35" },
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
const C1 = () =>
  root([
    topBar(),
    content([
      subHeader("그만하기", "초5 · 약수와 배수"),
      hud("복습판 뒤집기", "", `${strong("5")} / 12칸`),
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
      ]),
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
const C3 = () =>
  root([
    topBar(),
    content([
      subHeader("오락실", "초5 · 약수와 배수"),
      scoreCard(
        "복습판 뒤집기 · 한 판 끝",
        "12 / 12",
        "칸",
        ["한 번에 10칸", "줄 완성 4줄", `어제의 나 11칸 ${ex()}`],
        mini(
          TILES.map((_, i) => (i === 4 || i === 5 ? "again" : "line")),
          { cols: 3, w: 30, h: 20, gap: 4 },
        ),
      ),
      reviewList("다시 본 2칸 — 풀이와 함께", [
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
      twoButtons("다시 본 칸만 한 번 더", "오락실로"),
      note("오늘 복습 12문항을 이 판으로 마쳤어요."),
    ]),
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
const drop = (text, left, top, state = "base") =>
  el(
    "div",
    {
      position: "absolute",
      left: `${left}px`,
      top: `${top}px`,
      padding: "7px 14px",
      "border-radius": "999px",
      "font-weight": "700",
      "white-space": "nowrap",
      ...DROP[state],
    },
    text,
  );
const sky = (drops, water, height = 372) =>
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
          height: `${water * 15 + 8}px`,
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
const D3 = () =>
  root([
    topBar(),
    content([
      subHeader("오락실", "초5 · 약수와 배수"),
      scoreCard("연산 산성비 · 60초 끝", "23", "방울", [
        "최고 연속 9문제",
        "틀림 3 · 놓침 1",
        `내 최고 21방울 ${ex()}`,
      ]),
      reviewList("틀리거나 놓친 식 4개 — 답과 함께", [
        calcRow("4와 6의 최소공배수 = 12", "내 답 24"),
        calcRow("56 ÷ 7 = 8", "내 답 7"),
        calcRow("9 × 6 = 54", "내 답 56"),
        calcRow("12와 18의 최대공약수 = 6", "놓침"),
      ]),
      twoButtons("틀린 식만 다시", "한 판 더"),
      note("연산은 까닭 대신 답만 다시 봐요."),
    ]),
    bottomNav(),
  ]);

/* ══ E · 다음 줄 고르기 ═════════════════════════════════════════════════ */
const lineRow = (n, body, state) =>
  el(
    "div",
    {
      display: "flex",
      "align-items": "center",
      gap: "10px",
      "box-sizing": "border-box",
      "min-height": "42px",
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
const solving = (now) =>
  el("div", { display: "grid", gap: "6px", "margin-bottom": "10px" }, [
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
          m("2x + 14 = 12", "19px"),
          el(
            "span",
            { color: T.muted, "font-size": "11.5px", "font-weight": "700" },
            "분배법칙",
          ),
        ],
      ),
      "done",
    ),
    lineRow(
      2,
      el(
        "span",
        { color: T.accentDeep, "font-size": "14px", "font-weight": "700" },
        now,
      ),
      "now",
    ),
    lineRow(
      3,
      el("span", { color: T.muted, "font-size": "13px" }, "아직"),
      "todo",
    ),
  ]);
const equationHead = () =>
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
      m("2(x + 7) = 12", "25px"),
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
const E3 = () =>
  root([
    topBar("김하늘 · 중1 A반"),
    content([
      subHeader("오락실", "중1 · 일차방정식"),
      scoreCard("다음 줄 고르기 · 한 판 끝", "8 / 9", "줄을 한 번에", [
        "끝까지 한 번에 2문제",
        "3분 05초",
        `내 최고 9 / 9줄 ${ex()}`,
      ]),
      reviewList("틀린 1줄 — 까닭과 함께", [
        [
          el(
            "div",
            { display: "flex", "align-items": "baseline", gap: "8px" },
            [
              el(
                "span",
                { color: T.muted, "font-size": "12px", "font-weight": "700" },
                "2번 문제",
              ),
              m("2(x + 7) = 12", "18px"),
            ],
          ),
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
      twoButtons("틀린 문제만 다시", "한 판 더"),
    ]),
    bottomNav(),
  ]);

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

/* ══ ① 저장소 시안 HTML ═════════════════════════════════════════════════ */
const figure = (shot, label) => `
<figure class="shot" id="${shot.id}">
  <figcaption><span>${label}</span></figcaption>
  <div class="phone">${shot.html()}</div>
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
.side{display:flex;gap:30px;align-items:flex-start}
.side .txt{max-width:820px}
</style>
</head>
<body>
<div class="doc">
  <h1>수학 오락실 Wire — 게임 다섯 안 <span class="exmark">이름 · 기록 수치는 예시</span></h1>
  <p class="sub">한컴타자 오락실의 게임을 수학 SRS 에 옮기면 어떤 화면이 되는지 다섯 안으로 그렸습니다(D-07 Wire). 학생 폰 화면 390 × 844. 안마다 ① 놀이 중 ② 틀린 순간 ③ 한 판 끝. 2026-12-11.</p>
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
    <li><b>어느 게임을 Hi-fi 로 가져갈까요.</b> 여럿을 고르셔도 됩니다.</li>
    <li><b>오락실이 열리는 때</b> — 늘 열어 둘지 · 오늘 학습을 마친 뒤에만 열지(그림은 뒤쪽).</li>
    <li><b>들어가는 자리</b> — 탐험 홈의 카드 한 장(그림) · 아래 메뉴에 «오락실» 탭.</li>
    <li><b>기록</b> — 내 기록만(그림) · 반 순위도.</li>
    <li><b>D안의 입력</b> — 번호 고르기(그림) · 숫자판으로 직접 치기. 직접 치는 쪽이 원래 산성비에 가깝지만 «폰은 4지선다 · 번호 키»(D-141 · D-145)와 단계별 풀이의 «숫자 입력칸은 쓰지 않는다»와 부딪힙니다.</li>
    <li><b>C안의 자리</b> — 복습 자체에 판을 입힐지 · 복습과 따로 도는 연습판으로 둘지.</li>
  </ol>
</section>
</body>
</html>
`;
mkdirSync(dirname(DOC_OUT), { recursive: true });
writeFileSync(DOC_OUT, doc);

/* ══ ② 캔버스 아트보드 ══════════════════════════════════════════════════ */
const artboard = (title, body) => `<!doctype html>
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
${FONT_URL ? `@font-face{font-family:Pretendard;src:url('${FONT_URL}') format('woff2');font-weight:100 900;font-display:swap}\n` : ""}body{margin:0}
button{cursor:pointer}
</style>
</helmet>
${body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":390,"height":844}}'>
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

writeFileSync(
  join(CANVAS_OUT, "canvas.json"),
  JSON.stringify(
    {
      v: 3,
      createdOnFiles: { v: 1, at: "2026-12-10T19:28:00Z" },
      title: "수학 오락실 Wire — 게임 다섯 안",
      launch: { view: "canvas" },
      pages: [],
      boards,
      order,
      notes,
      designSystems: [],
    },
    null,
    1,
  ),
);
console.log(`시안 HTML: ${DOC_OUT}`);
console.log(
  `캔버스: ${CANVAS_OUT} — 아트보드 ${order.length}장 · 글꼴 ${FONT_URL || "Noto Sans KR(구글)"}`,
);
