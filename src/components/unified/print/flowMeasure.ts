/**
 * 오늘 영어 «문제 이어 싣기» — 측정용 숨은 틀에서 영어 글 모드 문항 한 개의 **자를 자리**를 잰다(DOM 을 읽는 부분).
 *
 * 문항 블록을 조각으로 가른다 — 자르는 규칙의 본문은 `flowCuts.ts`(순수 함수)다.
 *  - 지문 문단(`[data-english-extract-passage] p`) — **글줄마다** 한 조각. 줄 사이가 자를 자리다.
 *    안내문 상자는 줄마다 문단이라 같은 길이다 — 자르면 옆 테두리가 다음 단으로 그대로 이어진다. 상자의 위 · 아래 테두리와
 *    안 여백은 첫 줄 · 끝 줄의 조각에 넣는다 — 따로 두면 아래 테두리만 다음 단 꼭대기로 넘어간다(2026-12-26 실제로 났다).
 *  - 번호 머리 · 발문 · 같이 쓰는 머리의 발문 줄 · 그림 · 머리 원본 그림 — 쪼개지 않는 조각(본문 글줄 0).
 *  - 주어진 글 상자 · 〈보기〉·〈조건〉 상자 · 답 줄 한 줄 · 각주 한 줄 · 보기 한 개(표 보기는 표 통째 · 여러 열 보기는 한 행) —
 *    쪼개지 않는 조각(본문 글줄은 센다).
 * 알 수 없는 상자는 안으로 내려가 찾는다 — 그 안의 위 조각만 만나므로 모르는 칸을 가운데서 자르는 일은 없다.
 *
 * 글줄은 `Range` 의 글 조각 상자를 줄로 묶어 얻는다(jsdom 은 이를 못 재므로 시험은 이 모듈을 대역으로 바꾼다).
 */
import {
  clusterLineRects,
  flowInfoFromSegments,
  type FlowInfo,
  type FlowSegment,
} from "./flowCuts";

/** 쪼개지 않는, 본문 글줄이 아닌 조각. 영어 지면(`EnglishExtractQuestion` · `ProblemHeader`)의 data-* 표지 — 시험이 실제 마크업과 맞는지 잰다. */
export const FLOW_PLAIN_UNITS = [
  "[data-problem-header]",
  "[data-english-extract-prompt]",
  "[data-english-extract-instruction]",
  "[data-english-extract-figures]",
  "[data-english-extract-head-image]",
].join(",");
/** 쪼개지 않는, 본문 글줄이 있는 조각. */
export const FLOW_BODY_UNITS = [
  "[data-english-extract-given]",
  "[data-english-extract-box]",
  "[data-english-extract-answer-lines] > div",
  "[data-english-extract-notes] > li",
  '[data-english-extract-options="lines"] > li',
  '[data-english-extract-options="table"]',
  // 여러 열 보기(보기 번호 배치 — 2026-12-08)는 행 하나가 한 조각 — 글줄은 행 높이로 센다(나란한 칸을 따로 세면 줄이 부푼다)
  '[data-english-extract-options="grid"] > [data-english-extract-option-row]',
].join(",");
/** 지문 문단 묶음 — 문단(`p`)마다 글줄로 가른다. */
export const FLOW_PASSAGE = "[data-english-extract-passage]";

/** 지문 안의 안내문 상자(`notice-box/NoticeBox.tsx`). */
const FLOW_NOTICE = "[data-english-notice]";

/** 정답지의 영어 해설(`EnglishExtractAnswer`) — 글줄마다 가르는 칸. */
export const ANSWER_FLOW_TEXT = [
  "[data-english-extract-answer-translation]",
  "[data-english-extract-answer-explanation]",
  "[data-english-extract-answer-distractors] > div",
  "[data-english-extract-answer-vocabulary]",
];
/** 다음 글줄과 붙어 다니는 줄 — 번호 · 정답 줄, 공통 지문의 이름, «[오답 풀이]». 단 끝에 홀로 남기지 않는다. */
export const ANSWER_FLOW_LABELS = [
  "[data-solution-number]",
  "[data-english-extract-answer-title]",
  "[data-english-extract-answer-distractors] > strong",
];

