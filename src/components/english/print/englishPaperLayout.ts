/**
 * 오늘의 영어 지면 — 쪽 나눔 (D-148 · 25 §5 · 브리프 english-print §1).
 *
 * 영어 지면은 **1단**이고 장당 문항 수가 정해져 있지 않다 — 수학의 2단 폭(`PAPER_COLUMN_WIDTH`)·
 * 장당 2문항(D-28)·`.paperParity` 를 쓰지 않는다. 대신 `useMeasuredPages` 의 결을 따라
 * 지문 문단과 문항을 **블록**으로 두고, 숨은 틀에서 높이를 잰 뒤 순서대로 채운다.
 *
 * 순수 함수다. 재는 쪽(`useEnglishPages`)과 그리는 쪽(`EnglishPaper`)이 **같은 블록 순서**를 쓴다 —
 * 한쪽만 바꾸면 잰 높이가 엉뚱한 블록에 붙는다.
 */
import type { EnglishSet } from "@/contracts/english.contract";

/** 블록(지문 상자 · 문항) 사이 세로 간격(px) — `EnglishPaper` 본문의 `gap` 과 같은 값 */
export const ENGLISH_BLOCK_GAP = 14;
/** 지문 상자 안 문단 사이 간격(px) — `EnglishPaper` 가 둘째 문단부터 `marginTop` 으로 준다 */
export const ENGLISH_PARAGRAPH_GAP = 10;
/** 쪽마다 본문 높이에서 빼 두는 여유(px) — 화면 측정과 인쇄 렌더의 작은 차이가 마지막 블록을 자르지 않게 */
export const ENGLISH_PAGE_SLACK = 12;

export type EnglishPaperBlock =
  | { kind: "passage"; paragraph: number; text: string }
  | { kind: "question"; index: number };

/**
 * 지문을 **빈 줄**에서 문단으로 나눈다(CRLF 허용 · 공백만 있는 줄도 빈 줄). 문단 안 줄바꿈은
 * 지면이 `white-space: pre-wrap` 으로 그대로 살린다. 빈 줄이 없으면 문단 하나 — 그 문단이
 * 한 쪽보다 길면 `packEnglishBlocks` 가 `oversized` 로 알린다(조용히 잘리지 않는다).
 */
export function splitPassageParagraphs(passage: string): string[] {
  const parts = passage
    .replace(/\r\n?/g, "\n")
    .split(/\n[ \t]*\n+/)
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.length ? parts : [passage.trim()];
}

/**
 * 지면에 실을 것 — 학생용 묶음(D-151 · 25 §12.11). 변형 묶음은 원 지문 없이 그 문항만, 독해 묶음은 원 지문 + 독해형.
 * 안 주면 세트 전부(교사용 · 묶음을 가르기 전의 지면).
 */
export interface EnglishPaperSelection {
  /** 실을 문항 — 세트의 문항 번호(0부터). 종이의 번호는 세트 번호 그대로다 */
  questions: readonly number[];
  /** 원 지문 상자를 싣는가 */
  passage: boolean;
}

/** 지문 문단이 먼저, 문항이 뒤 — 지면 순서 그대로. `selection` 을 주면 그 묶음의 블록만 */
export function englishPaperBlocks(
  set: Pick<EnglishSet, "passage" | "questions">,
  selection?: EnglishPaperSelection,
): EnglishPaperBlock[] {
  const questions = selection
    ? [...new Set(selection.questions)]
        .filter((index) => index >= 0 && index < set.questions.length)
        .sort((a, b) => a - b)
    : set.questions.map((_, index) => index);
  return [
    ...(selection && !selection.passage
      ? []
      : splitPassageParagraphs(set.passage).map((text, paragraph) => ({
          kind: "passage" as const,
          paragraph,
          text,
        }))),
    ...questions.map((index) => ({ kind: "question" as const, index })),
  ];
}

/** 이어진 문항 위에 서는 «3번 (이어짐)» 줄의 높이(px) — `EnglishPaper` 가 같은 값으로 그린다 */
export const ENGLISH_CONTINUED_HEIGHT = 22;

/** 블록을 끊을 수 있는 자리(블록 위에서 px) — `whole` 은 정답 상자의 위다: 그 아래가 다음 쪽에 통째로 들면 거기서 끊는다 */
export interface EnglishBlockCut {
  at: number;
  whole?: boolean;
}

/**
 * 글줄의 위 · 아래(px)에서 끊을 자리를 낸다 — 줄과 줄 사이의 가운데. 겹치는 줄(번호와 발문)은 한 줄로 본다.
 * `box` 는 정답 상자의 위 — 그 틈은 가운데가 아니라 상자의 위에서 끊는다.
 */
export function englishLineCuts(
  lines: readonly (readonly [top: number, bottom: number])[],
  box?: number,
): EnglishBlockCut[] {
  const cuts: EnglishBlockCut[] = [];
  let bottom: number | null = null;
  for (const [top, end] of [...lines].sort((a, b) => a[0] - b[0])) {
    if (bottom !== null && top >= bottom)
      cuts.push(
        box !== undefined && box >= bottom && box <= top
          ? { at: box, whole: true }
          : { at: (bottom + top) / 2 },
      );
    bottom = Math.max(bottom ?? end, end);
  }
  return cuts;
}

