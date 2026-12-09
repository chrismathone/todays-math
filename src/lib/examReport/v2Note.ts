/**
 * 성적표 v2 — 원장님 한마디는 1쪽의 고정 칸(4줄)이다(원장님 2026-12-09 «공간을 놔두고 그것보다 초과되지 않도록 · 고정된 구성»).
 * 지면 · 입력 화면 · 서버(저장 · 확정 · 인쇄)가 이 한 판정을 같이 쓴다 — 화면만 막지 않는다.
 * 줄 수는 글자 폭을 더해 센다(글자 수로 세면 띄어쓰기 섞인 보통 문장이 칸 폭의 60% 에서 막혔다 — «칸을 비워 둔 채 막지 않는다»).
 * 폭은 Chromium · Pretendard 10pt 로 칸 안에서 잰 값(em)이고, 여유는 한 줄당 4% 만 둔다.
 * 표에 없는 글자는 넉넉히 2em(기호 글꼴의 글자는 1.5em)으로 센다.
 * 받는 글자는 **실은 글꼴(Pretendard ∪ 기호 부분 집합 `Report Symbols`)에 글리프가 있는 것뿐**이다 — 운영 PDF 의 Sparticuz Chromium 에는
 * 대체 글꼴이 없어(Open Sans 하나) 글리프가 없으면 □ 로 찍힌다. 그래서 한자처럼 글꼴에 없는 글자는 «찍을 수 없는 글자»다.
 * 글 기호(♥ ✔ ☺ ★ ♪ ☀ ⇒ ∠ ∴ …)는 받는다(원장님 2026-12-09). 컬러 이모지와 결합 부호 · 제어 문자는 거절한다.
 */

import { SYMBOL_WIDE_EM, noteGlyphFont } from "./v2NoteGlyphs";

/** 칸의 줄 수 — 10pt · 줄간 1.75. 칸 높이는 글 길이와 상관없이 이 줄 수만큼이다. */
export const V2_NOTE_MAX_LINES = 4;
/** 칸 안쪽 폭(em) — 180mm − 안쪽 여백 7.2mm − 테두리를 10pt 로 나눈 실측값 48.81 에서 4% 를 덜었다. */
export const V2_NOTE_LINE_EM = 48.81 * 0.96;
export const V2_NOTE_TOO_LONG = "한마디를 4줄 안으로 줄여 주세요.";
/** 막힌 글자를 짚는 문구의 머리 — 뒤에 «: 😀» 처럼 막힌 글자가 붙는다(`v2NoteCheck`). */
export const V2_NOTE_PICTOGRAPH = "한마디에는 컬러 이모지를 쓸 수 없습니다";
export const V2_NOTE_UNSUPPORTED =
  "한마디에 지면에 찍을 수 없는 글자가 있습니다";
/** 문구에 짚어 주는 막힌 글자 수 — 더 있으면 «외 N자». */
export const V2_NOTE_SHOWN_CHARS = 3;

/**
 * 글자 폭(em) — 2026-12-09 `/dev/exam-report-v2` 의 `.v2-note` 안에서 글자마다 50번 이어 잰 값.
 * 숫자는 지면의 `tabular-nums` 로 모두 같다. 표에 없는 글자(한자 · 가나 · 그리스 문자 등)는 2em 으로 본다 —
 * 받는 글자 전부(12만여 자)를 Chromium 에서 쟀을 때 2em 을 넘은 것은 `WIDE_EM` 의 몇 자뿐이었다(e2e 가 지킨다).
 */