function textLineRects(element: Element, top: number) {
  const range = element.ownerDocument.createRange();
  range.selectNodeContents(element);
  return clusterLineRects(
    Array.from(range.getClientRects(), (rect) => ({
      top: rect.top - top,
      bottom: rect.bottom - top,
    })),
  );
}

/** 상자가 차지한 글줄 수 — 줄 높이로 어림한다(주어진 글 상자의 테두리 · 여백은 한 줄 미만이라 반올림에서 빠진다). */
function boxLines(element: Element, height: number) {
  if (element.matches('[data-english-extract-options="table"]'))
    return Math.max(1, element.querySelectorAll("tr").length);
  const style = getComputedStyle(element);
  const font = parseFloat(style.fontSize) || 13;
  const lineHeight = parseFloat(style.lineHeight) || font * 1.5;
  return Math.max(1, Math.round(height / lineHeight));
}

/**
 * 문항 블록 한 개(`[data-measure-idx]`)의 자를 자리. 글 조각을 하나도 못 찾으면 `undefined`(통째로만 싣는다).
 */
export function measureFlowInfo(item: HTMLElement): FlowInfo | undefined {
  const base = item.getBoundingClientRect();
  const segments: FlowSegment[] = [];
  const unit = (element: Element, body: boolean) => {
    const rect = element.getBoundingClientRect();
    if (rect.height <= 0) return;
    segments.push({
      top: rect.top - base.top,
      bottom: rect.bottom - base.top,
      lines: body ? boxLines(element, rect.height) : 0,
    });
  };
  const walk = (element: Element) => {
    if (element.matches(FLOW_PLAIN_UNITS)) return unit(element, false);
    if (element.matches(FLOW_BODY_UNITS)) return unit(element, true);
    if (element.matches(FLOW_PASSAGE)) {
      const boxed = new Map<Element, FlowSegment[]>();
      for (const paragraph of element.querySelectorAll("p")) {
        const box = paragraph.closest(FLOW_NOTICE);
        for (const line of textLineRects(paragraph, base.top)) {
          const segment = { ...line, lines: 1 };
          segments.push(segment);
          if (box) boxed.set(box, [...(boxed.get(box) ?? []), segment]);
        }
      }
      for (const [box, lines] of boxed) {
        const rect = box.getBoundingClientRect();
        lines[0].top = rect.top - base.top;
        lines[lines.length - 1].bottom = rect.bottom - base.top;
      }
      return;
    }
    for (const child of Array.from(element.children)) walk(child);
  };
  walk(item);
  if (!segments.length) return undefined;
  return flowInfoFromSegments(segments, base.height);
}

/** 정답지의 영어 해설 한 개(`[data-answer-solution]`)의 자를 자리. 해설 글이 없으면 `undefined`(통째로만 싣는다). */
export function measureAnswerFlow(item: HTMLElement): FlowInfo | undefined {
  const base = item.getBoundingClientRect();
  const segments: FlowSegment[] = [];
  const labels = ANSWER_FLOW_LABELS.join(",");
  // 붙어 다니는 줄의 위끝 — 다음 글줄의 조각에 합친다
  let label: number | undefined;
  for (const node of item.querySelectorAll(
    [...ANSWER_FLOW_TEXT, labels].join(","),
  )) {
    if (node.matches(labels)) {
      label ??= node.getBoundingClientRect().top - base.top;
      continue;
    }
    for (const line of textLineRects(node, base.top)) {
      segments.push({
        top: label ?? line.top,
        bottom: line.bottom,
        lines: 1,
      });
      label = undefined;
    }
  }
  if (!segments.length) return undefined;
  return flowInfoFromSegments(segments, base.height);
}
