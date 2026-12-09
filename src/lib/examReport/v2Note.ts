/**
 * 성적표 v2 — 원장님 한마디는 1쪽의 고정 칸(4줄)이다(원장님 2026-12-09 «공간을 놔두고 그것보다 초과되지 않도록 · 고정된 구성»).
 * 지면 · 입력 화면 · 서버(저장 · 확정 · 인쇄)가 이 한 판정을 같이 쓴다 — 화면만 막지 않는다.
 * 판정은 넉넉하게 잡는다: 모든 글자를 가장 넓은 글자로 셈해, 실제 조판보다 먼저 막는다.
 */

/** 칸의 줄 수 — 10pt · 줄간 1.75. 칸 높이는 글 길이와 상관없이 이 줄 수만큼이다. */
export const V2_NOTE_MAX_LINES = 4;
/**
 * 한 줄에 드는 글자 수(넉넉한 쪽). Chromium · Pretendard 10pt 로 칸 안쪽 폭에 실제로 든 글자 수(2026-12-09):
 * 한글 56.5 · ％ 52.1 · W 53.4 · — 51 · 숫자 79.5 — 가장 좁은 51 에서 다섯을 덜었다. 띄어쓰기는 더 좁아 실제로는 더 들어간다.
 */
export const V2_NOTE_PER_LINE = 46;
export const V2_NOTE_TOO_LONG = "한마디를 4줄 안으로 줄여 주세요.";

/** 낱말 단위로 줄을 채워 센다(지면은 `word-break: keep-all`). 한 줄보다 긴 낱말은 글자로 끊긴다. */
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

/** 한마디가 칸에서 차지하는 줄 수. 빈 글(공백뿐 포함)은 0줄. */
export function v2NoteLines(note: string) {
  return note.trim() ? linesOf(note.replace(/\s+$/, ""), V2_NOTE_PER_LINE) : 0;
}

/** 한마디가 4줄 칸 안에 드나. */
export function v2NoteFits(note: string) {
  return v2NoteLines(note) <= V2_NOTE_MAX_LINES;
}