const ASCII_EM: Record<string, number> = {
  " ": 0.2509,
  "!": 0.2568,
  '"': 0.3788,
  "#": 0.5995,
  $: 0.6073,
  "%": 0.8621,
  "&": 0.6092,
  "'": 0.2011,
  "(": 0.3407,
  ")": 0.3407,
  "*": 0.4706,
  "+": 0.6268,
  ",": 0.2539,
  "-": 0.4325,
  ".": 0.2539,
  "/": 0.3339,
  ":": 0.2539,
  ";": 0.2539,
  "<": 0.6268,
  "=": 0.6268,
  ">": 0.6268,
  "?": 0.4794,
  "@": 0.8797,
  A: 0.6454,
  B: 0.619,
  C: 0.6932,
  D: 0.6854,
  E: 0.5673,
  F: 0.5565,
  G: 0.7088,
  H: 0.7059,
  I: 0.2441,
  J: 0.5155,
  K: 0.621,
  L: 0.5331,
  M: 0.8523,
  N: 0.7176,
  O: 0.7264,
  P: 0.6044,
  Q: 0.7264,
  R: 0.6083,
  S: 0.6073,
  T: 0.6112,
  U: 0.7069,
  V: 0.6454,
  W: 0.9148,
  X: 0.6122,
  Y: 0.6336,
  Z: 0.5946,
  "[": 0.3407,
  // 글줄에서는 0.219 로 쟀지만 따로 재면 0.334 — 넓은 쪽.
  "\\": 0.334,
  "]": 0.3407,
  "^": 0.4423,
  _: 0.4247,
  "`": 0.4686,
  a: 0.535,
  b: 0.5907,
  c: 0.5292,
  d: 0.5907,
  e: 0.5526,
  f: 0.3368,
  g: 0.579,
  h: 0.5624,
  i: 0.2177,
  j: 0.2177,
  k: 0.5165,
  l: 0.2177,
  m: 0.8338,
  n: 0.5565,
  o: 0.5673,
  p: 0.579,
  q: 0.579,
  r: 0.3495,
  s: 0.496,
  t: 0.3398,
  u: 0.5526,
  v: 0.5292,
  w: 0.7772,
  x: 0.5126,
  y: 0.5292,
  z: 0.5126,
  "{": 0.3407,
  "|": 0.3056,
  "}": 0.3407,
  "~": 0.6268,
};
const DIGIT_EM = 0.6141;
const OTHER_EM: Record<string, number> = {
  "·": 0.2539,
  "—": 0.9568,
  "–": 0.4706,
  "“": 0.4394,
  "”": 0.4394,
  "‘": 0.2207,
  "’": 0.2207,
  "…": 0.7615,
  "→": 0.9129,
  "←": 0.9129,
  "↑": 0.9129,
  "↓": 0.9129,
  "○": 0.8709,
  "①": 0.8709,
  "×": 0.6268,
  "÷": 0.6268,
  "±": 0.6268,
  "≤": 0.6268,
  "≥": 0.6268,
  "※": 0.6024,
  "「": 0.3407,
  "」": 0.3407,
  "『": 0.4267,
  "』": 0.4267,
  "《": 0.4823,
  "》": 0.4823,
  "«": 0.5145,
  "»": 0.5145,
  "〈": 0.3407,
  "〉": 0.3407,
};
/** 표 밖에서 2em 을 넘거나 거의 닿은 글자 — Mac Chromium 에서 잰 값보다 넉넉히 3em. */
const WIDE_EM: Record<string, number> = Object.fromEntries(
  [..."㎯⸻🡐🡒㎮㎒㎣㎟㎨㎫㎓㏘"].map((ch) => [ch, 3]),
);
/**
 * 기호 글꼴(`Report Symbols` — Noto Sans Symbols 2 · Symbols · Math 의 부분 집합)에서 찍히는 글자 — 2026-12-09 글꼴의 전진 폭은
 * 0.2 ~ 1.5em 이 거의 전부라 1.5em 으로 센다. 그보다 넓은 몇 자는 `SYMBOL_WIDE_EM`(만드는 도구가 적는다).
 * Pretendard 에 있는 기호(♥ ★ ♪ ⇒ …)는 아래 표 밖 규칙을 따른다(2em · 그림 글자 성질이 있으면 1.5em).
 */
const SYMBOL_EM = 1.5;
const COMMON_SYMBOLS = new Set([..."♡✓★☆♪♫♬♩✿❀✗✘⇒⇔⇐"]);
const HANGUL_EM = 0.864;
/** 전각 · CJK 기호 — ％ 등은 0.937 이지만 대체 글꼴로 찍히는 것(々 〆 ￤ …)이 1.02 까지 잰다. */
const FULLWIDTH_EM = 1.03;
const UNKNOWN_EM = 2;

/** 지면에 받는 글자 — 한글 · 라틴 · 그리스 · 키릴 · 한자 · 가나와 공통 글자(문장 부호 · 기호 · 숫자). 줄바꿈 · 탭은 따로. */
const ALLOWED =
  /^[\p{Script=Hangul}\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Common}]$/u;
/**
 * 컬러 이모지로 찍히는 글자 — 기본 표시가 그림인 것 · 국기 글자 · 피부색 바꿈 · 피부색을 받는 손 · 사람 글자(☝ ⛹ ✌ ✍) ·
 * 그림으로 바꾸는 표지(VS16 — 받는 기호 바로 뒤의 것은 `normalizeExamReportNote` 가 뗀다) · 이모지를 잇는 ZWJ · 키캡 표지(U+20E3) ·
 * 보조 평면의 그림 글자(😀 류).
 */
const PICTOGRAPH =
  /[\p{Emoji_Presentation}\p{Regional_Indicator}\p{Emoji_Modifier}\p{Emoji_Modifier_Base}\uFE0F\u200D\u20E3]/u;
