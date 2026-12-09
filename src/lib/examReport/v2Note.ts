/**
 * 성적표 v2 — 원장님 한마디는 1쪽의 고정 칸(4줄)이다(원장님 2026-12-09 «공간을 놔두고 그것보다 초과되지 않도록 · 고정된 구성»).
 * 지면 · 입력 화면 · 서버(저장 · 확정 · 인쇄)가 이 한 판정을 같이 쓴다 — 화면만 막지 않는다.
 * 줄 수는 글자 폭을 더해 센다(글자 수로 세면 띄어쓰기 섞인 보통 문장이 칸 폭의 60% 에서 막혔다 — «칸을 비워 둔 채 막지 않는다»).
 * 폭은 Chromium · Pretendard 10pt 로 칸 안에서 잰 값(em)이고, 여유는 한 줄당 4% 만 둔다.
 */

/** 칸의 줄 수 — 10pt · 줄간 1.75. 칸 높이는 글 길이와 상관없이 이 줄 수만큼이다. */
export const V2_NOTE_MAX_LINES = 4;
/** 칸 안쪽 폭(em) — 180mm − 안쪽 여백 7.2mm − 테두리를 10pt 로 나눈 실측값 48.81 에서 4% 를 덜었다. */
export const V2_NOTE_LINE_EM = 48.81 * 0.96;
export const V2_NOTE_TOO_LONG = "한마디를 4줄 안으로 줄여 주세요.";

/**
 * 글자 폭(em) — 2026-12-09 `/dev/exam-report-v2` 의 `.v2-note` 안에서 글자마다 50번 이어 잰 값.
 * 숫자는 지면의 `tabular-nums` 로 모두 같다. 표에 없는 글자(한자 · 그림 글자 등)는 잰 것 가운데 가장 넓은 «—»(0.957)보다 넓게 1em 으로 본다.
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
  "\\": 0.2191,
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
const HANGUL_EM = 0.864;
const FULLWIDTH_EM = 0.9373;
const UNKNOWN_EM = 1;

/** 한 글자(코드 포인트)의 폭(em). */
export function noteCharEm(ch: string) {
  if (ch >= "0" && ch <= "9") return DIGIT_EM;
  const known = ASCII_EM[ch] ?? OTHER_EM[ch];
  if (known !== undefined) return known;
  const code = ch.codePointAt(0)!;
  if (
    (code >= 0xac00 && code <= 0xd7a3) ||
    (code >= 0x1100 && code <= 0x11ff) ||
    (code >= 0x3130 && code <= 0x318f)
  )
    return HANGUL_EM;
  if ((code >= 0xff00 && code <= 0xffef) || (code >= 0x3000 && code <= 0x303f))
    return FULLWIDTH_EM;
  if (ch === "\t") return 8 * ASCII_EM[" "];
  return UNKNOWN_EM;
}
const textEm = (text: string) =>
  [...text].reduce((sum, ch) => sum + noteCharEm(ch), 0);

/**
 * 한 문단이 차지하는 줄 수 — 지면(`white-space: pre-wrap` · `word-break: keep-all` · `overflow-wrap: anywhere`)처럼
 * 띄어쓰기에서만 줄을 바꾸고, 줄 끝의 띄어쓰기는 폭에 넣지 않는다. 한 줄보다 긴 낱말은 새 줄에서 글자로 끊는다.
 * 실제 조판보다 줄을 적게 세지 않는 쪽으로만 어림한다.
 */
export function noteParagraphLines(
  paragraph: string,
  lineEm = V2_NOTE_LINE_EM,
) {
  let lines = 1;
  let used = 0;
  let pendingSpace = 0;
  for (const piece of paragraph.split(/( +)/)) {
    if (!piece) continue;
    if (piece[0] === " ") {
      pendingSpace += textEm(piece);
      continue;
    }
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
  if (!note.trim()) return 0;
  return note
    .replace(/\s+$/, "")
    .split("\n")
    .reduce((n, p) => n + noteParagraphLines(p), 0);
}

/** 한마디가 4줄 칸 안에 드나. */
export function v2NoteFits(note: string) {
  return v2NoteLines(note) <= V2_NOTE_MAX_LINES;
}

/** 다른 블록의 높이 어림용 — 글자 수로 낱말 단위 줄을 센다(지면은 `word-break: keep-all`). 한 줄보다 긴 낱말은 글자로 끊긴다. */
export function wrappedLines(paragraph: string, perLine: number) {
  let lines = 1;
  let used = 0;
  for (const word of paragraph.split(/\s+/).filter(Boolean)) {
    const need = used ? used + 1 + word.length : word.length;
    if (need <= perLine) {
      used = need;
      continue;
    }
    if (used) lines++;
    lines += Math.floor(Math.max(0, word.length - 1) / perLine);
    used = word.length % perLine || perLine;
  }
  return lines;
}

/** 줄바꿈으로 나눈 문단마다 접힌 줄 수를 더한다. */
export const linesOf = (text: string, perLine: number) =>
  text.split("\n").reduce((n, p) => n + wrappedLines(p, perLine), 0);
