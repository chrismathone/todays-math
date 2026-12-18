/**
 * 교과서 문항을 «출제 가능»으로 싣지 않는 까닭 가운데 **글에서 읽는 것** — 한 벌.
 *
 * 부르는 곳이 둘이다(규칙을 옮겨 적지 않는다):
 *   · 적재기 `load-school-textbook.ts` — 싣기 전에 문항마다 `hold`(잠그는 까닭)와 `skip`(안 싣는 까닭)을 정한다.
 *   · 다시 그린 그림을 싣는 도구 `scripts/qa/scan-redraw/apply.ts` — 스캔 그림 때문에 잠근 문항을 **열기 전에**
 *     «실린 뒤의 글(본문 · 정답 · 해설)과 그림»을 같은 함수에 대어, 적재기라면 잠갔을 문항은 열지 않는다.
 *     (재작도 4 독립 검수 [막음] 2 — 해설 없음 · 출판사 이름 · 남은 한글 수식 표기 · 보기 그림 짝 모름 …)
 *
 * 여기 없는 것 — DB 밖 자료가 있어야 하는 적재기의 문(지면 검토 판정 · 검토 열쇠 · 차시 · 난이도 표).
 * 싣는 도구는 그것을 «리드의 잠금 목록에 있음»으로 갈음한다: 그 목록은 2026-12-17 스캔 그림 잠금 **직전에 열려 있던**
 * 교과서 문항이다 — 열려 있었다는 것은 적재기가 그때 지면 검토까지 지난 글로 실었다는 뜻이다.
 *
 * 순수 함수만 둔다(파일 · DB · 인자 읽기 없음) — 적재기는 맨 위에서 `process.argv` 를 읽어 다른 곳에서 import 할 수 없다.
 */
import { deadBackslashHits } from "../../qa/probe-middle-raw-latex";
import {
  choiceIndexOf,
  figureChoiceNote,
} from "../../../src/lib/import/schoolTextbook/figurePlacement";
import { hwpLeftovers } from "../../../src/lib/import/schoolTextbook/hwpNotation";
import { blatantWords } from "../../../src/lib/import/schoolTextbook/neutralNames";
import { scanFigureHoldNote } from "../../../src/lib/import/schoolTextbook/scanFigureHold";
import { renderMathHtml } from "../../../src/lib/math/renderMathHtml";

/** 한 칸의 글자 상한 */
export const TEXT_MAX = 10_000;

/** 제품 렌더러가 포기했거나 날 LaTeX 가 지면에 나가는가 — `fix-exam-solutions.ts` 의 판정과 같은 표지 */
export function renderFlaws(text: string): string[] {
  const html = renderMathHtml(text);
  const flaws: string[] = [];
  if (html.includes("math-raw")) flaws.push("KaTeX 가 포기했다");
  if (html.includes("#cc0000") || html.includes("katex-error"))
    flaws.push("붉은 글씨");
  const plain = html.replace(/<[^>]+>/g, "");
  const raw =
    /\\(?:frac|dfrac|sqrt|overline|angle|triangle|mathrm|times|div|left|right|begin|end)/.exec(
      plain,
    );
  if (raw) flaws.push(`지면에 날 LaTeX ${raw[0]}`);
  return flaws;
}

/** 한 칸(본문 · 정답 · 해설)의 흠 — 없으면 빈 배열 */
export function textFlaws(name: string, text: string): string[] {
  const flaws: string[] = [];
  if (text.length > TEXT_MAX) flaws.push(`${name}이 ${TEXT_MAX}자를 넘는다`);
  for (const hit of new Set(deadBackslashHits(text)))
    flaws.push(`${name}: 죽은 역슬래시 ${hit}`);
  for (const flaw of renderFlaws(text)) flaws.push(`${name}: ${flaw}`);
  if (/[\u{E000}-\u{F8FF}\u{F0000}-\u{FFFFD}]/u.test(text))
    flaws.push(`${name}: 사용자 영역 글자`);
  return flaws;
}

/** 해설로 실을 수 있는 꼴인가 — 흠이 없고 손질로도 못 고친 한글 수식 표기가 없다 */
export function usableSolution(text: string): boolean {
  return (
    textFlaws("해설", text).length === 0 && hwpLeftovers(text).length === 0
  );
}

/** 손질로도 못 고친 표기 — 없으면 null */
export function leftoverNote(name: string, text: string): string | null {
  const words = hwpLeftovers(text);
  return words.length > 0 ? `${name}에 남은 표기 ${words.join(" ")}` : null;
}

/** 글에 남은 출판사의 온 이름 — 없으면 null */
export function blatantNote(...texts: Array<string | null>): string | null {
  const words = blatantWords(texts.filter(Boolean).join(" "));
  return words.length > 0 ? `출판사 이름이 글에 있다 ${words.join(" ")}` : null;
}

/** 보기 그림의 짝 · 스캔 그림 — 적재기가 그림 문항에 다는 잠금 까닭(없으면 빈 배열) */
export function figureHoldNotes(
  content: string,
  figureUrls: readonly string[],
): string[] {
  if (figureUrls.length === 0) return [];
  return [
    figureChoiceNote(content, figureUrls.length, choiceIndexOf(content)),
    scanFigureHoldNote(figureUrls),
  ].filter((note): note is string => note !== null);
}

/**
 * 실린 행의 글과 그림만 보고 — 적재기라면 이 행을 «출제 가능»으로 싣지 않았을 까닭들. 없으면 빈 배열.
 * 적재기에서 `skip`(아예 안 싣는다)인 본문 · 정답의 흠도 여기서는 까닭 하나로 낸다(여는 쪽에는 «열지 않음» 하나다).
 */
export function rowHoldReasons(row: {
  content: string;
  answer: string;
  solution: string | null;
  figureUrls: readonly string[];
}): string[] {
  const reasons: string[] = [];
  if (!row.content) reasons.push("본문이 비었다");
  if (!row.answer) reasons.push("정답이 비었다");
  reasons.push(
    ...textFlaws("본문", row.content),
    ...textFlaws("정답", row.answer),
  );
  if (!row.solution || !usableSolution(row.solution))
    reasons.push("해설이 없다");
  reasons.push(...figureHoldNotes(row.content, row.figureUrls));
  for (const note of [
    leftoverNote("본문", row.content),
    leftoverNote("정답", row.answer),
    blatantNote(row.content, row.answer, row.solution),
  ])
    if (note) reasons.push(note);
  return reasons;
}
