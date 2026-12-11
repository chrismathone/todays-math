/**
 * 학부모 A4 «선생님 한마디»는 네 줄까지(원장님 2026-12-11 — «그 이상은 들어가지 않는다 · 지면 글자 크기는 늘 같다»).
 *
 * 줄 수는 A4 한마디 칸(`reportPaper.module.css` `.anote p`)의 실제 폭 · 글꼴로 센다 — 성적표 v2 한마디(`v2Note.ts`)와 같은 셈
 * (Pretendard 글자 폭 표 · 띄어쓰기에서만 줄 바꿈 · 줄바꿈은 새 줄)을 이 칸의 폭으로 쓴다. 지면도 같은 조판
 * (`white-space: pre-wrap` · `word-break: keep-all` · `overflow-wrap: anywhere`)이고, 셈을 지나 들어온 옛 글은 넷째 줄에서 끊는다.
 *
 * 2026-12-11 Chromium 인쇄 매체 · 제품 글꼴로 잰 값(`scripts/qa/listening-practice-teacher/shots.mjs` 가 다시 잰다):
 *  - 칸 안쪽 폭 654px(180mm − 안쪽 여백 24px − 테두리 2px) · 글자 12.5px · 줄 높이 1.7
 *  - 네 줄에 실제로 드는 글: 보통 문장(띄어쓰기 섞임) **304자** · 띄어쓰기 없는 한글 **240자** · 영어 문장 **497자** ·
 *    한글 · 영어 · 숫자 섞인 글 **365자**
 *  - 이 셈(한 줄에 4% 여유)이 받는 글: 288 · 232 · 478 · 345자 — 실제보다 적게만 받는다(넘침 0 쪽 · 실측의 9할 넘게)
 *  - 글자 수 상한은 줄 수를 대신하지 못한다 — 영어는 네 줄에 500자 가까이 든다(서버 상한은 이보다 낮추면 맞는 글을 막는다)
 */
import { noteParagraphLines } from "@/lib/examReport/v2Note";

export const PRACTICE_NOTE_LINES = 4;
/** A4 한마디 칸의 글 폭(px) · 글자 크기(px) — 2026-12-11 실측 */
export const PRACTICE_NOTE_BOX_PX = 654;
export const PRACTICE_NOTE_FONT_PX = 12.5;
/** 한 줄 폭(em) — 실측 폭에서 4% 를 덜었다(성적표 v2 와 같은 여유) */
export const PRACTICE_NOTE_LINE_EM =
  (PRACTICE_NOTE_BOX_PX / PRACTICE_NOTE_FONT_PX) * 0.96;

/** 한마디가 A4 칸에서 차지하는 줄 수 — 지면은 앞뒤 공백을 떼고 싣는다(`ReportPaper`) · 줄바꿈은 새 줄 */
export function practiceNoteLines(note: string): number {
  const text = note.replace(/\r\n?/g, "\n").trim();
  if (!text) return 0;
  return text
    .split("\n")
    .reduce((n, p) => n + noteParagraphLines(p, PRACTICE_NOTE_LINE_EM), 0);
}

export const practiceNoteFits = (note: string) =>
  practiceNoteLines(note) <= PRACTICE_NOTE_LINES;

/**
 * 칸에 쓴 글을 받을지 — 네 줄 안이면 받고, 넘으면 앞 글을 그대로 둔다(늘어나는 입력만 막는다 — 지우기 · 줄이기는
 * 앞 글이 넘쳐 있어도 받는다: 셈 전에 저장된 옛 글을 고칠 수 있게).
 */
export function acceptNoteInput(
  prev: string,
  next: string,
): { value: string; refused: boolean } {
  if (practiceNoteFits(next)) return { value: next, refused: false };
  if (practiceNoteLines(next) <= practiceNoteLines(prev))
    return { value: next, refused: false };
  return { value: prev, refused: true };
}