const EXT_PICTOGRAPHIC = /\p{Extended_Pictographic}/u;
function isPictograph(ch: string) {
  if (PICTOGRAPH.test(ch)) return true;
  return EXT_PICTOGRAPHIC.test(ch) && ch.codePointAt(0)! > 0xffff;
}
/** 결합 부호(겹쳐 쌓여 줄 높이를 키운다) · 미할당 · 사용자 정의 · 짝 없는 대리 · 제어 문자. */
const REFUSED = /[\p{M}\p{Cn}\p{Co}\p{Cs}\p{Cc}]/u;

/**
 * 글자 규칙(글꼴과 상관없이) — 받는 문자 체계 안이고, 컬러 이모지 · 결합 부호 · 제어 문자 등이 아니다.
 * 실제로 받는 글자는 이것과 «실은 글꼴에 글리프가 있다»의 교집합이다(`v2NoteGlyphs.generated.ts` 는 그 교집합을 적는다 —
 * `scripts/fonts/report-symbols/` 가 만들고 `v2NoteGlyphs.test.ts` 가 글꼴 파일의 cmap 과 대조한다).
 */
export function v2NotePolicyAllows(ch: string) {
  return !isPictograph(ch) && !REFUSED.test(ch) && ALLOWED.test(ch);
}
const accepted = (ch: string) =>
  v2NotePolicyAllows(ch) && noteGlyphFont(ch.codePointAt(0)!) !== null;

/**
 * 저장 전에 맞추는 한마디 — 줄바꿈은 \n 하나로(\r\n · \r 홀로), 글자는 NFC 로. 계약 · 화면 · 지면이 같은 글을 본다.
 * 받는 기본 평면 기호 바로 뒤의 표시 표지(U+FE0F 그림 · U+FE0E 글)는 뗀다 — 폰 · Mac 이모지 창은 ❤ ✔ ☺ 에 U+FE0F 를 붙여 넣는다.
 * 떼면 실은 글꼴의 글 모양으로 찍힌다. 컬러로만 찍히는 것(⭐ · ✌ · 국기 …)은 떼지 않고 거절한다.
 */
export function normalizeExamReportNote(note: string) {
  return note
    .replace(/\r\n?/g, "\n")
    .normalize("NFC")
    .replace(/([^\uFE0E\uFE0F])[\uFE0E\uFE0F]/gu, (whole, base: string) =>
      base.codePointAt(0)! <= 0xffff && accepted(base) ? base : whole,
    );
}

/** 한 글자(코드 포인트)의 폭(em). */
export function noteCharEm(ch: string) {
  if (ch >= "0" && ch <= "9") return DIGIT_EM;
  const known = ASCII_EM[ch] ?? OTHER_EM[ch];
  if (known !== undefined) return known;
  const code = ch.codePointAt(0)!;
  if (noteGlyphFont(code) === "symbols") return SYMBOL_WIDE_EM[ch] ?? SYMBOL_EM;
  if (
    // 완성형 한글과 현대 호환 자모만 Pretendard 폭 — 옛 자모 · 첫가끝 자모는 대체 글꼴이라 표 밖(2em)으로 센다.
    (code >= 0xac00 && code <= 0xd7a3) ||
    (code >= 0x3131 && code <= 0x3163)
  )
    return HANGUL_EM;
  if ((code >= 0xff00 && code <= 0xffef) || (code >= 0x3000 && code <= 0x303f))
    return FULLWIDTH_EM;
  if (ch === "\t") return 8 * ASCII_EM[" "];
  if (EXT_PICTOGRAPHIC.test(ch) || COMMON_SYMBOLS.has(ch)) return SYMBOL_EM;
  return WIDE_EM[ch] ?? UNKNOWN_EM;
}
const textEm = (text: string) =>
  [...text].reduce((sum, ch) => sum + noteCharEm(ch), 0);

/**
 * 한 문단이 차지하는 줄 수 — 지면(`white-space: pre-wrap` · `word-break: keep-all` · `overflow-wrap: anywhere`)처럼
 * 띄어쓰기에서만 줄을 바꾸고, 줄 끝의 띄어쓰기는 폭에 넣지 않는다(걸려 넘친다). 문단 첫머리의 띄어쓰기는 첫 줄을 차지한다.
 * 한 줄보다 긴 낱말은 새 줄에서 글자로 끊는다.
 * 실제 조판보다 줄을 적게 세지 않는 쪽으로만 어림한다.
 */
