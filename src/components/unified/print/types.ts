// Mathgen print options/defaults and template metadata, adapted to the unified draft schema.
// Original: F:/Mathgen/src/stores/wizardStore.ts and components/print/types.ts.
import type { StudioProblem } from "../types";
import type { PrintMeta, PrintOptions } from "./options";

export * from "./options";

export interface ProblemReview {
  id: string;
  /** Original printed number, preserved when native rubrics leave the answer list. */
  number?: number;
  variant: StudioProblem & { topic: string };
  /** Measured with the first question, so a type heading cannot be orphaned. */
  sectionHeading?: string;
  /** Shared group question under the heading, e.g. "[11~20] …". */
  sectionInstruction?: string;
}

/** 6 신규 template 컴포넌트가 모두 받는 공통 props. */
export interface PrintTemplateProps {
  /** Arithmetic starts a fresh sheet/header per round while pages stay globally numbered. */
  round?: number;
  firstPage?: boolean;
  /** 페이지 번호 (1-indexed). */
  page: number;
  /** 총 페이지. */
  totalPages: number;
  totalProblems?: number;
  /** 1단/2단. workbook/jaseup 의 1단은 풀이공간 포함. */
  columns: 1 | 2;
  /** 시험지 메타데이터. */
  meta: PrintMeta;
  /** 이 페이지에 렌더할 문항. paginateProblems() 의 결과 한 페이지분. */
  problems: ProblemReview[];
  /** 1-indexed 시작 문항 번호. 페이지 N 의 첫 문항 번호. */
  startingNumber: number;
  /** PrintOptions — accentColor / showDate / showChapter 등 헤더 토글. */
  options: PrintOptions;
  /**
   * 우측 컬럼 시작 인덱스 (2단). usePrintLayout 의 측정 패킹 결과. BodyContainer
   * 가 이 값으로 좌/우 컬럼을 분할 (없으면 기존 개수 절반 fallback — 회귀 0).
   */
  splitIndex?: number;
  /** Scale only a single card taller than its available page; never clip content. */
  itemScales?: number[];
  /**
   * 오늘 영어 «문제 이어 싣기» — 단 · 쪽 끝에서 글줄 경계로 잘려 이어 실리는 문항의 이 단 몫(문항 안 y 구간).
   * 같은 문항을 통째로 그린 뒤 이 구간만 보이게 자른다(`PieceClip`). 없으면 문항 전체.
   */
  itemPieces?: (FlowPiece | undefined)[];
  itemWhitespace?: number[];
  /**
   * 측정 모드 — 화면 밖 측정 viewport 에서만 set. 값이 있으면 템플릿은 헤더/푸터/
   * A4 chrome 없이 *본문만* 1단 flow 로, columnWidthPx 폭으로 렌더하고 각 문항
   * 래퍼에 data-measure-idx 를 붙인다 (usePrintLayout 이 offsetHeight 실측).
   */
  measure?: { columnWidthPx: number };
}

/** 이어 싣기 한 조각 — 문항 안 `[from, to)` 구간(px, 문항 맨 위가 0)만 이 단에 보인다. `scale` 은 못 자를 만큼 큰 조각의 축소. */
export interface FlowPiece {
  from: number;
  to: number;
  scale: number;
}