export interface EnglishPackInput {
  /** `englishPaperBlocks` 순서대로 잰 높이(px) */
  blocks: readonly {
    kind: EnglishPaperBlock["kind"];
    height: number;
    /** 끊을 수 있는 자리(위에서부터) — 주면 한 쪽보다 긴 블록을 다음 쪽으로 잇는다. 안 주면 `oversized` 로만 알린다 */
    cuts?: readonly EnglishBlockCut[];
  }[];
  /** 본문(머리·꼬리를 뺀 자리)의 높이 — 첫 쪽은 머리가 커서 더 작다 */
  avail: { first: number; cont: number };
  /**
   * 지문 상자의 테두리·안쪽 여백·제목 높이 — 문단 높이 합에 **쪽마다 한 번** 더해진다.
   * 상자가 다음 쪽으로 이어지면 그 쪽에도 상자(«지문 (이어짐)»)가 서므로 다시 센다.
   */
  passageChrome: number;
}

export interface EnglishPackResult {
  /** 쪽마다 블록 번호(`englishPaperBlocks` 순) */
  pages: number[][];
  /** 혼자서도 한 쪽에 안 들어가는 블록 — 지면에서 잘릴 수 있어 미리보기가 알린다 */
  oversized: number[];
  /** 끊어 이은 블록 — 블록 번호마다 끊은 자리(px). 그 블록은 `pages` 에 조각 수만큼 나온다 */
  cuts: Record<number, number[]>;
}

/**
 * 순서대로 채우고, 안 들어가면 다음 쪽. 한 쪽보다 큰 블록은 **혼자** 한 쪽을 차지한다
 * (줄이거나 빼지 않는다 — 어느 블록인지 `oversized` 에 적어 미리보기가 말하게 한다).
 */
export function packEnglishBlocks({
  blocks,
  avail,
  passageChrome,
}: EnglishPackInput): EnglishPackResult {
  const pages: number[][] = [];
  const oversized: number[] = [];
  const cuts: Record<number, number[]> = {};
  let page: number[] = [];
  let used = 0;
  let pageHasPassage = false;

  // 화면 측정과 인쇄 렌더가 몇 px 달라도 마지막 블록이 overflow:hidden 에 잘리지 않게 여유를 뺀다
  // (수학 `unified/print/pack.ts` 의 `avail - 12` 와 같은 값 — 리드 검토 D2).
  const limit = () =>
    Math.max(
      1,
      (pages.length === 0 ? avail.first : avail.cont) - ENGLISH_PAGE_SLACK,
    );
  const flush = () => {
    pages.push(page);
    page = [];
    used = 0;
    pageHasPassage = false;
  };
  /** 지금 쪽에 이 블록을 더할 때 드는 높이 — 간격·지문 상자 여분 포함 */
  const cost = (kind: EnglishPaperBlock["kind"], height: number) => {
    const passage = kind === "passage";
    const gap =
      page.length === 0
        ? 0
        : passage && pageHasPassage
          ? ENGLISH_PARAGRAPH_GAP
          : ENGLISH_BLOCK_GAP;
    const chrome = passage && !pageHasPassage ? passageChrome : 0;
    return gap + chrome + Math.max(0, height);
  };

  blocks.forEach((block, index) => {
    let need = cost(block.kind, block.height);
    if (page.length > 0 && used + need > limit()) {
      flush();
      need = cost(block.kind, block.height);
    }
    if (page.length === 0 && need > limit()) {
      if (!block.cuts) oversized.push(index);
      else {
        // 머리가 큰 첫 쪽에만 안 드는 문항은 끊지 않고 다음 쪽에 통째로
        if (
          block.kind === "question" &&
          pages.length === 0 &&
          need <= avail.cont - ENGLISH_PAGE_SLACK
        )
          flush();
        need = placeInParts(index, block.kind, block.height, block.cuts);
      }
    }
    page.push(index);
    used += need;
    pageHasPassage ||= block.kind === "passage";
  });
  flush();
  return { pages, oversized, cuts };

  /** 한 쪽보다 긴 블록을 줄 사이에서 끊어 앞 조각들을 놓는다 — 돌려주는 것은 마지막 조각이 지금 쪽에서 쓰는 높이 */
  function placeInParts(
    index: number,
    kind: EnglishPaperBlock["kind"],
    height: number,
    candidates: readonly EnglishBlockCut[],
  ): number {
    let from = 0;
    /** 이 조각이 쓰는 높이 — 이어진 문항에는 «(이어짐)» 줄이 선다(지문은 상자의 이름표가 그 일을 한다) */
    const partCost = (start: number, end: number) =>
      cost(
        kind,
        end -
          start +
          (start > 0 && kind === "question" ? ENGLISH_CONTINUED_HEIGHT : 0),
      );
    while (partCost(from, height) > limit()) {
      const fits = candidates.filter(
        ({ at }) => at > from && at < height && partCost(from, at) <= limit(),
      );
      const cut =
        fits.find(
          ({ at, whole }) =>
            whole && partCost(at, height) <= avail.cont - ENGLISH_PAGE_SLACK,
        ) ?? fits.at(-1);
      if (!cut) {
        oversized.push(index);
        break;
      }
      (cuts[index] ??= []).push(cut.at);
      page.push(index);
      flush();
      from = cut.at;
    }
    return partCost(from, height);
  }
}