export function noteParagraphLines(
  paragraph: string,
  lineEm = V2_NOTE_LINE_EM,
) {
  let lines = 1;
  let used = 0;
  let pendingSpace = 0;
  let start = true;
  for (const piece of paragraph.split(/( +)/)) {
    if (!piece) continue;
    if (piece[0] === " ") {
      // 문단 첫머리의 띄어쓰기는 줄 끝에 걸리지 않고 첫 줄의 폭을 쓴다 — 넘치면 다음 낱말은 둘째 줄로 간다.
      if (start) used += textEm(piece);
      else pendingSpace += textEm(piece);
      start = false;
      continue;
    }
    start = false;
    const width = textEm(piece);
    if (used + pendingSpace + width <= lineEm) {
      used += pendingSpace + width;
      pendingSpace = 0;
      continue;
    }
    pendingSpace = 0;
    if (used > 0) {
      lines++;
      used = 0;
    }
    if (width <= lineEm) {
      used = width;
      continue;
    }
    for (const ch of piece) {
      const w = noteCharEm(ch);
      if (used > 0 && used + w > lineEm) {
        lines++;
        used = 0;
      }
      used += w;
    }
  }
  return lines;
}

/** 한마디가 칸에서 차지하는 줄 수. 빈 글(공백뿐 포함)은 0줄 · 끝의 빈 줄은 싣지 않으므로 세지 않는다. */
export function v2NoteLines(note: string) {
  const text = normalizeExamReportNote(note);
  if (!text.trim()) return 0;
  return text
    .replace(/\s+$/, "")
    .split("\n")
    .reduce((n, p) => n + noteParagraphLines(p), 0);
}

export type V2NoteCheck = {
  kind: "pictograph" | "unsupported" | "tooLong";
  /** 막힌 글자(겹친 것은 한 번 · 나온 차례) — 보이지 않는 글자는 «U+200D» 처럼 부호로. 4줄 넘김은 빈 목록. */
  chars: string[];
  /** 작업실 화면 · 서버 422 가 같이 쓰는 문구. */
  message: string;
};

/** 화면에서 안 보이거나 앞 글자에 붙는 글자 — 제어 · 서식(ZWJ · 방향 표지) · 결합 부호 · 사용자 정의 · 미할당 · 대리 · 공백류. */
const INVISIBLE = /[\p{Cc}\p{Cf}\p{Co}\p{Cn}\p{Cs}\p{M}\p{Z}]/u;
/** 그 자체로 그림이 보이는 이모지 글자 — 이것이 든 글자 묶음은 묶음째 보인다(👨‍👩‍👧 · 1️⃣ · 🇰🇷). */
const VISIBLE_EMOJI =
  /[\p{Extended_Pictographic}\p{Emoji_Presentation}\p{Regional_Indicator}]/u;
const codeLabel = (ch: string) =>
  `U+${ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`;
const graphemes = (text: string): string[] =>
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? Array.from(
        new Intl.Segmenter("ko", { granularity: "grapheme" }).segment(text),
        (part) => part.segment,
      )
    : [...text];

/** 한마디를 칸에 실을 수 없는 까닭과 막힌 글자 — 실을 수 있으면 null. 지면 · 작업실 · 서버가 같이 쓴다. */
export function v2NoteCheck(note: string): V2NoteCheck | null {
  const text = normalizeExamReportNote(note);
  let kind: "pictograph" | "unsupported" | null = null;
  const chars: string[] = [];
  for (const cluster of graphemes(text)) {
    const blocked = [...cluster].filter(
      (ch) => ch !== "\n" && ch !== "\t" && !accepted(ch),
    );
    if (blocked.length === 0) continue;
    const pictograph = blocked.some(isPictograph);
    // 까닭은 처음 막힌 글자의 것 하나 — 그 까닭의 글자만 모은다(고치면 다음 까닭이 보인다).
    kind ??= pictograph ? "pictograph" : "unsupported";
    if ((kind === "pictograph") !== pictograph) continue;
    const shown = VISIBLE_EMOJI.test(cluster)
      ? [cluster]
      : blocked.map((ch) => (INVISIBLE.test(ch) ? codeLabel(ch) : ch));
    for (const label of shown) if (!chars.includes(label)) chars.push(label);
  }
  if (kind) {
    const head = chars.slice(0, V2_NOTE_SHOWN_CHARS).join(" · ");
    const rest = chars.length - V2_NOTE_SHOWN_CHARS;
    const list = rest > 0 ? `${head} 외 ${rest}자` : head;
    const prefix =
      kind === "pictograph" ? V2_NOTE_PICTOGRAPH : V2_NOTE_UNSUPPORTED;
    return { kind, chars, message: `${prefix}: ${list}` };
  }
  return v2NoteLines(text) > V2_NOTE_MAX_LINES
    ? { kind: "tooLong", chars: [], message: V2_NOTE_TOO_LONG }
    : null;
}

/** 한마디를 칸에 실을 수 없는 까닭(문구) — 실을 수 있으면 null. */
export function v2NoteProblem(note: string) {
  return v2NoteCheck(note)?.message ?? null;
}

/** 한마디가 4줄 칸 안에 드나(받지 않는 글자가 없고). */
export function v2NoteFits(note: string) {
  return v2NoteProblem(note) === null;
}
