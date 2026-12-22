/**
 * 해설 한 개의 자를 자리 — 한 단보다 긴 해설을 글자 크기 그대로 다음 단으로 잇는다(원장님 2026-12-22 «폰트가 달라지는 건 왜»).
 *
 * 영어 이어 싣기(`PieceClip`)처럼 화소로 덮어 자르지 않고 **문장 사이**에서만 나눈다. 단마다 제 문장만 그리므로
 * 미리보기의 축소 배율에서 글줄 높이가 반올림되어도 글자가 반쯤 잘리지 않는다(2026-12-22 실측 — 0.907배에서 1999 → 1947px).
 */
import type { FlowCut, FlowInfo, LineRect } from "./flowCuts";

/** 세로로 조금이라도 겹치는 상자를 한 글줄로 묶는다(분수 · 첨자). */
export function mergeOverlapping(rects: readonly LineRect[]): LineRect[] {
  const lines: LineRect[] = [];
  for (const rect of [...rects].sort((a, b) => a.top - b.top)) {
    const last = lines.at(-1);
    if (last && rect.top < last.bottom - 0.5)
      last.bottom = Math.max(last.bottom, rect.bottom);
    else lines.push({ ...rect });
  }
  return lines;
}

/** 문장마다의 글줄 → 문장 사이의 자를 자리. */
export function solutionCuts(steps: readonly LineRect[][]): FlowInfo {
  const cuts: FlowCut[] = [];
  let lines = 0;
  steps.forEach((step, index) => {
    const next = steps[index + 1];
    lines += step.length;
    if (next)
      cuts.push({
        y: (step.at(-1)!.bottom + next[0].top) / 2,
        lines,
        step: index + 1,
      });
  });
  return { cuts, lines };
}

/**
 * 해설 한 개(`[data-answer-solution]`)를 잰다. 그려진 줄 묶음이 문장 수(`stepCount`)와 맞지 않으면
 * (표 · 목록 · 여러 줄 수식) 나누지 않는다 — `undefined`.
 */
export function measureSolutionFlow(
  item: HTMLElement,
  stepCount: number,
): FlowInfo | undefined {
  const paragraphs = item.querySelectorAll("[data-solution-body] p");
  if (stepCount < 2 || paragraphs.length !== 1) return undefined;
  const top = item.getBoundingClientRect().top;
  const steps: LineRect[][] = [[]];
  const add = (rect: DOMRect) => {
    if (rect.height > 0 && rect.width > 0)
      steps.at(-1)!.push({ top: rect.top - top, bottom: rect.bottom - top });
  };
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      if (!node.textContent?.trim()) return;
      const range = document.createRange();
      range.selectNodeContents(node);
      Array.from(range.getClientRects()).forEach(add);
      return;
    }
    if (!(node instanceof Element)) return;
    if (node.tagName === "BR") return void steps.push([]);
    if (node.matches("img, svg")) return add(node.getBoundingClientRect());
    if (node.matches(".katex")) {
      const bases = node.querySelectorAll(".katex-base, .base");
      (bases.length ? Array.from(bases) : [node]).forEach((part) =>
        add(part.getBoundingClientRect()),
      );
      return;
    }
    node.childNodes.forEach(walk);
  };
  paragraphs[0].childNodes.forEach(walk);
  if (steps.length !== stepCount || steps.some((step) => !step.length))
    return undefined;
  return solutionCuts(steps.map(mergeOverlapping));
}
